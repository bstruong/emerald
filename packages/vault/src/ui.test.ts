import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { createApp } from "./app.js";
import { serveUi } from "./ui.js";

it("serves the UI and API on the same origin", async () => {
  const dir = mkdtempSync(join(tmpdir(), "emerald-ui-"));
  try {
    writeFileSync(join(dir, "index.html"), "<html>SYNTHETIC UI</html>");
    writeFileSync(join(dir, "app.js"), "console.log('synthetic');");
    const app = createApp();
    serveUi(app, dir);
    expect(await (await app.request("/")).text()).toContain("SYNTHETIC UI");
    const asset = await app.request("/app.js");
    expect(asset.status).toBe(200);
    expect(asset.headers.get("content-type")).toContain("javascript");
    expect(await (await app.request("/api/documents")).json()).toEqual({ documents: [] });
    expect((await app.request("/health")).status).toBe(200);
    expect((await app.request("/api/missing")).status).toBe(404);
    expect((await app.request("/missing.js")).status).toBe(404);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
