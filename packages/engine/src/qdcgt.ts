import type { Cents, ReturnInput, WorksheetLine } from "@taxprep/contracts";
import { computeOrdinaryTax } from "./tax.js";

type PrefBracket = { upToCents: number | null; ratePercent: number };

/** Provisional TY2026 0/15/20% LTCG thresholds (taxable-income cents). */
export const PREFERENTIAL_BRACKETS_2026: Record<
  ReturnInput["filingStatus"],
  readonly PrefBracket[]
> = {
  single: [
    { upToCents: 4_835_000, ratePercent: 0 },
    { upToCents: 53_340_000, ratePercent: 15 },
    { upToCents: null, ratePercent: 20 },
  ],
  married_filing_jointly: [
    { upToCents: 9_670_000, ratePercent: 0 },
    { upToCents: 60_035_000, ratePercent: 15 },
    { upToCents: null, ratePercent: 20 },
  ],
};

function requireNonNegInt(n: number, label: string): void {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error(`${label} must be a non-negative integer`);
  }
}

/** Qualified dividends + net long-term capital gain (floor at 0). */
export function preferentialIncomeCents(input: ReturnInput): Cents {
  let total = 0;
  for (const d of input.form1099Divs) {
    requireNonNegInt(d.qualifiedDividendsCents, "qualifiedDividendsCents");
    total += d.qualifiedDividendsCents;
  }
  for (const form of input.form1099Bs) {
    for (const lot of form.lots) {
      if (lot.term !== "long") continue;
      for (const v of [lot.proceedsCents, lot.basisCents, lot.washSaleLossDisallowedCents]) {
        if (!Number.isInteger(v)) throw new Error("non-integer cents in 1099-B lot");
      }
      total += lot.proceedsCents - lot.basisCents + lot.washSaleLossDisallowedCents;
    }
  }
  return Math.max(0, total);
}

/** QDCGT worksheet: ordinary rates on non-pref slice; 0/15/20% on preferential stack. */
export function computeQdcgtTax(args: {
  taxableIncomeCents: Cents;
  preferentialCents: Cents;
  filingStatus: ReturnInput["filingStatus"];
}): { taxCents: Cents; worksheets: WorksheetLine[] } {
  requireNonNegInt(args.taxableIncomeCents, "taxableIncomeCents");
  requireNonNegInt(args.preferentialCents, "preferentialCents");
  const pref = Math.min(args.preferentialCents, args.taxableIncomeCents);
  const ordinaryIncome = args.taxableIncomeCents - pref;
  const ordinary = computeOrdinaryTax({
    taxableIncomeCents: ordinaryIncome,
    filingStatus: args.filingStatus,
  });
  let tax = ordinary.taxCents;
  let cursor = ordinaryIncome;
  let remaining = pref;
  const worksheets: WorksheetLine[] = [
    { id: "qdcgt-ordinary-income", label: "QDCGT ordinary income", cents: ordinaryIncome },
    ...ordinary.worksheets.map((w) => ({ ...w, id: `qdcgt-${w.id}` })),
  ];
  for (const [i, bracket] of PREFERENTIAL_BRACKETS_2026[args.filingStatus].entries()) {
    if (remaining === 0) break;
    const cap = bracket.upToCents ?? Number.MAX_SAFE_INTEGER;
    const take = Math.min(remaining, Math.max(0, cap - cursor));
    const sliceTax = Math.trunc((take * bracket.ratePercent) / 100);
    tax += sliceTax;
    worksheets.push({
      id: `qdcgt-pref-${i + 1}`,
      label: `Preferential ${bracket.ratePercent}% on ${take}`,
      cents: sliceTax,
    });
    cursor += take;
    remaining -= take;
  }
  worksheets.push({ id: "qdcgt-total", label: "QDCGT total tax", cents: tax });
  return { taxCents: tax, worksheets };
}
