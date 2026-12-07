import type { ReturnInput } from "@taxprep/contracts";
import { computeFederalReturn } from "@taxprep/engine";
import type { FieldRow, VaultDocument } from "./app.js";

const MONEY: ReadonlyArray<readonly [string, RegExp]> = [
  ["wagesCents", /Wages tips other compensation:\s*([\d.]+)/i],
  ["federalWithheldCents", /Federal income tax withheld:\s*([\d.]+)/i],
  ["socialSecurityWagesCents", /Social security wages:\s*([\d.]+)/i],
  ["socialSecurityTaxCents", /Social security tax withheld:\s*([\d.]+)/i],
  ["medicareWagesCents", /Medicare wages and tips:\s*([\d.]+)/i],
  ["medicareTaxCents", /Medicare tax withheld:\s*([\d.]+)/i],
  ["stateWagesCents", /State wages tips etc:\s*([\d.]+)/i],
  ["stateWithheldCents", /State income tax:\s*([\d.]+)/i],
];

export function dollarsToCents(raw: string): number {
  const m = /^(\d+)\.(\d{2})$/.exec(raw) ?? /^(\d+)$/.exec(raw);
  if (!m) throw new Error(`invalid dollars: ${raw}`);
  return Number(m[1]) * 100 + (m[2] ? Number(m[2]) : 0);
}

export function seedMoneyFields(rawText: string, startAt: number): FieldRow[] {
  const out: FieldRow[] = [];
  let n = startAt;
  for (const [path, re] of MONEY) {
    const m = rawText.match(re);
    if (!m?.[1]) continue;
    n += 1;
    // federal withheld uses a lower demo confidence to exercise the warn badge
    const confidence = path === "federalWithheldCents" ? 81 : 97;
    out.push({
      id: `field_${String(n)}`,
      path,
      value: String(dollarsToCents(m[1])),
      status: "pending",
      confidence,
      source: m[0],
    });
  }
  return out;
}

function cents(byPath: Map<string, string>, path: string): number {
  const raw = byPath.get(path);
  if (raw === undefined || !/^-?\d+$/.test(raw)) throw new Error(`missing cents field: ${path}`);
  return Number(raw);
}

function token(byPath: Map<string, string>, keys: string[], fallback: string): string {
  for (const key of keys) {
    const v = byPath.get(key);
    if (v !== undefined) return v;
  }
  return fallback;
}

export function computeApprovedReturn(docs: readonly VaultDocument[]) {
  if (docs.length === 0) throw new Error("no documents uploaded");
  const byPath = new Map<string, string>();
  for (const doc of docs) {
    for (const field of doc.fields) {
      if (field.status === "pending") throw new Error(`field ${field.id} is pending`);
      byPath.set(field.path, field.value);
    }
  }
  const input: ReturnInput = {
    taxYear: 2026,
    filingStatus: "single",
    w2s: [{
      employerToken: token(byPath, ["payer", "employerToken"], "[PAYER_1]"),
      employeeToken: token(byPath, ["person", "employeeToken"], "[PERSON_1]"),
      ssnToken: token(byPath, ["ssn", "ssnToken"], "[SSN_1]"),
      addressToken: token(byPath, ["address", "addressToken"], "[ADDR_1]"),
      wagesCents: cents(byPath, "wagesCents"),
      federalWithheldCents: cents(byPath, "federalWithheldCents"),
      socialSecurityWagesCents: cents(byPath, "socialSecurityWagesCents"),
      socialSecurityTaxCents: cents(byPath, "socialSecurityTaxCents"),
      medicareWagesCents: cents(byPath, "medicareWagesCents"),
      medicareTaxCents: cents(byPath, "medicareTaxCents"),
      stateWagesCents: cents(byPath, "stateWagesCents"),
      stateWithheldCents: cents(byPath, "stateWithheldCents"),
    }],
    form1099Ints: [],
    form1099Divs: [],
    form1099Bs: [],
  };
  return computeFederalReturn(input);
}
