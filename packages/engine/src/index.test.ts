import { describe, expect, it } from "vitest";
import type { ReturnInput } from "@taxprep/contracts";
import { computeReturnStub } from "./index.js";

const empty: Pick<
  ReturnInput,
  "w2s" | "form1099Ints" | "form1099Divs" | "form1099Bs"
> = { w2s: [], form1099Ints: [], form1099Divs: [], form1099Bs: [] };

describe("computeReturnStub", () => {
  it("returns zero AGI when no income docs", () => {
    const result = computeReturnStub({
      taxYear: 2026,
      filingStatus: "single",
      ...empty,
    });
    expect(result.agiCents).toBe(0);
    expect(result.taxCents).toBe(0);
  });
});
