/** Per-form field rules for packet forms currently filled (f1040, f540). */

export type FieldRequirement = "required" | "conditional" | "optional" | "n/a";
export type PacketFormId = "f1040" | "f540";
export type CompletenessContext = {
  filingStatus: "single" | "married_filing_jointly";
  values: Record<string, string>;
};
export type ManifestField = {
  fieldName: string;
  requirement: FieldRequirement;
  citation: string;
  when?: (ctx: CompletenessContext) => boolean;
};

const mfj = (c: CompletenessContext) => c.filingStatus === "married_filing_jointly";

/** IRS Form 1040 instructions: filing status, identity, lines 1a-37. */
export const F1040_MANIFEST: ManifestField[] = [
  { fieldName: "filingStatus", requirement: "required", citation: "Form 1040 Instructions: Filing Status" },
  { fieldName: "primaryName", requirement: "required", citation: "Form 1040: Your first name and last name" },
  { fieldName: "primarySsn", requirement: "required", citation: "Form 1040: Your social security number" },
  { fieldName: "spouseName", requirement: "conditional", citation: "Form 1040: Spouse name (MFJ)", when: mfj },
  { fieldName: "spouseSsn", requirement: "conditional", citation: "Form 1040: Spouse SSN (MFJ)", when: mfj },
  { fieldName: "address", requirement: "required", citation: "Form 1040: Home address" },
  { fieldName: "digitalAssets", requirement: "required", citation: "Form 1040: Digital assets question" },
  { fieldName: "wagesLine1a", requirement: "required", citation: "Form 1040 line 1a: Wages" },
  { fieldName: "agi", requirement: "required", citation: "Form 1040 line 11: AGI" },
  { fieldName: "taxableIncome", requirement: "required", citation: "Form 1040 line 15: Taxable income" },
  { fieldName: "totalTax", requirement: "required", citation: "Form 1040 line 24: Total tax" },
  { fieldName: "federalWithheld", requirement: "required", citation: "Form 1040 line 25d: Federal withheld" },
  { fieldName: "refund", requirement: "required", citation: "Form 1040 line 34: Refund (0 if none)" },
  { fieldName: "amountOwed", requirement: "required", citation: "Form 1040 line 37: Amount owed (0 if none)" },
  { fieldName: "thirdPartyDesignee", requirement: "optional", citation: "Form 1040: Third Party Designee" },
  { fieldName: "paidPreparer", requirement: "n/a", citation: "Form 1040: Paid preparer (self-prepared)" },
];

/** FTB 540 Booklet: identity + tax/payment lines. */
export const F540_MANIFEST: ManifestField[] = [
  { fieldName: "filingStatus", requirement: "required", citation: "FTB 540 Booklet: Filing Status" },
  { fieldName: "primaryName", requirement: "required", citation: "FTB 540: Your name" },
  { fieldName: "primarySsn", requirement: "required", citation: "FTB 540: SSN or ITIN" },
  { fieldName: "spouseName", requirement: "conditional", citation: "FTB 540: Spouse name (MFJ)", when: mfj },
  { fieldName: "spouseSsn", requirement: "conditional", citation: "FTB 540: Spouse SSN (MFJ)", when: mfj },
  { fieldName: "address", requirement: "required", citation: "FTB 540: Address" },
  { fieldName: "caWages", requirement: "required", citation: "FTB 540 line 12: State wages" },
  { fieldName: "caTax", requirement: "required", citation: "FTB 540 line 35: Tax" },
  { fieldName: "caWithheld", requirement: "required", citation: "FTB 540 line 71: CA withheld" },
  { fieldName: "caRefund", requirement: "required", citation: "FTB 540 line 101: Overpaid (0 if none)" },
  { fieldName: "caAmountOwed", requirement: "required", citation: "FTB 540 line 104: Amount owed (0 if none)" },
  { fieldName: "paidPreparer", requirement: "n/a", citation: "FTB 540: Paid preparer (self-prepared)" },
];

export const PACKET_MANIFESTS: Record<PacketFormId, readonly ManifestField[]> = {
  f1040: F1040_MANIFEST,
  f540: F540_MANIFEST,
};

export type CompletenessIssue = {
  formId: PacketFormId;
  fieldName: string;
  requirement: FieldRequirement;
  reason: string;
  citation: string;
};

/** Validate return-model values against a form manifest. */
export function validateFormCompleteness(formId: PacketFormId, ctx: CompletenessContext): CompletenessIssue[] {
  const issues: CompletenessIssue[] = [];
  for (const field of PACKET_MANIFESTS[formId]) {
    if (field.requirement === "optional" || field.requirement === "n/a") continue;
    const need =
      field.requirement === "required" ||
      (field.requirement === "conditional" && (field.when?.(ctx) ?? false));
    if (!need) continue;
    const v = ctx.values[field.fieldName];
    if (v !== undefined && v.trim() !== "") continue;
    issues.push({
      formId,
      fieldName: field.fieldName,
      requirement: field.requirement,
      reason: `empty ${field.requirement} field`,
      citation: field.citation,
    });
  }
  return issues;
}

/** Fail loud if any packet form is missing a required/applicable field. */
export function assertPacketCompleteness(formIds: readonly PacketFormId[], ctx: CompletenessContext): void {
  const issues = formIds.flatMap((id) => validateFormCompleteness(id, ctx));
  if (issues.length === 0) return;
  throw new Error(
    `packet completeness failed: ${issues.map((i) => `${i.formId}.${i.fieldName}: ${i.reason} (${i.citation})`).join("; ")}`,
  );
}
