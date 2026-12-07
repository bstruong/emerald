import { describe, expect, it } from "vitest";
import { computeOrdinaryTax } from "./tax.js";

describe("computeOrdinaryTax", () => {
  it.each([
    { taxable: 0, status: "single" as const, tax: 0 },
    // 10% of 1_000_000
    { taxable: 1_000_000, status: "single" as const, tax: 100_000 },
    // full 10% bracket 1_192_500 -> 119_250; plus 12% of 7_500 = 900; total 120_150
    { taxable: 1_200_000, status: "single" as const, tax: 120_150 },
  ])("taxes $taxable as $status -> $tax", ({ taxable, status, tax }) => {
    expect(
      computeOrdinaryTax({ taxableIncomeCents: taxable, filingStatus: status })
        .taxCents,
    ).toBe(tax);
  });

  it("fails loud on negative taxable income", () => {
    expect(() =>
      computeOrdinaryTax({ taxableIncomeCents: -1, filingStatus: "single" }),
    ).toThrow(/non-negative/);
  });
});
