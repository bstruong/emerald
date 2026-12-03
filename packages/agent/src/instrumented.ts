import type {
  FrontierProvider,
  StructuredOutputRequest,
  StructuredOutputResponse,
} from "./index.js";
import {
  createMemoryMetricStore,
  metricFromResponse,
  type InferenceMetricStore,
} from "./metrics.js";

export type InstrumentedCallOptions = {
  provider: FrontierProvider;
  request: StructuredOutputRequest;
  docId: string;
  task: string;
  runId: string;
  store: InferenceMetricStore;
  costUsdMicros?: number;
};

/** Every frontier structured call must write an InferenceMetric. */
export async function structuredOutputWithMetrics(
  options: InstrumentedCallOptions,
): Promise<StructuredOutputResponse> {
  const started = Date.now();
  const response = await options.provider.structuredOutput(options.request);
  const latencyMs = response.latencyMs || Date.now() - started;
  const metricArgs = {
    response: { ...response, latencyMs },
    docId: options.docId,
    task: options.task,
    runId: options.runId,
    ...(options.costUsdMicros !== undefined
      ? { costUsdMicros: options.costUsdMicros }
      : {}),
  };
  options.store.record(metricFromResponse(metricArgs));
  return response;
}

export { createMemoryMetricStore };
