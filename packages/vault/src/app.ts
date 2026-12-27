import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  PipelineRedactor,
  StubRedactor,
  type Redactor,
} from "@taxprep/redact";
import { buildPacket, COMPLETE_PACKET_VALUES } from "@taxprep/forms-pdf";
import { computeApprovedReturn, seedMoneyFields } from "./return-summary.js";
import type { VaultPersistence } from "./persistence.js";

export type HealthResponse = {
  ok: true;
  service: "vault";
  taxYearTarget: 2026;
};

export type FieldStatus = "pending" | "approved" | "edited";
/** confidence is 0-100 integer percent (not money). source is Vault-local snippet. */
export type FieldRow = {
  id: string;
  path: string;
  value: string;
  status: FieldStatus;
  confidence: number;
  source: string;
};

export type VaultDocument = {
  id: string;
  name: string;
  sizeBytes: number;
  /** Vault-local only; never returned on list JSON. Preview may expose as vaultOriginalText to SPA. */
  rawText: string;
  fields: FieldRow[];
};

export type DocumentMeta = {
  id: string;
  name: string;
  sizeBytes: number;
};

function meta(doc: VaultDocument): DocumentMeta {
  return { id: doc.id, name: doc.name, sizeBytes: doc.sizeBytes };
}

function requireDoc(store: VaultDocument[], id: string): VaultDocument {
  const doc = store.find((d) => d.id === id);
  if (!doc) throw new Error("document not found");
  return doc;
}

function assertAllFieldsReviewed(store: VaultDocument[]): void {
  if (store.length === 0) throw new Error("no documents uploaded");
  for (const doc of store) {
    for (const field of doc.fields) {
      if (field.status === "pending") throw new Error(`field ${field.id} is pending`);
    }
  }
}

/** Aggregated second-opinion flag (advisory; never auto-approves). */
export type ReviewFlagGroup = {
  fieldName: string; kind: string; message: string; citation: string;
  citationBody: string; providers: string[]; disagreement: boolean;
};
export function flagAckKey(f: Pick<ReviewFlagGroup, "fieldName" | "kind" | "citation">): string {
  return `${f.fieldName}|${f.kind}|${f.citation}`;
}

export function createApp(
  store: VaultDocument[] = [],
  redactor: Redactor = new PipelineRedactor(new StubRedactor()),
  packetValues: Record<string, string> = COMPLETE_PACKET_VALUES,
  reviewFlags: ReviewFlagGroup[] = [],
  persistence?: VaultPersistence,
): Hono {
  const app = new Hono();
  let saved = persistence?.load() ?? { documents: structuredClone(store), nextId: 1, signedOff: false };
  if (persistence) store.splice(0, store.length, ...structuredClone(saved.documents));
  let nextId = saved.nextId;
  let signedOff = saved.signedOff;

  function persist(): void {
    if (!persistence) return;
    const state = { documents: store, nextId, signedOff };
    try {
      persistence.save(state);
    } catch (err) {
      store.splice(0, store.length, ...structuredClone(saved.documents));
      nextId = saved.nextId;
      signedOff = saved.signedOff;
      throw err;
    }
    saved = structuredClone(state);
  }

  app.use(
    "*",
    cors({
      origin: ["http://127.0.0.1:5173", "http://localhost:5173"],
      allowMethods: ["GET", "POST", "OPTIONS"],
    }),
  );

  app.get("/health", (c) =>
    c.json({ ok: true, service: "vault", taxYearTarget: 2026 } satisfies HealthResponse),
  );

  app.get("/api/documents", (c) =>
    c.json({ documents: store.map(meta) }),
  );

  app.post("/api/documents", async (c) => {
    const file = (await c.req.parseBody())["file"];
    if (!(file instanceof File)) throw new Error("file is required");
    if (!file.name.toLowerCase().endsWith(".pdf")) throw new Error("only PDF uploads are accepted");
    const rawText = await file.text();
    const redacted = await redactor.redact(rawText);
    const tokenFields = redacted.entries.map((e, i) => ({
      id: `field_${String(i + 1)}`,
      path: e.piiType,
      value: e.token,
      status: "pending" as const,
      confidence: 99,
      source: `${e.piiType}: ${e.token}`,
    }));
    const doc: VaultDocument = {
      id: `doc_${String(nextId++)}`,
      name: file.name,
      sizeBytes: file.size,
      rawText,
      fields: [...tokenFields, ...seedMoneyFields(rawText, tokenFields.length)],
    };
    store.push(doc);
    persist();
    return c.json(meta(doc), 201);
  });

  app.get("/api/documents/:id/preview", async (c) => {
    const doc = requireDoc(store, c.req.param("id"));
    const result = await redactor.redact(doc.rawText);
    return c.json({
      id: doc.id,
      name: doc.name,
      vaultOriginalText: doc.rawText,
      frontierRedactedText: result.redactedText,
      /** @deprecated alias of frontierRedactedText for older clients */
      redactedText: result.redactedText,
      entryCount: result.entries.length,
    });
  });

  app.get("/api/documents/:id/fields", (c) => {
    const doc = requireDoc(store, c.req.param("id"));
    return c.json({ documentId: doc.id, fields: doc.fields });
  });

  app.post("/api/documents/:id/fields/:fieldId/approve", (c) => {
    const doc = requireDoc(store, c.req.param("id"));
    const field = doc.fields.find((f) => f.id === c.req.param("fieldId"));
    if (!field) throw new Error("field not found");
    field.status = "approved";
    persist();
    return c.json(field);
  });

  app.post("/api/documents/:id/fields/:fieldId/edit", async (c) => {
    const body = (await c.req.json()) as { value?: unknown };
    if (typeof body.value !== "string" || body.value.length === 0) {
      throw new Error("value must be a non-empty string");
    }
    const doc = requireDoc(store, c.req.param("id"));
    const field = doc.fields.find((f) => f.id === c.req.param("fieldId"));
    if (!field) throw new Error("field not found");
    field.value = body.value;
    field.status = "edited";
    persist();
    return c.json(field);
  });

  app.get("/api/return", (c) => c.json(computeApprovedReturn(store)));

  app.get("/api/signoff", (c) => c.json({ signedOff }));

  app.get("/api/review-flags", (c) =>
    c.json({ groups: reviewFlags, approved: false as const }),
  );

  app.post("/api/signoff", async (c) => {
    assertAllFieldsReviewed(store);
    const body = (await c.req.json().catch(() => ({}))) as { acknowledgedKeys?: string[] };
    const acked = new Set(body.acknowledgedKeys ?? []);
    const unacked = reviewFlags.filter((f) => !acked.has(flagAckKey(f)));
    if (unacked.length > 0) {
      return c.json({
        signedOff: false, error: "review flags require acknowledgement",
        reviewFlags, unackedKeys: unacked.map(flagAckKey),
      }, 409);
    }
    let preview;
    try {
      preview = await buildPacket({ signedOff: true, values: packetValues });
    } catch (err) {
      return c.json(
        {
          signedOff: false,
          error: err instanceof Error ? err.message : String(err),
          blankFieldReports: [],
        },
        409,
      );
    }
    computeApprovedReturn(store);
    signedOff = true;
    persist();
    return c.json({
      signedOff: true,
      blankFieldReports: preview.blankFieldReports,
      reviewFlags,
    });
  });

  app.post("/api/packet", async (c) => {
    if (!signedOff) {
      return c.json({ error: "sign-off required before packet generation" }, 403);
    }
    const packet = await buildPacket({
      signedOff: true,
      values: packetValues,
    });
    return c.json({
      ok: true,
      checklist: packet.checklist,
      forms: packet.forms.map((f) => ({
        formId: f.formId,
        byteLength: f.pdfBytes.byteLength,
      })),
      blankFieldReports: packet.blankFieldReports,
    });
  });

  return app;
}
