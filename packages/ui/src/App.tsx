import { useState } from "react";

type Screen = "upload" | "documents" | "fields" | "summary" | "signoff";
const SCREENS: readonly Screen[] = ["upload", "documents", "fields", "summary", "signoff"];

export function App() {
  const [screen, setScreen] = useState<Screen>("upload");
  const [docsNote, setDocsNote] = useState("Documents not loaded.");
  const [busy, setBusy] = useState(false);

  async function loadDocuments() {
    setBusy(true);
    try {
      const res = await fetch("/api/documents");
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      const body = (await res.json()) as { documents: unknown[] };
      setDocsNote(`documents=${String(body.documents.length)}`);
    } catch (err) {
      setDocsNote(`Documents failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>Emerald</h1>
      <p>Vault review shell. Default deny until you approve each field.</p>
      <nav aria-label="Review steps">
        {SCREENS.map((id) => (
          <button key={id} type="button" onClick={() => setScreen(id)}>
            {id}
          </button>
        ))}
      </nav>
      <section className="panel">
        {screen === "documents" ? (
          <>
            <button type="button" onClick={() => void loadDocuments()} disabled={busy}>
              {busy ? "Loading…" : "Refresh documents"}
            </button>
            <div className="status" data-testid="documents-status">{docsNote}</div>
          </>
        ) : (
          <p data-testid="empty-screen">{screen} screen: empty shell.</p>
        )}
      </section>
    </main>
  );
}
