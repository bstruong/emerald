import { Hono } from "hono";
import { cors } from "hono/cors";

export type HealthResponse = {
  ok: true;
  service: "vault";
  taxYearTarget: 2026;
};

export type VaultDocument = {
  id: string;
  name: string;
  sizeBytes: number;
};

export function createApp(store: VaultDocument[] = []): Hono {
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

  app.get("/api/documents", (c) => c.json({ documents: store }));

  app.post("/api/documents", async (c) => {
    const file = (await c.req.parseBody())["file"];
    if (!(file instanceof File)) throw new Error("file is required");
    if (!file.name.toLowerCase().endsWith(".pdf")) throw new Error("only PDF uploads are accepted");
    const doc: VaultDocument = {
      id: `doc_${String(nextId++)}`,
      name: file.name,
      sizeBytes: file.size,
    };
    store.push(doc);
    return c.json(doc, 201);
  });

  return app;
}
