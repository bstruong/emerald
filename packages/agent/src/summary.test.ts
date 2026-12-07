import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createMemoryMetricStore,
  writeRunArtifacts,
  type InferenceMetric,
} from "./metrics.js";
import { ScriptedFrontierProvider, structuredOutputWithMetrics } from "./index.js";

const sample: InferenceMetric = {
  id: "m_1",
  docId: "doc_synth_w2",
  task: "classify",
  runId: "run_demo",
  provider: "stub",
  model: "stub-model",
  promptTokens: 12,
  completionTokens: 4,
  latencyMs: 3,
  costUsdMicros: 0,
};

describe("sanitized run summary", () => {
  it("persists aggregates without PII or message text", async () => {
    const store = createMemoryMetricStore();
    await structuredOutputWithMetrics({
      provider: new ScriptedFrontierProvider(
        new Map([["FormType", { formType: "W2" }]]),
      ),
      request: {
        model: "stub-model",
        messages: [{ role: "user", content: "Classify:\nSSN [SSN_1]" }],
        schemaName: "FormType",
        schema: { type: "object" },
      },
      docId: "doc_synth_w2",
      task: "classify",
      runId: "run_demo",
      store,
    });
    const { summary, summaryPath } = writeRunArtifacts(
      mkdtempSync(join(tmpdir(), "emerald-metrics-")),
      [sample, ...store.list()],
    );
    expect(summary.callCount).toBe(2);
    expect(summary.byProvider.stub?.calls).toBe(2);
    expect(summary.costUsdMicros).toBe(0);
    const raw = readFileSync(summaryPath, "utf8");
    expect(raw).toContain("Sanitized");
    expect(raw).not.toMatch(/\b\d{3}-\d{2}-\d{4}\b/);
    expect(raw).not.toContain("Classify:");
  });
});
