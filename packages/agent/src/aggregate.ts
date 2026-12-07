import type { IrsIndex } from "@taxprep/irs-index";
import type { FrontierProvider, ProviderId } from "./index.js";
import type { InferenceMetricStore } from "./metrics.js";
import {
  reviewWithProvider,
  type ProviderReviewResult,
  type ReviewFieldRow,
  type ReviewFlag,
  type ReviewFlagKind,
  type ReviewReturnSummary,
} from "./review.js";

export type AggregatedFlag = {
  fieldName: string;
  kind: ReviewFlagKind;
  message: string;
  citation: string;
  citationBody: string;
  providers: ProviderId[];
  disagreement: boolean;
};

export type AggregateReviewResult = {
  groups: AggregatedFlag[];
  providerResults: ProviderReviewResult[];
  /** Always false: agreement never auto-approves. */
  approved: false;
};

/** Union by field+kind+citation; disagreement when not all providers raised it. */
export function aggregateProviderFlags(results: readonly ProviderReviewResult[]): AggregatedFlag[] {
  const n = results.length;
  const map = new Map<string, AggregatedFlag>();
  for (const r of results) {
    for (const f of r.flags) {
      const k = `${f.fieldName}|${f.kind}|${f.citation}`;
      const cur = map.get(k);
      if (!cur) {
        map.set(k, { ...f, providers: [r.provider], disagreement: true });
      } else if (!cur.providers.includes(r.provider)) {
        cur.providers.push(r.provider);
      }
    }
  }
  for (const g of map.values()) g.disagreement = g.providers.length < n;
  return [...map.values()];
}

/** Multi-provider advisory review with InferenceMetric logging. Never approves. */
export async function runSecondOpinionReview(args: {
  providers: ReadonlyArray<{ provider: FrontierProvider; model: string }>;
  fields: readonly ReviewFieldRow[];
  returnSummary: ReviewReturnSummary;
  index: IrsIndex;
  store: InferenceMetricStore;
  runId: string;
  docId?: string;
}): Promise<AggregateReviewResult> {
  const providerResults: ProviderReviewResult[] = [];
  for (const p of args.providers) {
    providerResults.push(await reviewWithProvider({
      provider: p.provider, model: p.model, fields: args.fields,
      returnSummary: args.returnSummary, index: args.index,
      store: args.store, runId: args.runId,
      ...(args.docId !== undefined ? { docId: args.docId } : {}),
    }));
  }
  return { groups: aggregateProviderFlags(providerResults), providerResults, approved: false };
}
