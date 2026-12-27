import { chmodSync, existsSync, mkdirSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { openIrsIndex } from "@taxprep/irs-index";
import { COMPLETE_PACKET_VALUES } from "@taxprep/forms-pdf";
import { PipelineRedactor, StubRedactor } from "@taxprep/redact";
import { openVaultPersistence } from "./persistence.js";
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

function resolveDataDir(): string | undefined {
  const configured = process.env["EMERALD_DATA_DIR"];
  const dir = configured ?? (process.env["NODE_ENV"] === "production" ? "/var/lib/emerald" : undefined);
  if (dir !== undefined && !isAbsolute(dir)) {
    throw new Error(`EMERALD_DATA_DIR must be an absolute path: ${dir}`);
  }
  if (dir !== undefined) {
    process.umask(0o077);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  return dir;
}

const dataDir = resolveDataDir();
let app: ReturnType<typeof createApp>;
if (dataDir !== undefined) {
  const persistence = openVaultPersistence(dataDir);
  const indexPath = join(dataDir, "irs-index.sqlite");
  const index = openIrsIndex(undefined, indexPath);
  chmodSync(indexPath, 0o600);
  app = createApp([], new PipelineRedactor(new StubRedactor()), COMPLETE_PACKET_VALUES, [], persistence);
  process.once("exit", () => {
    persistence.close();
    index.close();
  });
} else {
  app = createApp();
}
const uiDir = fileURLToPath(new URL("../../ui/dist", import.meta.url));
if (existsSync(`${uiDir}/index.html`)) {
  serveUi(app, uiDir);
} else if (process.env["NODE_ENV"] === "production") {
  throw new Error(`UI build not found: ${uiDir}`);
}

serve({ fetch: app.fetch, hostname: host, port }, (info) => {
  console.log(`Vault listening on http://${info.address}:${String(info.port)}`);
});
