import { describe, expect, it } from "vitest";
import { computeReturnStub } from "./index.js";

describe("computeReturnStub", () => {
  it("returns zeroed stub computation for TY2026", () => {
    const result = computeReturnStub({
      taxYear: 2026,
      filingStatus: "single",
    });
    expect(result.agiCents).toBe(0);
    expect(result.taxCents).toBe(0);
  });
});
