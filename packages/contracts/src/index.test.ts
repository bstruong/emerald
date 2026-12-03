import { describe, expect, it } from "vitest";
import {
  F1099BFieldsSchema,
  F1099DivFieldsSchema,
  F1099IntFieldsSchema,
  parseCents,
  ReturnInputSchema,
  W2FieldsSchema,
} from "./index.js";

const w2 = {
  employerToken: "[PAYER_1]",
  employeeToken: "[PERSON_1]",
  ssnToken: "[SSN_1]",
  addressToken: "[ADDR_1]",
  wagesCents: 8_500_000,
  federalWithheldCents: 1_200_000,
  socialSecurityWagesCents: 8_500_000,
  socialSecurityTaxCents: 527_000,
  medicareWagesCents: 8_500_000,
  medicareTaxCents: 123_250,
  stateWagesCents: 8_500_000,
  stateWithheldCents: 400_000,
} as const;

describe("contracts", () => {
  it("accepts integer cents and rejects floats", () => {
    expect(parseCents(12345)).toBe(12345);
    expect(() => parseCents(12.34)).toThrow();
  });

  it("parses ReturnInput and fails loud on bad status", () => {
    expect(
      ReturnInputSchema.parse({ taxYear: 2026, filingStatus: "single" })
        .taxYear,
    ).toBe(2026);
    expect(() =>
      ReturnInputSchema.parse({
        taxYear: 2026,
        filingStatus: "head_of_household",
      }),
    ).toThrow();
  });

  it("parses W-2 and rejects float wages or raw names", () => {
    expect(W2FieldsSchema.parse(w2).wagesCents).toBe(8_500_000);
    expect(() => W2FieldsSchema.parse({ ...w2, wagesCents: 1.5 })).toThrow();
    expect(() =>
      W2FieldsSchema.parse({ ...w2, employerToken: "SYNTHETIC Payroll" }),
    ).toThrow();
  });

  it("parses 1099-INT, 1099-DIV, and 1099-B lots", () => {
    expect(
      F1099IntFieldsSchema.parse({
        payerToken: "[PAYER_2]",
        accountToken: "[ACCOUNT_1]",
        interestCents: 12_345,
        taxExemptInterestCents: 0,
      }).interestCents,
    ).toBe(12_345);
    expect(
      F1099DivFieldsSchema.parse({
        payerToken: "[PAYER_3]",
        accountToken: "[ACCOUNT_2]",
        ordinaryDividendsCents: 50_000,
        qualifiedDividendsCents: 40_000,
        capitalGainDistributionsCents: 5_000,
      }).qualifiedDividendsCents,
    ).toBe(40_000);
    expect(
      F1099BFieldsSchema.parse({
        payerToken: "[PAYER_4]",
        accountToken: "[ACCOUNT_3]",
        lots: [
          {
            descriptionToken: "[PAYER_5]",
            proceedsCents: 100_000,
            basisCents: 80_000,
            washSaleLossDisallowedCents: 0,
            term: "long",
            covered: true,
          },
        ],
      }).lots,
    ).toHaveLength(1);
  });
});
