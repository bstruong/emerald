import { describe, expect, it } from "vitest";
import { computeCaRollup, computeCaTax } from "./ca.js";

describe("computeCaTax", () => {
  it.each([
    { taxable: 1_000_000, tax: 10_000 },
    // 1% of 1_075_600 = 10_756; 2% of 924_400 = 18_488
    { taxable: 2_000_000, tax: 29_244 },
  ])("taxes $taxable single -> $tax", ({ taxable, tax }) => {
    expect(
      computeCaTax({ caTaxableIncomeCents: taxable, filingStatus: "single" }).taxCents,
    ).toBe(tax);
  });
});

describe("computeCaRollup", () => {
  it("uses state wages and CA standard deduction", () => {
    const rollup = computeCaRollup({
      taxYear: 2026,
      filingStatus: "single",
      form1099Ints: [],
      form1099Divs: [],
      form1099Bs: [],
      w2s: [
        {
          employerToken: "[PAYER_1]",
          employeeToken: "[PERSON_1]",
          ssnToken: "[SSN_1]",
          addressToken: "[ADDR_1]",
          wagesCents: 9_000_000,
          federalWithheldCents: 0,
          socialSecurityWagesCents: 9_000_000,
          socialSecurityTaxCents: 0,
          medicareWagesCents: 9_000_000,
          medicareTaxCents: 0,
          stateWagesCents: 8_000_000,
          stateWithheldCents: 0,
        },
      ],
    });
    expect(rollup.caAgiCents).toBe(8_000_000);
    expect(rollup.caTaxableIncomeCents).toBe(7_446_000);
  });
});
