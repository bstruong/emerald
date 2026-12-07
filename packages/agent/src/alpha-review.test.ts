import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { openIrsIndex, SEED_CHUNKS_TY2026 } from "@taxprep/irs-index";
import { runSecondOpinionReview } from "./aggregate.js";
import { ScriptedFrontierProvider } from "./extract-loop.js";
import { createMemoryMetricStore } from "./metrics.js";
import type { ReviewFlag } from "./review.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const taskDir = join(root, "scenarios/tax-prep-pipeline/tasks/second-opinion-review");

describe("Alpha oracle: second-opinion-review", () => {
  it("keeps cited seeded flags, drops uncited, never approves (gate 1.0)", async () => {
    const expected = JSON.parse(readFileSync(join(taskDir, "expected.json"), "utf8")) as {
      fieldName: string; kind: ReviewFlag["kind"]; message: string; seedChunkIndex: number;
      providersRaising: string[]; providersSilent: string[]; uncitedDropped: number; approved: boolean;
    };
    const scenario = JSON.parse(
      readFileSync(join(root, "scenarios/tax-prep-pipeline/scenario.json"), "utf8"),
    ) as { qualification: { "second-opinion-review": { gate_pass_at_1: number } } };
    expect(scenario.qualification["second-opinion-review"].gate_pass_at_1).toBe(1);

    const chunk = SEED_CHUNKS_TY2026[expected.seedChunkIndex]!;
    const cited: ReviewFlag = {
      fieldName: expected.fieldName, kind: expected.kind, message: expected.message,
      citation: `${chunk.publication} ${chunk.formId} line ${chunk.lineId}`, citationBody: chunk.body,
    };
    const uncited: ReviewFlag = { ...cited, citation: "bogus-cite", citationBody: "not in index" };
    const index = openIrsIndex();
    const store = createMemoryMetricStore();
    const raising = new Map([["ReviewFlags", { flags: [cited, uncited] }]]);
    const silent = new Map([["ReviewFlags", { flags: [] }]]);
    const result = await runSecondOpinionReview({
      providers: [
        { provider: new ScriptedFrontierProvider(raising, "anthropic"), model: "claude" },
        { provider: new ScriptedFrontierProvider(silent, "google"), model: "gemini" },
        { provider: new ScriptedFrontierProvider(raising, "xai"), model: "grok" },
      ],
      fields: [{ fieldName: expected.fieldName, value: "" }],
      returnSummary: { agiCents: 0, taxableIncomeCents: 0, federalTaxCents: 0, caTaxCents: 0 },
      index, store, runId: "alpha_review_1", docId: "doc_synth",
    });
    expect(result.approved).toBe(expected.approved);
    expect(result.approved).toBe(false);
    expect(result.groups).toHaveLength(1);
    expect(result.groups[0]?.fieldName).toBe(expected.fieldName);
    expect(result.groups[0]?.providers.sort()).toEqual([...expected.providersRaising].sort());
    expect(result.groups[0]?.disagreement).toBe(true);
    expect(result.providerResults.reduce((n, r) => n + r.droppedUncited, 0)).toBe(
      expected.uncitedDropped * expected.providersRaising.length,
    );
    expect(expected.providersSilent.every((p) => !result.groups[0]?.providers.includes(p as never))).toBe(true);
    index.close();
  });
});
