import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  PipelineRedactor,
  StubRedactor,
  type Redactor,
} from "@taxprep/redact";

export type HealthResponse = {
  ok: true;
  service: "vault";
  taxYearTarget: 2026;
};

export type VaultDocument = {
  id: string;
  name: string;
  sizeBytes: number;
  /** Vault-local only; never returned on list/preview JSON. */
  rawText: string;
};

export type DocumentMeta = {
  id: string;
  name: string;
  sizeBytes: number;
};

function meta(doc: VaultDocument): DocumentMeta {
  return { id: doc.id, name: doc.name, sizeBytes: doc.sizeBytes };
}

export function createApp(
  store: VaultDocument[] = [],
  redactor: Redactor = new PipelineRedactor(new StubRedactor()),
): Hono {
  const app = new Hono();
  let nextId = 1;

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
    const doc: VaultDocument = {
      id: `doc_${String(nextId++)}`,
      name: file.name,
      sizeBytes: file.size,
      rawText: await file.text(),
    };
    store.push(doc);
    return c.json(meta(doc), 201);
  });

  app.get("/api/documents/:id/preview", async (c) => {
    const doc = store.find((d) => d.id === c.req.param("id"));
    if (!doc) throw new Error("document not found");
    const result = await redactor.redact(doc.rawText);
    return c.json({
      id: doc.id,
      name: doc.name,
      redactedText: result.redactedText,
      entryCount: result.entries.length,
    });
  });

  return app;
}
