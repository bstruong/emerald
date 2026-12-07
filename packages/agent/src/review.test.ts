import { describe, expect, it } from "vitest";
import { openIrsIndex, SEED_CHUNKS_TY2026 } from "@taxprep/irs-index";
import { ScriptedFrontierProvider } from "./extract-loop.js";
import {
  filterCitedFlags,
  ReviewFlagsPayloadSchema,
  reviewWithProvider,
  type ReviewFlag,
} from "./review.js";

const wages = SEED_CHUNKS_TY2026[0]!;
const validFlag: ReviewFlag = {
  fieldName: "wagesLine1a",
  kind: "empty_required",
  message: "Wages line looks empty vs W2 box 1",
  citation: `${wages.publication} ${wages.formId} line ${wages.lineId}`,
  citationBody: wages.body,
};

describe("second-opinion reviewer", () => {
  it("Zod-parses; keeps FTS5-cited flags; drops uncited", async () => {
    const index = openIrsIndex();
    expect(ReviewFlagsPayloadSchema.parse({ flags: [validFlag] }).flags).toHaveLength(1);
    const bad: ReviewFlag = { ...validFlag, citation: "bogus", citationBody: "nope" };
    expect(filterCitedFlags(index, [validFlag, bad])).toEqual({ kept: [validFlag], droppedUncited: 1 });

    const result = await reviewWithProvider({
      provider: new ScriptedFrontierProvider(new Map([["ReviewFlags", { flags: [validFlag, bad] }]])),
      model: "scripted",
      fields: [{ fieldName: "wagesLine1a", value: "" }],
      returnSummary: { agiCents: 0, taxableIncomeCents: 0, federalTaxCents: 0, caTaxCents: 0 },
      index,
    });
    expect(result.flags).toEqual([validFlag]);
    expect(result.droppedUncited).toBe(1);
    index.close();
  });
});
