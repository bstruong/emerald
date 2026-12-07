import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createMemoryMetricStore, ScriptedFrontierProvider, structuredOutputWithMetrics } from "./index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const taskDir = join(root, "scenarios/tax-prep-pipeline/tasks/classify-form-type");
const FORM_TYPES = new Set(["W2", "1099_INT", "1099_DIV", "1099_B", "UNKNOWN"]);

type Case = {
  docId: string;
  redactedText: string;
  label: string;
  candidate: string;
};

describe("Alpha oracle: classify-form-type", () => {
  it("grades FormType candidates at Pass@1 = 1.0 without PII", async () => {
    const { cases } = JSON.parse(
      readFileSync(join(taskDir, "expected.json"), "utf8"),
    ) as { cases: Case[] };
    const scenario = JSON.parse(
      readFileSync(join(root, "scenarios/tax-prep-pipeline/scenario.json"), "utf8"),
    ) as { qualification: { "classify-form-type": { gate_pass_at_1: number } } };
    expect(scenario.qualification["classify-form-type"].gate_pass_at_1).toBe(1);

    const store = createMemoryMetricStore();
    let hits = 0;
    for (const c of cases) {
      expect(c.redactedText).not.toMatch(/\b\d{3}-\d{2}-\d{4}\b/);
      expect(FORM_TYPES.has(c.candidate)).toBe(true);
      const provider = new ScriptedFrontierProvider(
        new Map([["FormType", { formType: c.candidate }]]),
      );
      const out = await structuredOutputWithMetrics({
        provider,
        request: {
          model: "stub-model",
          messages: [{ role: "user", content: `Classify:\n${c.redactedText}` }],
          schemaName: "FormType",
          schema: { type: "object", required: ["formType"] },
        },
        docId: c.docId,
        task: "classify",
        runId: "alpha-classify",
        store,
      });
      const formType = (out.data as { formType: string }).formType;
      if (formType === c.label) hits += 1;
    }
    expect(hits / cases.length).toBe(1);
    expect(store.list()).toHaveLength(cases.length);
  });
});
