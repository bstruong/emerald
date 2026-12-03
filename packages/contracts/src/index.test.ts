import { describe, expect, it } from "vitest";
import { parseCents, ReturnInputSchema } from "./index.js";

describe("CentsSchema", () => {
  it("accepts integer cents", () => {
    expect(parseCents(12345)).toBe(12345);
  });

  it("rejects float money", () => {
    expect(() => parseCents(12.34)).toThrow();
  });
});

describe("ReturnInputSchema", () => {
  it("parses a minimal return input", () => {
    const parsed = ReturnInputSchema.parse({
      taxYear: 2026,
      filingStatus: "single",
    });
    expect(parsed.taxYear).toBe(2026);
  });

  it("fails loud on invalid filing status", () => {
    expect(() =>
      ReturnInputSchema.parse({
        taxYear: 2026,
        filingStatus: "head_of_household",
      }),
    ).toThrow();
  });
});
