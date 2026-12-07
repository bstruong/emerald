import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { COMPLETE_PACKET_VALUES } from "@taxprep/forms-pdf";
import { PipelineRedactor, StubRedactor } from "@taxprep/redact";
import { createApp, type VaultDocument } from "./app.js";

const w2Text = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "../../../fixtures/synthetic/w2-basic/document.txt"),
  "utf8",
);

describe("Vault redacted preview", () => {
  it("redacts uploaded W-2 fixture text without leaking SSN", async () => {
    const store: VaultDocument[] = [];
    const app = createApp(store, new PipelineRedactor(new StubRedactor()));
    const form = new FormData();
    form.set("file", new File([w2Text], "w2.pdf", { type: "application/pdf" }));
    const post = await app.request("/api/documents", { method: "POST", body: form });
    expect(post.status).toBe(201);
    const { id } = (await post.json()) as { id: string };
    expect(await (await app.request("/api/documents")).json()).toEqual({
      documents: [{ id, name: "w2.pdf", sizeBytes: w2Text.length }],
    });
    const preview = await app.request(`/api/documents/${id}/preview`);
    expect(preview.status).toBe(200);
    const body = (await preview.json()) as {
      vaultOriginalText: string;
      frontierRedactedText: string;
      entryCount: number;
    };
    expect(body.vaultOriginalText).toMatch(/\b000-00-0001\b/);
    expect(body.frontierRedactedText).toContain("[SSN_1]");
    expect(body.frontierRedactedText).not.toMatch(/\b000-00-0001\b/);
    expect(body.entryCount).toBeGreaterThan(0);
    const listedMeta = JSON.stringify(await (await app.request("/api/documents")).json());
    expect(listedMeta).not.toContain("000-00-0001");
    const listed = (await (await app.request(`/api/documents/${id}/fields`)).json()) as {
      fields: Array<{
        id: string;
        status: string;
        confidence: number;
        source: string;
        path: string;
      }>;
    };
    expect(listed.fields.every((f) => f.status === "pending")).toBe(true);
    expect(listed.fields.every((f) => Number.isInteger(f.confidence))).toBe(true);
    expect(listed.fields.every((f) => f.source.length > 0)).toBe(true);
    const wages = listed.fields.find((f) => f.path === "wagesCents");
    expect(wages?.confidence).toBe(97);
    expect(wages?.source).toMatch(/Wages tips other compensation/i);
    const fieldId = listed.fields[0]!.id;
    expect(
      await (await app.request(`/api/documents/${id}/fields/${fieldId}/approve`, { method: "POST" })).json(),
    ).toMatchObject({ status: "approved" });
    expect(
      await (
        await app.request(`/api/documents/${id}/fields/${fieldId}/edit`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ value: "[TOKEN_EDIT]" }),
        })
      ).json(),
    ).toMatchObject({ status: "edited", value: "[TOKEN_EDIT]" });
    const all = (await (await app.request(`/api/documents/${id}/fields`)).json()) as {
      fields: Array<{ id: string; status: string }>;
    };
    for (const f of all.fields) {
      if (f.status === "pending") {
        await app.request(`/api/documents/${id}/fields/${f.id}/approve`, { method: "POST" });
      }
    }
    const computation = (await (await app.request("/api/return")).json()) as {
      agiCents: number;
      federalTaxCents: number;
      caTaxCents: number;
    };
    expect(computation.agiCents).toBe(8_500_000);
    expect(computation.federalTaxCents).toBeGreaterThan(0);
    expect(computation.caTaxCents).toBeGreaterThan(0);
    expect((await app.request("/api/packet", { method: "POST" })).status).toBe(403);
    const signed = (await (await app.request("/api/signoff", { method: "POST" })).json()) as {
      signedOff: boolean;
      blankFieldReports: unknown[];
    };
    expect(signed.signedOff).toBe(true);
    expect(signed.blankFieldReports).toHaveLength(2);
    const packet = (await (await app.request("/api/packet", { method: "POST" })).json()) as {
      ok: boolean;
      checklist: Array<{ formId: string }>;
      forms: Array<{ formId: string; byteLength: number }>;
      blankFieldReports: unknown[];
    };
    expect(packet.ok).toBe(true);
    expect(packet.checklist.map((c) => c.formId)).toEqual(["f1040", "f540"]);
    expect(packet.forms.every((f) => f.byteLength > 0)).toBe(true);
    expect(packet.blankFieldReports).toHaveLength(2);

    const gapStore: VaultDocument[] = [{
      id: "d1", name: "x.pdf", sizeBytes: 1, rawText: "x",
      fields: [{ id: "f1", path: "SSN", value: "[SSN_1]", status: "approved", confidence: 99, source: "SSN" }],
    }];
    const blocked = createApp(gapStore, new PipelineRedactor(new StubRedactor()), {
      filingStatus: "single", primaryName: "[PERSON_1]",
    });
    const gap = await blocked.request("/api/signoff", { method: "POST" });
    expect(gap.status).toBe(409);
    expect(((await gap.json()) as { signedOff: boolean }).signedOff).toBe(false);

    const flag = {
      fieldName: "wagesLine1a", kind: "empty_required", message: "empty",
      citation: "1040-instr-synth 1040 line 1a", citationBody: "body",
      providers: ["anthropic", "xai"], disagreement: true,
    };
    const flagged = createApp(store, new PipelineRedactor(new StubRedactor()), COMPLETE_PACKET_VALUES, [flag]);
    const hdr = { "content-type": "application/json" };
    expect((await flagged.request("/api/signoff", { method: "POST", headers: hdr, body: "{}" })).status).toBe(409);
    const acked = await flagged.request("/api/signoff", {
      method: "POST", headers: hdr,
      body: JSON.stringify({ acknowledgedKeys: [`${flag.fieldName}|${flag.kind}|${flag.citation}`] }),
    });
    expect(((await acked.json()) as { signedOff: boolean }).signedOff).toBe(true);
  });
});
