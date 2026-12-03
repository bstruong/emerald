import { serve } from "@hono/node-server";
import { createApp } from "./app.js";

const host = process.env["VAULT_HOST"] ?? "127.0.0.1";
const port = Number(process.env["VAULT_PORT"] ?? "8787");

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid VAULT_PORT: ${String(process.env["VAULT_PORT"])}`);
}

const app = createApp();

serve({ fetch: app.fetch, hostname: host, port }, (info) => {
  console.log(`Vault listening on http://${info.address}:${String(info.port)}`);
});
