import { Hono } from "hono";
import { cors } from "hono/cors";

export type HealthResponse = {
  ok: true;
  service: "vault";
  taxYearTarget: 2026;
};

export function createApp(): Hono {
  const app = new Hono();

  app.use(
    "*",
    cors({
      origin: ["http://127.0.0.1:5173", "http://localhost:5173"],
      allowMethods: ["GET", "OPTIONS"],
    }),
  );

  app.get("/health", (c) => {
    const body: HealthResponse = {
      ok: true,
      service: "vault",
      taxYearTarget: 2026,
    };
    return c.json(body);
  });

  /** Phase 4 smoke: empty list until upload lands. */
  app.get("/api/documents", (c) => c.json({ documents: [] as const }));

  return app;
}
