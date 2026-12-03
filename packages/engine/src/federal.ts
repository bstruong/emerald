import type {
  Cents,
  F1099BFields,
  ReturnInput,
  WorksheetLine,
} from "@taxprep/contracts";

/** Provisional TY2026 standard deduction (cents). Remap when IRS publishes. */
export const STANDARD_DEDUCTION_2026_CENTS = {
  single: 1_500_000,
  married_filing_jointly: 3_000_000,
} as const satisfies Record<ReturnInput["filingStatus"], Cents>;

function sum(values: readonly number[]): Cents {
  let total = 0;
  for (const v of values) {
    if (!Number.isInteger(v)) throw new Error(`non-integer cents: ${String(v)}`);
    total += v;
  }
  return total;
}

/** Schedule B: taxable interest + ordinary dividends. */
export function computeScheduleB(input: ReturnInput): {
  interestCents: Cents;
  ordinaryDividendsCents: Cents;
  totalCents: Cents;
  worksheets: WorksheetLine[];
} {
  const interestCents = sum(input.form1099Ints.map((r) => r.interestCents));
  const ordinaryDividendsCents = sum(
    input.form1099Divs.map((r) => r.ordinaryDividendsCents),
  );
  const totalCents = sum([interestCents, ordinaryDividendsCents]);
  return {
    interestCents,
    ordinaryDividendsCents,
    totalCents,
    worksheets: [
      { id: "sch-b-interest", label: "Schedule B interest", cents: interestCents },
      { id: "sch-b-dividends", label: "Schedule B ordinary dividends", cents: ordinaryDividendsCents },
    ],
  };
}

/** Schedule D / 8949 lot netting: proceeds - basis + wash disallowed. */
export function computeScheduleDNet(forms: readonly F1099BFields[]): {
  netCents: Cents;
  worksheets: WorksheetLine[];
} {
  let net = 0;
  const worksheets: WorksheetLine[] = [];
  let i = 0;
  for (const form of forms) {
    for (const lot of form.lots) {
      for (const v of [lot.proceedsCents, lot.basisCents, lot.washSaleLossDisallowedCents]) {
        if (!Number.isInteger(v)) throw new Error("non-integer cents in 1099-B lot");
      }
      const lotNet = lot.proceedsCents - lot.basisCents + lot.washSaleLossDisallowedCents;
      net += lotNet;
      i += 1;
      worksheets.push({ id: `sch-d-lot-${i}`, label: `Schedule D lot ${i} net`, cents: lotNet });
    }
  }
  return { netCents: net, worksheets };
}

export type FederalRollup = {
  agiCents: Cents;
  taxableIncomeCents: Cents;
  wagesCents: Cents;
  scheduleBTotalCents: Cents;
  scheduleDNetCents: Cents;
  standardDeductionCents: Cents;
  worksheets: WorksheetLine[];
};

/** 1040 rollup through taxable income (brackets in a later slice). */
export function computeFederalRollup(input: ReturnInput): FederalRollup {
  if (input.taxYear !== 2026) {
    throw new Error(`Unsupported tax year: ${String(input.taxYear)}`);
  }
  const wagesCents = sum(input.w2s.map((w) => w.wagesCents));
  const scheduleB = computeScheduleB(input);
  const scheduleD = computeScheduleDNet(input.form1099Bs);
  const agiCents = sum([wagesCents, scheduleB.totalCents, scheduleD.netCents]);
  const standardDeductionCents = STANDARD_DEDUCTION_2026_CENTS[input.filingStatus];
  const taxableIncomeCents = Math.max(0, agiCents - standardDeductionCents);
  return {
    agiCents,
    taxableIncomeCents,
    wagesCents,
    scheduleBTotalCents: scheduleB.totalCents,
    scheduleDNetCents: scheduleD.netCents,
    standardDeductionCents,
    worksheets: [
      { id: "wages", label: "W-2 wages", cents: wagesCents },
      ...scheduleB.worksheets,
      ...scheduleD.worksheets,
      { id: "agi", label: "AGI", cents: agiCents },
      { id: "std-deduction", label: "Standard deduction", cents: standardDeductionCents },
      { id: "taxable-income", label: "Taxable income", cents: taxableIncomeCents },
    ],
  };
}
