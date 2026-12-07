import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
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

/** Aggregates only: no messages, doc text, or PII. */
export type ProviderRollup = {
  calls: number;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  costUsdMicros: number;
};
export type RunSummary = {
  runIds: string[];
  callCount: number;
  promptTokens: number;
  completionTokens: number;
  latencyMsTotal: number;
  costUsdMicros: number;
  byProvider: Record<string, ProviderRollup>;
  byTask: Record<string, { calls: number; latencyMs: number }>;
  note: string;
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

const emptyRollup = (): ProviderRollup => ({
  calls: 0,
  promptTokens: 0,
  completionTokens: 0,
  latencyMs: 0,
  costUsdMicros: 0,
});

export function summarizeRun(metrics: readonly InferenceMetric[]): RunSummary {
  const byProvider: RunSummary["byProvider"] = {};
  const byTask: RunSummary["byTask"] = {};
  const runIds = new Set<string>();
  let promptTokens = 0;
  let completionTokens = 0;
  let latencyMsTotal = 0;
  let costUsdMicros = 0;
  for (const m of metrics) {
    runIds.add(m.runId);
    promptTokens += m.promptTokens;
    completionTokens += m.completionTokens;
    latencyMsTotal += m.latencyMs;
    costUsdMicros += m.costUsdMicros;
    const p = (byProvider[m.provider] ??= emptyRollup());
    p.calls += 1;
    p.promptTokens += m.promptTokens;
    p.completionTokens += m.completionTokens;
    p.latencyMs += m.latencyMs;
    p.costUsdMicros += m.costUsdMicros;
    const t = (byTask[m.task] ??= { calls: 0, latencyMs: 0 });
    t.calls += 1;
    t.latencyMs += m.latencyMs;
  }
  return {
    runIds: [...runIds],
    callCount: metrics.length,
    promptTokens,
    completionTokens,
    latencyMsTotal,
    costUsdMicros,
    byProvider,
    byTask,
    note: "Sanitized: no doc text, messages, or PII.",
  };
}

/** Persist metrics.jsonl + run-summary.json under gitignored results/. */
export function writeRunArtifacts(
  resultsDir: string,
  metrics: readonly InferenceMetric[],
): { metricsPath: string; summaryPath: string; summary: RunSummary } {
  mkdirSync(resultsDir, { recursive: true });
  const metricsPath = join(resultsDir, "metrics.jsonl");
  const summaryPath = join(resultsDir, "run-summary.json");
  const body = metrics.map((m) => JSON.stringify(m)).join("\n");
  writeFileSync(metricsPath, body === "" ? "" : `${body}\n`);
  const summary = summarizeRun(metrics);
  writeFileSync(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);
  return { metricsPath, summaryPath, summary };
}
