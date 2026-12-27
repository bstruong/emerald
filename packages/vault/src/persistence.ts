import { chmodSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";

export interface VaultPersistence {
  load(): VaultState | undefined;
  save(state: VaultState): void;
  close(): void;
}

const stateSchema = z.object({
  documents: z.array(z.object({
    id: z.string(), name: z.string(), sizeBytes: z.number().int().nonnegative(), rawText: z.string(),
    fields: z.array(z.object({
      id: z.string(), path: z.string(), value: z.string(),
      status: z.enum(["pending", "approved", "edited"]),
      confidence: z.number().int(), source: z.string(),
    })),
  })),
  nextId: z.number().int().positive(),
  signedOff: z.boolean(),
});

export type VaultState = z.infer<typeof stateSchema>;

export function openVaultPersistence(dir: string): VaultPersistence {
  const filename = join(dir, "vault.sqlite");
  const db = new DatabaseSync(filename);
  chmodSync(filename, 0o600);
  db.exec(`CREATE TABLE IF NOT EXISTS vault_state (
    id INTEGER PRIMARY KEY CHECK (id = 1), state TEXT NOT NULL)`);
  return {
    load() {
      const row = db.prepare("SELECT state FROM vault_state WHERE id = 1").get();
      if (!row) return undefined;
      if (typeof row["state"] !== "string") throw new Error("Invalid persisted Vault state");
      return stateSchema.parse(JSON.parse(row["state"]));
    },
    save(state) {
      db.prepare(`INSERT INTO vault_state(id, state) VALUES (1, ?)
        ON CONFLICT(id) DO UPDATE SET state = excluded.state`).run(JSON.stringify(state));
    },
    close() {
      db.close();
    },
  };
}
