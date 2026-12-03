import { describe, expect, it } from "vitest";
import {
  alphaJsonSchemas,
  parseCents,
  ReturnComputationSchema,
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

const emptyDocs = {
  w2s: [] as const,
  form1099Ints: [] as const,
  form1099Divs: [] as const,
  form1099Bs: [] as const,
};

describe("return contracts", () => {
  it("parses ReturnInput with document arrays and rejects floats", () => {
    expect(parseCents(12345)).toBe(12345);
    expect(() => parseCents(12.34)).toThrow();
    expect(
      ReturnInputSchema.parse({
        taxYear: 2026,
        filingStatus: "single",
        ...emptyDocs,
        w2s: [w2],
      }).w2s[0]?.wagesCents,
    ).toBe(8_500_000);
    expect(() =>
      ReturnInputSchema.parse({
        taxYear: 2026,
        filingStatus: "single",
      }),
    ).toThrow();
  });

  it("parses ReturnComputation and rejects float AGI", () => {
    expect(
      ReturnComputationSchema.parse({
        agiCents: 8_512_345,
        taxableIncomeCents: 7_000_000,
        federalTaxCents: 900_000,
        caTaxCents: 400_000,
        worksheets: [{ id: "agi", label: "AGI", cents: 8_512_345 }],
      }).agiCents,
    ).toBe(8_512_345);
    expect(() =>
      ReturnComputationSchema.parse({
        agiCents: 1.5,
        taxableIncomeCents: 0,
        federalTaxCents: 0,
        caTaxCents: 0,
        worksheets: [],
      }),
    ).toThrow();
  });

  it("exports Alpha JSON Schema with integer cents", () => {
    expect(W2FieldsSchema.parse(w2).ssnToken).toBe("[SSN_1]");
    expect(alphaJsonSchemas.w2Fields.properties.wagesCents.type).toBe(
      "integer",
    );
    expect(alphaJsonSchemas.returnComputation.properties.agiCents.type).toBe(
      "integer",
    );
  });
});
