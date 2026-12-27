import { relative } from "node:path";
import { serveStatic } from "@hono/node-server/serve-static";
import type { Hono } from "hono";

export function serveUi(app: Hono, uiDir: string): void {
  const files = serveStatic({ root: relative(process.cwd(), uiDir) || "." });
  app.get("*", (c, next) => {
    const path = c.req.path;
    if (path === "/api" || path.startsWith("/api/") || path === "/health") {
      return next();
    }
    return files(c, next);
  });
}
