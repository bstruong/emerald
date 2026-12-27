import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { COMPLETE_PACKET_VALUES } from "@taxprep/forms-pdf";
import { PipelineRedactor, StubRedactor } from "@taxprep/redact";
import { createApp, type FieldRow } from "./app.js";
import { openVaultPersistence } from "./persistence.js";

const w2 = readFileSync(new URL("../../../fixtures/synthetic/w2-basic/document.txt", import.meta.url), "utf8");

it("reloads documents, field reviews, and sign-off after restart", async () => {
  const dir = mkdtempSync(join(tmpdir(), "emerald-vault-"));
  let persistence = openVaultPersistence(dir);
  const open = () => createApp([], new PipelineRedactor(new StubRedactor()), COMPLETE_PACKET_VALUES, [], persistence);
  const upload = (app: ReturnType<typeof createApp>) => {
    const form = new FormData();
    form.set("file", new File([w2], "synthetic-w2.pdf", { type: "application/pdf" }));
    return app.request("/api/documents", { method: "POST", body: form });
  };
  try {
    let app = open();
    expect((await upload(app)).status).toBe(201);
    const { fields } = await (await app.request("/api/documents/doc_1/fields")).json() as { fields: FieldRow[] };
    expect((await app.request("/api/packet", { method: "POST" })).status).toBe(403);
    for (const field of fields) {
      const wages = field.path === "wagesCents";
      const res = await app.request(
        `/api/documents/doc_1/fields/${field.id}/${wages ? "edit" : "approve"}`,
        wages
          ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value: "8600000" }) }
          : { method: "POST" },
      );
      expect(res.status).toBe(200);
    }
    const before = await (await app.request("/api/documents/doc_1/fields")).json();
    persistence.close();
    persistence = openVaultPersistence(dir);
    app = open();
    expect(await (await app.request("/api/documents/doc_1/fields")).json()).toEqual(before);
    expect(await (await app.request("/api/documents/doc_1/preview")).json()).toMatchObject({ vaultOriginalText: w2 });
    expect(await (await app.request("/api/signoff")).json()).toEqual({ signedOff: false });

    expect((await app.request("/api/signoff", { method: "POST" })).status).toBe(200);
    persistence.close();
    persistence = openVaultPersistence(dir);
    app = open();
    expect(await (await app.request("/api/signoff")).json()).toEqual({ signedOff: true });
    expect((await app.request("/api/packet", { method: "POST" })).status).toBe(200);
    expect(await (await upload(app)).json()).toMatchObject({ id: "doc_2" });
  } finally {
    persistence.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
