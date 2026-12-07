import { describe, expect, it } from "vitest";
import {
  assertPacketCompleteness,
  F1040_MANIFEST,
  F540_MANIFEST,
  validateFormCompleteness,
} from "./manifest.js";

const base: Record<string, string> = {
  filingStatus: "single", primaryName: "[PERSON_1]", primarySsn: "[SSN_1]", address: "[ADDR_1]",
  digitalAssets: "No", wagesLine1a: "8500000", agi: "8562345", taxableIncome: "7000000",
  totalTax: "900000", federalWithheld: "1200000", refund: "300000", amountOwed: "0",
  caWages: "8500000", caTax: "400000", caWithheld: "400000", caRefund: "0", caAmountOwed: "0",
};

describe("packet field completeness", () => {
  it("cites instructions; passes single; fails blank required and MFJ spouse", () => {
    for (const f of [...F1040_MANIFEST, ...F540_MANIFEST]) {
      expect(f.citation.length).toBeGreaterThan(8);
      expect(["required", "conditional", "optional", "n/a"]).toContain(f.requirement);
    }
    expect(validateFormCompleteness("f1040", { filingStatus: "single", values: base })).toEqual([]);
    expect(validateFormCompleteness("f540", { filingStatus: "single", values: base })).toEqual([]);
    assertPacketCompleteness(["f1040", "f540"], { filingStatus: "single", values: base });

    const blank = validateFormCompleteness("f1040", { filingStatus: "single", values: { ...base, primarySsn: "" } });
    expect(blank[0]?.fieldName).toBe("primarySsn");
    expect(blank[0]?.requirement).toBe("required");

    const mfj = validateFormCompleteness("f1040", { filingStatus: "married_filing_jointly", values: base });
    expect(mfj.map((i) => i.fieldName).sort()).toEqual(["spouseName", "spouseSsn"]);
    expect(() =>
      assertPacketCompleteness(["f1040"], { filingStatus: "single", values: { ...base, agi: "  " } }),
    ).toThrow(/f1040\.agi/);
  });
});
