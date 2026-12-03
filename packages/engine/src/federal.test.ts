import { describe, expect, it } from "vitest";
import type { ReturnInput } from "@taxprep/contracts";
import {
  computeFederalRollup,
  computeScheduleB,
  computeScheduleDNet,
} from "./federal.js";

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

const household: ReturnInput = {
  taxYear: 2026,
  filingStatus: "single",
  w2s: [w2],
  form1099Ints: [
    {
      payerToken: "[PAYER_2]",
      accountToken: "[ACCOUNT_1]",
      interestCents: 12_345,
      taxExemptInterestCents: 0,
    },
  ],
  form1099Divs: [
    {
      payerToken: "[PAYER_3]",
      accountToken: "[ACCOUNT_2]",
      ordinaryDividendsCents: 50_000,
      qualifiedDividendsCents: 40_000,
      capitalGainDistributionsCents: 5_000,
    },
  ],
  form1099Bs: [
    {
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
        {
          descriptionToken: "[PAYER_5]",
          proceedsCents: 50_000,
          basisCents: 70_000,
          washSaleLossDisallowedCents: 5_000,
          term: "short",
          covered: true,
        },
      ],
    },
  ],
};

describe("Schedule B and D goldens", () => {
  it("totals Schedule B interest and ordinary dividends", () => {
    const b = computeScheduleB(household);
    expect(b.interestCents).toBe(12_345);
    expect(b.ordinaryDividendsCents).toBe(50_000);
    expect(b.totalCents).toBe(62_345);
  });

  it.each([
    {
      name: "long gain lot",
      lots: household.form1099Bs[0]!.lots.slice(0, 1),
      net: 20_000,
    },
    {
      name: "short loss with wash add-back",
      lots: household.form1099Bs[0]!.lots.slice(1),
      net: -15_000,
    },
    {
      name: "both lots",
      lots: household.form1099Bs[0]!.lots,
      net: 5_000,
    },
  ])("nets Schedule D: $name", ({ lots, net }) => {
    expect(
      computeScheduleDNet([{ ...household.form1099Bs[0]!, lots }]).netCents,
    ).toBe(net);
  });

  it("rolls synthetic household to known AGI and taxable income", () => {
    const rollup = computeFederalRollup(household);
    // 8500000 + 62345 + 5000
    expect(rollup.agiCents).toBe(8_567_345);
    expect(rollup.taxableIncomeCents).toBe(7_067_345);
  });
});
