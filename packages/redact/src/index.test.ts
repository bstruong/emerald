import { describe, expect, it } from "vitest";
import { StubRedactor } from "./index.js";

describe("StubRedactor", () => {
  it("returns text unchanged with empty map", async () => {
    const redactor = new StubRedactor();
    const result = await redactor.redact("SYNTHETIC Payroll wages");
    expect(result.redactedText).toBe("SYNTHETIC Payroll wages");
    expect(result.entries).toEqual([]);
  });
});
