import { describe, expect, it } from "vitest";
import { buildMailingChecklist, buildPacket } from "./packet.js";

describe("packet scaffold", () => {
  it("emits checklist and fills stubs after sign-off", async () => {
    expect(buildMailingChecklist().map((c) => c.formId)).toEqual(["f1040", "f540"]);
    await expect(buildPacket({ signedOff: false, values: {} })).rejects.toThrow(/sign-off/);
    const packet = await buildPacket({ signedOff: true, values: { name: "[PERSON_1]" } });
    expect(packet.forms).toHaveLength(2);
    expect(packet.forms.every((f) => f.pdfBytes.byteLength > 0)).toBe(true);
  });
});
