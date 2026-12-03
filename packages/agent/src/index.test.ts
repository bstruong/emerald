import { describe, expect, it } from "vitest";
import { createProvider, StubFrontierProvider } from "./index.js";

describe("StubFrontierProvider", () => {
  it("returns empty structured data without network", async () => {
    const provider = new StubFrontierProvider();
    const result = await provider.structuredOutput({
      model: "stub-model",
      messages: [{ role: "user", content: "classify [PERSON_1]" }],
      schemaName: "FormType",
      schema: { type: "object" },
    });
    expect(result.provider).toBe("stub");
    expect(result.data).toEqual({});
  });
});

describe("createProvider", () => {
  it("creates stub provider", () => {
    expect(createProvider("stub")).toBeInstanceOf(StubFrontierProvider);
  });

  it("fails loud for unimplemented adapters", () => {
    expect(() => createProvider("anthropic")).toThrow(/not implemented/);
  });
});

describe("hostedToolList", () => {
  it("registers Tier-2 tools only (no Tier-1)", async () => {
    const { hostedToolList, TIER1_TOOL_NAMES, TIER2_TOOL_NAMES } = await import(
      "./tools.js"
    );
    const names = hostedToolList().map((t) => t.name);
    expect(names).toEqual([...TIER2_TOOL_NAMES]);
    for (const tier1 of TIER1_TOOL_NAMES) {
      expect(names).not.toContain(tier1);
    }
  });
});

describe("structuredOutputWithMetrics", () => {
  it("records InferenceMetric for every frontier call", async () => {
    const { createMemoryMetricStore, createProvider, structuredOutputWithMetrics } =
      await import("./index.js");
    const store = createMemoryMetricStore();
    const provider = createProvider("stub");
    await structuredOutputWithMetrics({
      provider,
      request: {
        model: "stub-model",
        messages: [{ role: "user", content: "extract [PERSON_1]" }],
        schemaName: "W2Fields",
        schema: { type: "object" },
      },
      docId: "doc_synth_w2",
      task: "extract",
      runId: "run_1",
      store,
    });
    const rows = store.list();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.provider).toBe("stub");
    expect(rows[0]?.docId).toBe("doc_synth_w2");
    expect(rows[0]?.costUsdMicros).toBe(0);
  });
});
