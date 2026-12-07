import { PDFDocument } from "pdf-lib";
import {
  PACKET_MANIFESTS,
  type CompletenessContext,
  type FieldRequirement,
  type PacketFormId,
} from "./manifest.js";

export type BlankFieldEntry = {
  fieldName: string;
  classification: FieldRequirement | "unmapped";
  reason: string;
  citation: string;
};
export type BlankFieldReport = { formId: PacketFormId; blanks: BlankFieldEntry[]; unmappedFields: string[] };

/** Independent AcroForm read-back: load only, never fill. */
export async function readAcroFormTexts(pdfBytes: Uint8Array): Promise<Record<string, string>> {
  const form = (await PDFDocument.load(pdfBytes)).getForm();
  const out: Record<string, string> = {};
  for (const field of form.getFields()) {
    const name = field.getName();
    try { out[name] = form.getTextField(name).getText() ?? ""; } catch { out[name] = ""; }
  }
  return out;
}

/** Classify every empty AcroForm field; track unmapped names. */
export async function buildBlankFieldReport(
  formId: PacketFormId, pdfBytes: Uint8Array, ctx: CompletenessContext,
): Promise<BlankFieldReport> {
  const texts = await readAcroFormTexts(pdfBytes);
  const byName = new Map(PACKET_MANIFESTS[formId].map((m) => [m.fieldName, m]));
  const blanks: BlankFieldEntry[] = [];
  const unmappedFields: string[] = [];
  for (const [name, value] of Object.entries(texts)) {
    const m = byName.get(name);
    if (!m) {
      unmappedFields.push(name);
      if (value.trim() === "") {
        blanks.push({ fieldName: name, classification: "unmapped", reason: "empty field not in manifest", citation: "n/a" });
      }
      continue;
    }
    if (value.trim() !== "") continue;
    const applicable = m.requirement === "required" || (m.requirement === "conditional" && (m.when?.(ctx) ?? false));
    const reason = m.requirement === "optional" ? "empty optional field"
      : m.requirement === "n/a" ? "empty n/a field"
      : m.requirement === "conditional" && !applicable ? "empty conditional not applicable"
      : `empty ${m.requirement} field`;
    blanks.push({ fieldName: name, classification: m.requirement, reason, citation: m.citation });
  }
  return { formId, blanks, unmappedFields };
}

export function reportBlocksPacket(r: BlankFieldReport): boolean {
  return r.unmappedFields.length > 0 || r.blanks.some(
    (b) => b.classification === "required" || b.classification === "unmapped" || b.reason === "empty conditional field",
  );
}

/** Fail loud on empty required/applicable conditional, or any unmanifested PDF field. */
export async function assertPdfBlankFieldGate(
  formId: PacketFormId, pdfBytes: Uint8Array, ctx: CompletenessContext,
): Promise<BlankFieldReport> {
  const report = await buildBlankFieldReport(formId, pdfBytes, ctx);
  if (!reportBlocksPacket(report)) return report;
  const parts = [
    ...report.unmappedFields.map((f) => `${f}: field not in manifest`),
    ...report.blanks.filter((b) => b.classification === "required" || b.classification === "unmapped" || b.reason === "empty conditional field")
      .map((b) => `${b.fieldName}: ${b.reason}`),
  ];
  throw new Error(`pdf blank-field gate failed (${formId}): ${[...new Set(parts)].join("; ")}`);
}

/** Synthetic complete packet values (tokens + zero cents as strings). */
export const COMPLETE_PACKET_VALUES: Record<string, string> = {
  filingStatus: "single", primaryName: "[PERSON_1]", primarySsn: "[SSN_1]", address: "[ADDR_1]",
  digitalAssets: "No", wagesLine1a: "0", agi: "0", taxableIncome: "0", totalTax: "0",
  federalWithheld: "0", refund: "0", amountOwed: "0", caWages: "0", caTax: "0",
  caWithheld: "0", caRefund: "0", caAmountOwed: "0",
};
