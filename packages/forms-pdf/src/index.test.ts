import { describe, expect, it } from "vitest";
import { createBlankStubPdf, fillFormStub } from "./index.js";

describe("forms-pdf stub", () => {
  it("creates a minimal PDF", async () => {
    const bytes = await createBlankStubPdf();
    expect(bytes.byteLength).toBeGreaterThan(0);
  });

  it("fills a stub form without official blanks", async () => {
    const bytes = await fillFormStub({
      formId: "f1040",
      values: { "topmostSubform[0].Page1[0].f1_01[0]": "[PERSON_1]" },
    });
    expect(bytes.byteLength).toBeGreaterThan(0);
  });

  it("fails loud without formId", async () => {
    await expect(
      fillFormStub({ formId: "", values: {} }),
    ).rejects.toThrow(/formId/);
  });
});
