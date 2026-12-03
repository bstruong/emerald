import { z } from "zod";

/** Money is always integer cents. Fail loud on floats. */
export const CentsSchema = z.number().int();
export type Cents = z.infer<typeof CentsSchema>;

export const TaxYearSchema = z.literal(2026);
export type TaxYear = z.infer<typeof TaxYearSchema>;

export const FilingStatusSchema = z.enum([
  "single",
  "married_filing_jointly",
]);
export type FilingStatus = z.infer<typeof FilingStatusSchema>;

export const FormTypeSchema = z.enum([
  "W2",
  "1099_INT",
  "1099_DIV",
  "1099_B",
  "UNKNOWN",
]);
export type FormType = z.infer<typeof FormTypeSchema>;

/** Opaque Vault tokens; plaintext lives only in the redaction map. */
export const IdentityTokenSchema = z
  .string()
  .regex(/^\[(PERSON|SSN|EIN|ADDR|ACCOUNT|PAYER)_\d+\]$/);
export type IdentityToken = z.infer<typeof IdentityTokenSchema>;

export const W2FieldsSchema = z.object({
  employerToken: IdentityTokenSchema,
  employeeToken: IdentityTokenSchema,
  ssnToken: IdentityTokenSchema,
  addressToken: IdentityTokenSchema,
  wagesCents: CentsSchema,
  federalWithheldCents: CentsSchema,
  socialSecurityWagesCents: CentsSchema,
  socialSecurityTaxCents: CentsSchema,
  medicareWagesCents: CentsSchema,
  medicareTaxCents: CentsSchema,
  stateWagesCents: CentsSchema,
  stateWithheldCents: CentsSchema,
});
export type W2Fields = z.infer<typeof W2FieldsSchema>;

export const F1099IntFieldsSchema = z.object({
  payerToken: IdentityTokenSchema,
  accountToken: IdentityTokenSchema,
  interestCents: CentsSchema,
  taxExemptInterestCents: CentsSchema,
});
export type F1099IntFields = z.infer<typeof F1099IntFieldsSchema>;

export const F1099DivFieldsSchema = z.object({
  payerToken: IdentityTokenSchema,
  accountToken: IdentityTokenSchema,
  ordinaryDividendsCents: CentsSchema,
  qualifiedDividendsCents: CentsSchema,
  capitalGainDistributionsCents: CentsSchema,
});
export type F1099DivFields = z.infer<typeof F1099DivFieldsSchema>;

export const F1099BLotSchema = z.object({
  descriptionToken: IdentityTokenSchema,
  proceedsCents: CentsSchema,
  basisCents: CentsSchema,
  washSaleLossDisallowedCents: CentsSchema,
  term: z.enum(["short", "long"]),
  covered: z.boolean(),
});
export type F1099BLot = z.infer<typeof F1099BLotSchema>;

export const F1099BFieldsSchema = z.object({
  payerToken: IdentityTokenSchema,
  accountToken: IdentityTokenSchema,
  lots: z.array(F1099BLotSchema).min(1),
});
export type F1099BFields = z.infer<typeof F1099BFieldsSchema>;

/** Approved tokenized fields feeding the deterministic engines. */
export const ReturnInputSchema = z.object({
  taxYear: TaxYearSchema,
  filingStatus: FilingStatusSchema,
  w2s: z.array(W2FieldsSchema),
  form1099Ints: z.array(F1099IntFieldsSchema),
  form1099Divs: z.array(F1099DivFieldsSchema),
  form1099Bs: z.array(F1099BFieldsSchema),
});
export type ReturnInput = z.infer<typeof ReturnInputSchema>;

export const WorksheetLineSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  cents: CentsSchema,
});
export type WorksheetLine = z.infer<typeof WorksheetLineSchema>;

/** Engine output; all money fields remain integer cents. */
export const ReturnComputationSchema = z.object({
  agiCents: CentsSchema,
  taxableIncomeCents: CentsSchema,
  federalTaxCents: CentsSchema,
  caTaxCents: CentsSchema,
  worksheets: z.array(WorksheetLineSchema),
});
export type ReturnComputation = z.infer<typeof ReturnComputationSchema>;

export function parseCents(value: unknown): Cents {
  return CentsSchema.parse(value);
}

export { alphaJsonSchemas } from "./json-schema.js";


