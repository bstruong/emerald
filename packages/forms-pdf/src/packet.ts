import { PDFDocument } from "pdf-lib";
import { PACKET_MANIFESTS, type CompletenessContext, type PacketFormId } from "./manifest.js";
import { assertPdfBlankFieldGate, type BlankFieldReport } from "./readback.js";

export type MailingChecklistItem = {
  formId: string;
  purpose: string;
  mailTo: string;
  copiesToKeep: number;
};

export type PacketResult = {
  checklist: MailingChecklistItem[];
  forms: Array<{ formId: string; pdfBytes: Uint8Array }>;
  blankFieldReports: BlankFieldReport[];
};

export function buildMailingChecklist(): MailingChecklistItem[] {
  return [
    { formId: "f1040", purpose: "Federal Form 1040", mailTo: "IRS (see Form 1040 instructions)", copiesToKeep: 1 },
    { formId: "f540", purpose: "California Form 540", mailTo: "FTB (see Form 540 booklet)", copiesToKeep: 1 },
  ];
}

/** Fill path only (read-back never calls this). */
async function fillPacketForm(formId: PacketFormId, values: Record<string, string>): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage();
  const form = doc.getForm();
  let y = 720;
  for (const field of PACKET_MANIFESTS[formId]) {
    const tf = form.createTextField(field.fieldName);
    tf.setText(values[field.fieldName] ?? "");
    tf.addToPage(page, { x: 40, y, width: 220, height: 12 });
    y -= 14;
  }
  return doc.save();
}

/** Build filled PDFs + checklist. Blocks without sign-off or on blank-field gate. */
export async function buildPacket(args: {
  signedOff: boolean;
  values: Record<string, string>;
}): Promise<PacketResult> {
  if (!args.signedOff) throw new Error("sign-off required before packet generation");
  const filingStatus: CompletenessContext["filingStatus"] =
    args.values.filingStatus === "married_filing_jointly" ? "married_filing_jointly" : "single";
  const ctx: CompletenessContext = { filingStatus, values: args.values };
  const checklist = buildMailingChecklist();
  const forms: PacketResult["forms"] = [];
  const blankFieldReports: BlankFieldReport[] = [];
  for (const item of checklist) {
    const formId = item.formId as PacketFormId;
    const pdfBytes = await fillPacketForm(formId, args.values);
    blankFieldReports.push(await assertPdfBlankFieldGate(formId, pdfBytes, ctx));
    forms.push({ formId, pdfBytes });
  }
  return { checklist, forms, blankFieldReports };
}
