import type {
  FrontierProvider,
  ProviderId,
  StructuredOutputRequest,
  StructuredOutputResponse,
} from "./index.js";
import type { InferenceMetricStore } from "./metrics.js";
import { structuredOutputWithMetrics } from "./instrumented.js";

export type RedactedDocument = { docId: string; redactedText: string };
export type ExtractedDocument = RedactedDocument & {
  formType: string;
  fields: Record<string, unknown>;
};

const FORM_TYPES = new Set(["W2", "1099_INT", "1099_DIV", "1099_B", "UNKNOWN"]);

/** CI stand-in: hosted vendors still go through FrontierProvider. */
export class ScriptedFrontierProvider implements FrontierProvider {
  constructor(
    private readonly bySchema: ReadonlyMap<string, unknown>,
    readonly provider: ProviderId = "stub",
  ) {}
  async structuredOutput(
    request: StructuredOutputRequest,
  ): Promise<StructuredOutputResponse> {
    const data = this.bySchema.get(request.schemaName);
    if (data === undefined) {
      throw new Error(`No scripted response for schema ${request.schemaName}`);
    }
    return {
      provider: this.provider,
      model: request.model,
      data,
      promptTokens: 1,
      completionTokens: 1,
      latencyMs: 1,
    };
  }
}

function formTypeOf(data: unknown): string {
  if (typeof data === "object" && data !== null && "formType" in data) {
    const formType = (data as { formType: unknown }).formType;
    if (typeof formType === "string" && FORM_TYPES.has(formType)) return formType;
  }
  throw new Error("classify failed: invalid formType payload");
}

/** Classify then extract redacted docs; metrics on every frontier call. */
export async function runExtractLoop(args: {
  provider: FrontierProvider;
  model: string;
  documents: RedactedDocument[];
  store: InferenceMetricStore;
  runId: string;
}): Promise<ExtractedDocument[]> {
  const out: ExtractedDocument[] = [];
  for (const doc of args.documents) {
    const classified = await structuredOutputWithMetrics({
      provider: args.provider,
      request: {
        model: args.model,
        messages: [
          {
            role: "user",
            content: `Classify form type:\n${doc.redactedText}`,
          },
        ],
        schemaName: "FormType",
        schema: {
          type: "object",
          properties: { formType: { type: "string" } },
          required: ["formType"],
        },
      },
      docId: doc.docId,
      task: "classify",
      runId: args.runId,
      store: args.store,
    });
    const formType = formTypeOf(classified.data);
    const extracted = await structuredOutputWithMetrics({
      provider: args.provider,
      request: {
        model: args.model,
        messages: [
          {
            role: "user",
            content: `Extract ${formType} fields:\n${doc.redactedText}`,
          },
        ],
        schemaName: `${formType}Fields`,
        schema: { type: "object" },
      },
      docId: doc.docId,
      task: "extract",
      runId: args.runId,
      store: args.store,
    });
    const fields =
      typeof extracted.data === "object" && extracted.data !== null
        ? (extracted.data as Record<string, unknown>)
        : {};
    out.push({ ...doc, formType, fields });
  }
  return out;
}
