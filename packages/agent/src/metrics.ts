import type { ProviderId, StructuredOutputResponse } from "./index.js";

/** Per-document / per-call inference record (Alpha MetricRecord spirit). */
export type InferenceMetric = {
  id: string;
  docId: string;
  task: string;
  runId: string;
  provider: ProviderId;
  model: string;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  /** Local / stub cost is 0; hosted fills from a price table later. */
  costUsdMicros: number;
};

export type InferenceMetricStore = {
  record(metric: InferenceMetric): void;
  list(): readonly InferenceMetric[];
};

export function createMemoryMetricStore(): InferenceMetricStore {
  const rows: InferenceMetric[] = [];
  return {
    record(metric) {
      rows.push(metric);
    },
    list() {
      return rows;
    },
  };
}

let metricSeq = 0;

export function metricFromResponse(args: {
  response: StructuredOutputResponse;
  docId: string;
  task: string;
  runId: string;
  costUsdMicros?: number;
}): InferenceMetric {
  metricSeq += 1;
  return {
    id: `m_${metricSeq}`,
    docId: args.docId,
    task: args.task,
    runId: args.runId,
    provider: args.response.provider,
    model: args.response.model,
    promptTokens: args.response.promptTokens,
    completionTokens: args.response.completionTokens,
    latencyMs: args.response.latencyMs,
    costUsdMicros: args.costUsdMicros ?? 0,
  };
}
