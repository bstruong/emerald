import { describe, expect, it } from "vitest";
import { openIrsIndex, SEED_CHUNKS_TY2026 } from "@taxprep/irs-index";
import { runSecondOpinionReview } from "./aggregate.js";
import { ScriptedFrontierProvider } from "./extract-loop.js";
import { createMemoryMetricStore } from "./metrics.js";
import type { ReviewFlag } from "./review.js";

const w = SEED_CHUNKS_TY2026[0]!;
const flag: ReviewFlag = {
  fieldName: "wagesLine1a", kind: "empty_required", message: "empty wages",
  citation: `${w.publication} ${w.formId} line ${w.lineId}`, citationBody: w.body,
};

describe("second-opinion aggregation", () => {
  it("unions by field, logs metrics, never approves", async () => {
    const index = openIrsIndex();
    const store = createMemoryMetricStore();
    const withFlag = new Map([["ReviewFlags", { flags: [flag] }]]);
    const empty = new Map([["ReviewFlags", { flags: [] }]]);
    const result = await runSecondOpinionReview({
      providers: [
        { provider: new ScriptedFrontierProvider(withFlag, "anthropic"), model: "claude" },
        { provider: new ScriptedFrontierProvider(empty, "google"), model: "gemini" },
        { provider: new ScriptedFrontierProvider(withFlag, "xai"), model: "grok" },
      ],
      fields: [{ fieldName: "wagesLine1a", value: "" }],
      returnSummary: { agiCents: 0, taxableIncomeCents: 0, federalTaxCents: 0, caTaxCents: 0 },
      index, store, runId: "rev_1", docId: "doc_synth",
    });
    expect(result.approved).toBe(false);
    expect(result.groups[0]?.providers.sort()).toEqual(["anthropic", "xai"]);
    expect(result.groups[0]?.disagreement).toBe(true);
    expect(store.list()).toHaveLength(3);
    index.close();
  });
});
