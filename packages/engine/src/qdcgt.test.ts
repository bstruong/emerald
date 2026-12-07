import { describe, expect, it } from "vitest";
import { computeQdcgtTax } from "./qdcgt.js";

describe("computeQdcgtTax", () => {
  it("keeps preferential in the 0% band when stacked below the cap", () => {
    expect(
      computeQdcgtTax({
        taxableIncomeCents: 1_500_000,
        preferentialCents: 500_000,
        filingStatus: "single",
      }).taxCents,
    ).toBe(100_000);
  });

  it("applies 15% after the 0% preferential cap", () => {
    expect(
      computeQdcgtTax({
        taxableIncomeCents: 5_000_000,
        preferentialCents: 1_000_000,
        filingStatus: "single",
      }).taxCents,
    ).toBe(480_900);
  });
});
