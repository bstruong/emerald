/** Hand-mirrored JSON Schema for Alpha graders (no extra Zod export deps). */
const cents = { type: "integer" } as const;
const token = { type: "string" } as const;
const moneyKeys = [
  "wagesCents",
  "federalWithheldCents",
  "socialSecurityWagesCents",
  "socialSecurityTaxCents",
  "medicareWagesCents",
  "medicareTaxCents",
  "stateWagesCents",
  "stateWithheldCents",
] as const;

export const alphaJsonSchemas = {
  cents,
  w2Fields: {
    type: "object",
    additionalProperties: false,
    required: [
      "employerToken",
      "employeeToken",
      "ssnToken",
      "addressToken",
      ...moneyKeys,
    ],
    properties: {
      employerToken: token,
      employeeToken: token,
      ssnToken: token,
      addressToken: token,
      ...Object.fromEntries(moneyKeys.map((k) => [k, cents])),
    },
  },
  returnComputation: {
    type: "object",
    additionalProperties: false,
    required: [
      "agiCents",
      "taxableIncomeCents",
      "federalTaxCents",
      "caTaxCents",
      "worksheets",
    ],
    properties: {
      agiCents: cents,
      taxableIncomeCents: cents,
      federalTaxCents: cents,
      caTaxCents: cents,
      worksheets: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "label", "cents"],
          properties: {
            id: { type: "string", minLength: 1 },
            label: { type: "string", minLength: 1 },
            cents,
          },
        },
      },
    },
  },
} as const;
