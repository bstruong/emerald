import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("Vault Phase 4 smoke routes", () => {
  it("returns health ok JSON", async () => {
    const res = await createApp().request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      service: "vault",
      taxYearTarget: 2026,
    });
  });

  it("returns empty documents list", async () => {
    const res = await createApp().request("/api/documents");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ documents: [] });
  });
});
