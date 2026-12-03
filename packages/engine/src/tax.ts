import type { Cents, ReturnInput, WorksheetLine } from "@taxprep/contracts";

type Bracket = { upToCents: number | null; ratePercent: number };

/** Provisional TY2026 ordinary brackets (cents). Remap when IRS publishes. */
export const ORDINARY_BRACKETS_2026: Record<
  ReturnInput["filingStatus"],
  readonly Bracket[]
> = {
  single: [
    { upToCents: 1_192_500, ratePercent: 10 },
    { upToCents: 4_847_500, ratePercent: 12 },
    { upToCents: 10_352_500, ratePercent: 22 },
    { upToCents: 19_795_000, ratePercent: 24 },
    { upToCents: 25_250_000, ratePercent: 32 },
    { upToCents: 62_635_000, ratePercent: 35 },
    { upToCents: null, ratePercent: 37 },
  ],
  married_filing_jointly: [
    { upToCents: 2_385_000, ratePercent: 10 },
    { upToCents: 9_695_000, ratePercent: 12 },
    { upToCents: 20_705_000, ratePercent: 22 },
    { upToCents: 39_590_000, ratePercent: 24 },
    { upToCents: 50_500_000, ratePercent: 32 },
    { upToCents: 62_635_000, ratePercent: 35 },
    { upToCents: null, ratePercent: 37 },
  ],
};

/** Ordinary income tax on taxable income (integer cents; trunc toward zero). */
export function computeOrdinaryTax(args: {
  taxableIncomeCents: Cents;
  filingStatus: ReturnInput["filingStatus"];
}): { taxCents: Cents; worksheets: WorksheetLine[] } {
  if (!Number.isInteger(args.taxableIncomeCents) || args.taxableIncomeCents < 0) {
    throw new Error("taxableIncomeCents must be a non-negative integer");
  }
  const brackets = ORDINARY_BRACKETS_2026[args.filingStatus];
  let tax = 0;
  let prev = 0;
  const worksheets: WorksheetLine[] = [];
  for (const [i, bracket] of brackets.entries()) {
    const cap = bracket.upToCents ?? Number.MAX_SAFE_INTEGER;
    const slice = Math.max(0, Math.min(args.taxableIncomeCents, cap) - prev);
    const sliceTax = Math.trunc((slice * bracket.ratePercent) / 100);
    tax += sliceTax;
    worksheets.push({
      id: `ord-bracket-${i + 1}`,
      label: `Ordinary ${bracket.ratePercent}% on ${slice}`,
      cents: sliceTax,
    });
    prev = cap;
    if (args.taxableIncomeCents <= cap) break;
  }
  return { taxCents: tax, worksheets };
}
