import { describe, expect, it } from "vitest";
import {
  CA_BRACKETS_2026,
  CA_STANDARD_DEDUCTION_2026_CENTS,
  computeCaTax,
} from "./ca.js";
import { computeOrdinaryTax, ORDINARY_BRACKETS_2026 } from "./tax.js";
import { computeQdcgtTax } from "./qdcgt.js";

type Bracket = { upToCents: number | null; ratePercent?: number; rateBps?: number };

/**
 * Independent ordinary-tax verifier (tests only).
 * Method: IRS Form 1040 Tax Computation Worksheet style progressive brackets,
 * slice tax = trunc(slice * rate / 100). Cite: IRS Form 1040 Instructions,
 * "Tax Computation Worksheet" / Tax Table rounding toward whole dollars;
 * Emerald stores integer cents and truncates toward zero per slice.
 */
function verifyOrdinaryTax(
  taxableIncomeCents: number,
  brackets: readonly Bracket[],
): number {
  if (!Number.isInteger(taxableIncomeCents) || taxableIncomeCents < 0) {
    throw new Error("bad taxable");
  }
  let tax = 0;
  let prev = 0;
  for (const br of brackets) {
    const cap = br.upToCents ?? Number.MAX_SAFE_INTEGER;
    const slice = Math.max(0, Math.min(taxableIncomeCents, cap) - prev);
    const rate = br.ratePercent ?? 0;
    tax += Math.trunc((slice * rate) / 100);
    prev = cap;
    if (taxableIncomeCents <= cap) break;
  }
  return tax;
}

/** Independent CA Form 540 verifier: trunc(slice * bps / 10000). */
function verifyCaTax(taxable: number, brackets: readonly Bracket[]): number {
  let tax = 0;
  let prev = 0;
  for (const br of brackets) {
    const cap = br.upToCents ?? Number.MAX_SAFE_INTEGER;
    const slice = Math.max(0, Math.min(taxable, cap) - prev);
    tax += Math.trunc((slice * (br.rateBps ?? 0)) / 10_000);
    prev = cap;
    if (taxable <= cap) break;
  }
  return tax;
}

describe("engine accuracy: differential ordinary tax", () => {
  it.each([0, 1, 1_192_500, 1_192_501, 4_847_500, 10_000_000])(
    "matches independent verifier at %s cents (single)",
    (taxable) => {
      const engine = computeOrdinaryTax({
        taxableIncomeCents: taxable,
        filingStatus: "single",
      }).taxCents;
      expect(engine).toBe(
        verifyOrdinaryTax(taxable, ORDINARY_BRACKETS_2026.single),
      );
    },
  );
});

describe("engine accuracy: invariants", () => {
  it("ordinary tax is monotone non-decreasing in taxable income", () => {
    let prev = 0;
    for (let ti = 0; ti <= 3_000_000; ti += 50_000) {
      const tax = computeOrdinaryTax({
        taxableIncomeCents: ti,
        filingStatus: "single",
      }).taxCents;
      expect(tax).toBeGreaterThanOrEqual(prev);
      prev = tax;
    }
  });

  it("exact first-bracket boundary equals 10% of threshold (trunc)", () => {
    const edge = ORDINARY_BRACKETS_2026.single[0]!.upToCents!;
    expect(
      computeOrdinaryTax({ taxableIncomeCents: edge, filingStatus: "single" })
        .taxCents,
    ).toBe(Math.trunc((edge * 10) / 100));
  });

  it("QDCGT tax never exceeds ordinary-rate tax on the same taxable income", () => {
    const taxable = 5_000_000;
    const pref = 1_000_000;
    const qdcgt = computeQdcgtTax({
      taxableIncomeCents: taxable,
      preferentialCents: pref,
      filingStatus: "single",
    }).taxCents;
    const ordinary = computeOrdinaryTax({
      taxableIncomeCents: taxable,
      filingStatus: "single",
    }).taxCents;
    expect(qdcgt).toBeLessThanOrEqual(ordinary);
  });

  it("CA MFJ bracket caps are 2x single; CA tax matches independent verifier", () => {
    for (let i = 0; i < CA_BRACKETS_2026.single.length; i++) {
      const s = CA_BRACKETS_2026.single[i]!;
      const j = CA_BRACKETS_2026.married_filing_jointly[i]!;
      expect(j.rateBps).toBe(s.rateBps);
      if (s.upToCents === null) expect(j.upToCents).toBeNull();
      else expect(j.upToCents).toBe(s.upToCents * 2);
    }
    const taxable = 2_000_000;
    expect(
      computeCaTax({ caTaxableIncomeCents: taxable, filingStatus: "single" })
        .taxCents,
    ).toBe(verifyCaTax(taxable, CA_BRACKETS_2026.single));
  });

  it("truncates fractional slice tax toward zero (rounding rule)", () => {
    // 99 cents at 10% -> trunc(9.9) = 9
    expect(
      computeOrdinaryTax({ taxableIncomeCents: 99, filingStatus: "single" })
        .taxCents,
    ).toBe(9);
    expect(CA_STANDARD_DEDUCTION_2026_CENTS.married_filing_jointly).toBe(
      CA_STANDARD_DEDUCTION_2026_CENTS.single * 2,
    );
  });
});

/**
 * Golden: hand-worked Tax Computation Worksheet on provisional TY2026 single
 * brackets (engine table). Source method: IRS Form 1040 Instructions,
 * Tax Computation Worksheet (progressive brackets). TY2026 official tables
 * not yet published; remap when IRS/FTB blanks ship.
 * 1_200_000 = 1_192_500 @10% + 7_500 @12% = 119_250 + 900 = 120_150.
 */
describe("engine accuracy: golden ordinary tax", () => {
  it("matches cited worksheet arithmetic at 1_200_000 cents single", () => {
    expect(
      computeOrdinaryTax({
        taxableIncomeCents: 1_200_000,
        filingStatus: "single",
      }).taxCents,
    ).toBe(120_150);
    expect(
      verifyOrdinaryTax(1_200_000, ORDINARY_BRACKETS_2026.single),
    ).toBe(120_150);
  });
});
