import { useState } from "react";

type Screen = "upload" | "documents" | "fields" | "summary" | "signoff";
type VaultDocument = { id: string; name: string; sizeBytes: number };
const SCREENS: readonly Screen[] = ["upload", "documents", "fields", "summary", "signoff"];

export function App() {
  const [screen, setScreen] = useState<Screen>("upload");
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [preview, setPreview] = useState("");
  const [note, setNote] = useState("Ready.");
  const [busy, setBusy] = useState(false);

  async function loadDocuments() {
    const res = await fetch("/api/documents");
    if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
    const body = (await res.json()) as { documents: VaultDocument[] };
    setDocuments(body.documents);
    return body.documents;
  }

  async function onUpload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch("/api/documents", { method: "POST", body: form });
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      const docs = await loadDocuments();
      setNote(`uploaded=${file.name}; documents=${String(docs.length)}`);
      setScreen("documents");
    } catch (err) {
      setNote(`Upload failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

  async function openPreview(id: string) {
    setBusy(true);
    try {
      const res = await fetch(`/api/documents/${id}/preview`);
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      const body = (await res.json()) as { redactedText: string; entryCount: number };
      setPreview(body.redactedText);
      setNote(`preview=${id}; entries=${String(body.entryCount)}`);
    } catch (err) {
      setNote(`Preview failed: ${err instanceof Error ? err.message : String(err)}`);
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
        {screen === "upload" ? (
          <>
            <input
              data-testid="upload-input"
              type="file"
              accept="application/pdf,.pdf"
              disabled={busy}
              onChange={(e) => void onUpload(e.target.files?.[0])}
            />
            <div className="status" data-testid="upload-status">{note}</div>
          </>
        ) : screen === "documents" ? (
          <>
            <ul data-testid="documents-list">
              {documents.map((d) => (
                <li key={d.id}>
                  <button type="button" disabled={busy} onClick={() => void openPreview(d.id)}>
                    {d.id}: {d.name}
                  </button>
                </li>
              ))}
            </ul>
            <pre data-testid="redacted-preview">{preview}</pre>
            <div className="status" data-testid="documents-status">{note}</div>
          </>
        ) : (
          <p data-testid="empty-screen">{screen} screen: empty shell.</p>
        )}
      </section>
    </main>
  );
}
