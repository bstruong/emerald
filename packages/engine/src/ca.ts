import type { Cents, ReturnInput, WorksheetLine } from "@taxprep/contracts";
import { computeScheduleB, computeScheduleDNet } from "./federal.js";

/** Provisional TY2026 CA standard deduction (cents). Remap when FTB publishes. */
export const CA_STANDARD_DEDUCTION_2026_CENTS = {
  single: 554_000,
  married_filing_jointly: 1_108_000,
} as const satisfies Record<ReturnInput["filingStatus"], Cents>;

type CaBracket = { upToCents: number | null; rateBps: number };

const CA_BRACKETS_SINGLE: readonly CaBracket[] = [
  { upToCents: 1_075_600, rateBps: 100 },
  { upToCents: 2_549_900, rateBps: 200 },
  { upToCents: 4_024_500, rateBps: 400 },
  { upToCents: 5_586_600, rateBps: 600 },
  { upToCents: 7_060_600, rateBps: 800 },
  { upToCents: 36_065_900, rateBps: 930 },
  { upToCents: 43_278_700, rateBps: 1_030 },
  { upToCents: 72_131_400, rateBps: 1_130 },
  { upToCents: null, rateBps: 1_230 },
];

/** Provisional TY2026 CA Form 540 brackets (basis points; 100 = 1%). */
export const CA_BRACKETS_2026: Record<ReturnInput["filingStatus"], readonly CaBracket[]> = {
  single: CA_BRACKETS_SINGLE,
  married_filing_jointly: CA_BRACKETS_SINGLE.map((b) => ({
    upToCents: b.upToCents === null ? null : b.upToCents * 2,
    rateBps: b.rateBps,
  })),
};

function sum(values: readonly number[]): Cents {
  let total = 0;
  for (const v of values) {
    if (!Number.isInteger(v)) throw new Error(`non-integer cents: ${String(v)}`);
    total += v;
  }
  return total;
}

/** Form 540: CA AGI from state wages + Schedule B/D; taxable after CA standard deduction. */
export function computeCaRollup(input: ReturnInput): {
  caAgiCents: Cents;
  caTaxableIncomeCents: Cents;
  worksheets: WorksheetLine[];
} {
  if (input.taxYear !== 2026) throw new Error(`Unsupported tax year: ${String(input.taxYear)}`);
  const stateWagesCents = sum(input.w2s.map((w) => w.stateWagesCents));
  const b = computeScheduleB(input);
  const d = computeScheduleDNet(input.form1099Bs);
  const caAgiCents = sum([stateWagesCents, b.totalCents, d.netCents]);
  const std = CA_STANDARD_DEDUCTION_2026_CENTS[input.filingStatus];
  const caTaxableIncomeCents = Math.max(0, caAgiCents - std);
  return {
    caAgiCents,
    caTaxableIncomeCents,
    worksheets: [
      { id: "ca-agi", label: "CA AGI", cents: caAgiCents },
      { id: "ca-std-deduction", label: "CA standard deduction", cents: std },
      { id: "ca-taxable-income", label: "CA taxable income", cents: caTaxableIncomeCents },
    ],
  };
}

/** CA Form 540 tax (integer cents; trunc toward zero). */
export function computeCaTax(args: {
  caTaxableIncomeCents: Cents;
  filingStatus: ReturnInput["filingStatus"];
}): { taxCents: Cents; worksheets: WorksheetLine[] } {
  if (!Number.isInteger(args.caTaxableIncomeCents) || args.caTaxableIncomeCents < 0) {
    throw new Error("caTaxableIncomeCents must be a non-negative integer");
  }
  let tax = 0;
  let prev = 0;
  const worksheets: WorksheetLine[] = [];
  for (const [i, br] of CA_BRACKETS_2026[args.filingStatus].entries()) {
    const cap = br.upToCents ?? Number.MAX_SAFE_INTEGER;
    const slice = Math.max(0, Math.min(args.caTaxableIncomeCents, cap) - prev);
    const sliceTax = Math.trunc((slice * br.rateBps) / 10_000);
    tax += sliceTax;
    worksheets.push({
      id: `ca-bracket-${i + 1}`,
      label: `CA ${br.rateBps / 100}% on ${slice}`,
      cents: sliceTax,
    });
    prev = cap;
    if (args.caTaxableIncomeCents <= cap) break;
  }
  return { taxCents: tax, worksheets };
}
