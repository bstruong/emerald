import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { openIrsIndex, SEED_CHUNKS_TY2026 } from "./index.js";

it("reloads the FTS5 index from disk", () => {
  const dir = mkdtempSync(join(tmpdir(), "emerald-index-"));
  try {
    const filename = join(dir, "irs-index.sqlite");
    const first = openIrsIndex(SEED_CHUNKS_TY2026, filename);
    first.close();
    const reopened = openIrsIndex([], filename);
    try {
      expect(reopened.search({ query: "wages" })).toHaveLength(1);
    } finally {
      reopened.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
