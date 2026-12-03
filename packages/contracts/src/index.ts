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

/** Stub ReturnInput; Phase 1 expands fields and JSON Schema export. */
export const ReturnInputSchema = z.object({
  taxYear: TaxYearSchema,
  filingStatus: FilingStatusSchema,
});
export type ReturnInput = z.infer<typeof ReturnInputSchema>;

export function parseCents(value: unknown): Cents {
  return CentsSchema.parse(value);
}
