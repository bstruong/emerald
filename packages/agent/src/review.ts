import { z } from "zod";
import type { IrsIndex } from "@taxprep/irs-index";
import { searchIrsInstructions } from "@taxprep/irs-index";
import type { FrontierProvider, ProviderId } from "./index.js";
import { structuredOutputWithMetrics } from "./instrumented.js";
import type { InferenceMetricStore } from "./metrics.js";

/** Advisory only: models never auto-approve; Alpha graders stay deterministic. */
export const ReviewFlagKindSchema = z.enum([
  "empty_required",
  "misclassification",
  "engine_disagreement",
]);
export type ReviewFlagKind = z.infer<typeof ReviewFlagKindSchema>;

export const ReviewFlagSchema = z.object({
  fieldName: z.string().min(1),
  kind: ReviewFlagKindSchema,
  message: z.string().min(1),
  citation: z.string().min(1),
  citationBody: z.string().min(1),
});
export type ReviewFlag = z.infer<typeof ReviewFlagSchema>;

export const ReviewFlagsPayloadSchema = z.object({ flags: z.array(ReviewFlagSchema) });
export type ReviewFlagsPayload = z.infer<typeof ReviewFlagsPayloadSchema>;

export type ReviewFieldRow = { fieldName: string; value: string };
export type ReviewReturnSummary = {
  agiCents: number;
  taxableIncomeCents: number;
  federalTaxCents: number;
  caTaxCents: number;
};
export type ProviderReviewResult = {
  provider: ProviderId;
  flags: ReviewFlag[];
  droppedUncited: number;
};

/** Citation valid only when FTS5 returns matching citation + body. */
export function citationIsValid(index: IrsIndex, flag: ReviewFlag): boolean {
  return searchIrsInstructions(index, { query: flag.citationBody, limit: 8 }).some(
    (h) => h.citation === flag.citation && h.body === flag.citationBody,
  );
}

export function filterCitedFlags(
  index: IrsIndex,
  flags: readonly ReviewFlag[],
): { kept: ReviewFlag[]; droppedUncited: number } {
  const kept: ReviewFlag[] = [];
  let droppedUncited = 0;
  for (const flag of flags) {
    if (citationIsValid(index, flag)) kept.push(flag);
    else droppedUncited += 1;
  }
  return { kept, droppedUncited };
}

/** One-provider advisory review; Zod-parse then drop uncited flags. */
export async function reviewWithProvider(args: {
  provider: FrontierProvider;
  model: string;
  fields: readonly ReviewFieldRow[];
  returnSummary: ReviewReturnSummary;
  index: IrsIndex;
  store?: InferenceMetricStore;
  runId?: string;
  docId?: string;
}): Promise<ProviderReviewResult> {
  const request = {
    model: args.model,
    messages: [{
      role: "user" as const,
      content: JSON.stringify({ fields: args.fields, returnSummary: args.returnSummary, task: "second_opinion_review" }),
    }],
    schemaName: "ReviewFlags",
    schema: { type: "object", properties: { flags: { type: "array" } } },
  };
  const response = args.store && args.runId
    ? await structuredOutputWithMetrics({
        provider: args.provider, request, store: args.store, runId: args.runId,
        docId: args.docId ?? "review", task: "second_opinion_review",
      })
    : await args.provider.structuredOutput(request);
  const { kept, droppedUncited } = filterCitedFlags(
    args.index,
    ReviewFlagsPayloadSchema.parse(response.data).flags,
  );
  return { provider: args.provider.provider, flags: kept, droppedUncited };
}
