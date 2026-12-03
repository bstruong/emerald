import { useState } from "react";

type HealthResponse = {
  ok: boolean;
  service: string;
  taxYearTarget: number;
};

export function App() {
  const [status, setStatus] = useState<string>("Vault not checked yet.");
  const [busy, setBusy] = useState(false);

  async function checkHealth() {
    setBusy(true);
    try {
      const res = await fetch("/health");
      if (!res.ok) {
        throw new Error(`HTTP ${String(res.status)}`);
      }
      const body = (await res.json()) as HealthResponse;
      setStatus(
        `ok=${String(body.ok)} service=${body.service} taxYear=${String(body.taxYearTarget)}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setStatus(`Vault health failed: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>Emerald</h1>
      <p>
        Personal tax-prep Vault review shell. Phase 0: call the local Hono health
        route before upload, redact, and field approval land.
      </p>
      <div className="panel">
        <button type="button" onClick={() => void checkHealth()} disabled={busy}>
          {busy ? "Checking…" : "Check Vault health"}
        </button>
        <div className="status" data-testid="health-status">
          {status}
        </div>
      </div>
    </main>
  );
}
