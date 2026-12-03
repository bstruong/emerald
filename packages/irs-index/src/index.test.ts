import { describe, expect, it } from "vitest";
import { openIrsIndex, searchIrsInstructions } from "./index.js";

describe("searchIrsInstructions FTS5", () => {
  it("returns cited 1040 and Schedule D chunks", () => {
    const index = openIrsIndex();
    const wages = searchIrsInstructions(index, { query: "wages", formId: "1040" });
    expect(wages[0]?.citation).toContain("line 1a");
    const lt = searchIrsInstructions(index, {
      query: "long term capital",
      formId: "ScheduleD",
    });
    expect(lt[0]?.lineId).toBe("15");
    index.close();
  });

  it("fails loud on empty query", () => {
    const index = openIrsIndex();
    expect(() => searchIrsInstructions(index, { query: "..." })).toThrow(/empty query/);
    index.close();
  });
});
