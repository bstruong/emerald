import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildMailingChecklist, buildPacket } from "./packet.js";
import { buildBlankFieldReport, COMPLETE_PACKET_VALUES, reportBlocksPacket } from "./readback.js";

describe("packet blank-field gate", () => {
  it("blocks incomplete; passes complete; flags unmapped PDF field", async () => {
    expect(buildMailingChecklist().map((c) => c.formId)).toEqual(["f1040", "f540"]);
    await expect(buildPacket({ signedOff: false, values: {} })).rejects.toThrow(/sign-off/);
    await expect(buildPacket({ signedOff: true, values: { primaryName: "[PERSON_1]" } })).rejects.toThrow(/blank-field gate/);
    const packet = await buildPacket({ signedOff: true, values: COMPLETE_PACKET_VALUES });
    expect(packet.blankFieldReports.every((r) => !reportBlocksPacket(r))).toBe(true);

    const doc = await PDFDocument.create();
    const page = doc.addPage();
    const form = doc.getForm();
    for (const [name, text] of Object.entries({ ...COMPLETE_PACKET_VALUES, mysteryField: "" })) {
      const tf = form.createTextField(name);
      tf.setText(text);
      tf.addToPage(page, { x: 10, y: 700, width: 80, height: 10 });
    }
    const report = await buildBlankFieldReport("f1040", await doc.save(), { filingStatus: "single", values: COMPLETE_PACKET_VALUES });
    expect(report.unmappedFields).toContain("mysteryField");
    expect(reportBlocksPacket(report)).toBe(true);
  });
});
