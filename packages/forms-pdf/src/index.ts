import { PDFDocument } from "pdf-lib";

export type FormFillRequest = {
  formId: string;
  /** Field name to string value after local re-id. */
  values: Record<string, string>;
};

/**
 * pdf-lib form fill stub.
 * Phase 4 loads official IRS/FTB blanks and maps AcroForm fields.
 */
export async function createBlankStubPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage();
  return doc.save();
}

export async function fillFormStub(
  request: FormFillRequest,
): Promise<Uint8Array> {
  if (!request.formId) {
    throw new Error("formId is required");
  }
  // Official blanks and field maps land in Phase 4.
  void request.values;
  return createBlankStubPdf();
}

export {
  buildMailingChecklist,
  buildPacket,
  type MailingChecklistItem,
  type PacketResult,
} from "./packet.js";
export {
  assertPacketCompleteness, F1040_MANIFEST, F540_MANIFEST, PACKET_MANIFESTS, validateFormCompleteness,
  type CompletenessContext, type CompletenessIssue, type FieldRequirement, type ManifestField, type PacketFormId,
} from "./manifest.js";
export {
  assertPdfBlankFieldGate, buildBlankFieldReport, COMPLETE_PACKET_VALUES, reportBlocksPacket,
  type BlankFieldReport,
} from "./readback.js";
