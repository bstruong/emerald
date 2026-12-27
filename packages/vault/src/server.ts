import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { serveUi } from "./ui.js";

const host = process.env["VAULT_HOST"] ?? "127.0.0.1";
const port = Number(process.env["VAULT_PORT"] ?? "8787");

if (!["127.0.0.1", "localhost", "::1", "0.0.0.0"].includes(host)) {
  throw new Error(`Invalid VAULT_HOST: ${host}`);
}

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid VAULT_PORT: ${String(process.env["VAULT_PORT"])}`);
}

const app = createApp();
const uiDir = fileURLToPath(new URL("../../ui/dist", import.meta.url));
if (existsSync(`${uiDir}/index.html`)) {
  serveUi(app, uiDir);
} else if (process.env["NODE_ENV"] === "production") {
  throw new Error(`UI build not found: ${uiDir}`);
}

serve({ fetch: app.fetch, hostname: host, port }, (info) => {
  console.log(`Vault listening on http://${info.address}:${String(info.port)}`);
});
