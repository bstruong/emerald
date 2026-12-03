import { describe, expect, it } from "vitest";
import {
  createMemoryMetricStore,
  runExtractLoop,
  ScriptedFrontierProvider,
} from "./index.js";

describe("runExtractLoop", () => {
  it("classifies and extracts via FrontierProvider with metrics", async () => {
    const provider = new ScriptedFrontierProvider(
      new Map([
        ["FormType", { formType: "W2" }],
        ["W2Fields", { employerToken: "[PAYER_1]", wagesCents: 8_500_000 }],
      ]),
    );
    const store = createMemoryMetricStore();
    const redactedText =
      "Employer [PAYER_1] Employee [PERSON_1] SSN [SSN_1]";
    const result = await runExtractLoop({
      provider,
      model: "stub-model",
      documents: [{ docId: "doc_w2", redactedText }],
      store,
      runId: "run_extract_1",
    });
    expect(result[0]?.formType).toBe("W2");
    expect(result[0]?.fields.wagesCents).toBe(8_500_000);
    expect(store.list().map((m) => m.task)).toEqual(["classify", "extract"]);
    expect(redactedText).not.toMatch(/\b\d{3}-\d{2}-\d{4}\b/);
  });
});
