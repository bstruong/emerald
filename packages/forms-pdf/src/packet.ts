import { PDFDocument } from "pdf-lib";

export type MailingChecklistItem = {
  formId: string;
  purpose: string;
  mailTo: string;
  copiesToKeep: number;
};

export type PacketResult = {
  checklist: MailingChecklistItem[];
  forms: Array<{ formId: string; pdfBytes: Uint8Array }>;
};

export function buildMailingChecklist(): MailingChecklistItem[] {
  return [
    { formId: "f1040", purpose: "Federal Form 1040", mailTo: "IRS (see Form 1040 instructions)", copiesToKeep: 1 },
    { formId: "f540", purpose: "California Form 540", mailTo: "FTB (see Form 540 booklet)", copiesToKeep: 1 },
  ];
}

async function stubPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage();
  return doc.save();
}

/** Build filled stub PDFs + checklist. Fail loud without sign-off. */
export async function buildPacket(args: {
  signedOff: boolean;
  values: Record<string, string>;
}): Promise<PacketResult> {
  if (!args.signedOff) throw new Error("sign-off required before packet generation");
  void args.values;
  const checklist = buildMailingChecklist();
  const forms = [];
  for (const item of checklist) {
    forms.push({ formId: item.formId, pdfBytes: await stubPdf() });
  }
  return { checklist, forms };
}
