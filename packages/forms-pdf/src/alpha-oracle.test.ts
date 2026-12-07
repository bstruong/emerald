import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { buildPacket } from "./packet.js";
import {
  buildBlankFieldReport,
  COMPLETE_PACKET_VALUES,
  reportBlocksPacket,
} from "./readback.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const taskDir = join(root, "scenarios/tax-prep-pipeline/tasks/packet-blank-field-gate");

describe("Alpha oracle: packet-blank-field-gate", () => {
  it("passes complete packet; fails blank required and unmapped (gate 1.0)", async () => {
    const expected = JSON.parse(readFileSync(join(taskDir, "expected.json"), "utf8")) as {
      blankRequiredField: string;
      unmappedField: string;
      throwPattern: string;
      unmappedReason: string;
    };
    const scenario = JSON.parse(
      readFileSync(join(root, "scenarios/tax-prep-pipeline/scenario.json"), "utf8"),
    ) as { qualification: { "packet-blank-field-gate": { gate_pass_at_1: number } } };
    expect(scenario.qualification["packet-blank-field-gate"].gate_pass_at_1).toBe(1);

    const ok = await buildPacket({ signedOff: true, values: COMPLETE_PACKET_VALUES });
    expect(ok.blankFieldReports.every((r) => !reportBlocksPacket(r))).toBe(true);

    const blanked = { ...COMPLETE_PACKET_VALUES, [expected.blankRequiredField]: "" };
    await expect(buildPacket({ signedOff: true, values: blanked })).rejects.toThrow(
      new RegExp(expected.throwPattern),
    );

    const doc = await PDFDocument.create();
    const page = doc.addPage();
    const form = doc.getForm();
    for (const [name, text] of Object.entries({ ...COMPLETE_PACKET_VALUES, [expected.unmappedField]: "" })) {
      const tf = form.createTextField(name);
      tf.setText(text);
      tf.addToPage(page, { x: 10, y: 700, width: 80, height: 10 });
    }
    const report = await buildBlankFieldReport("f1040", await doc.save(), {
      filingStatus: "single",
      values: COMPLETE_PACKET_VALUES,
    });
    expect(report.unmappedFields).toContain(expected.unmappedField);
    expect(report.blanks.some((b) => b.fieldName === expected.unmappedField && b.reason === expected.unmappedReason)).toBe(true);
    expect(reportBlocksPacket(report)).toBe(true);
  });
});
