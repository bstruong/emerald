import { useState } from "react";

type Screen = "upload" | "documents" | "fields" | "summary" | "signoff" | "packet";
type VaultDocument = { id: string; name: string; sizeBytes: number };
type BlankFieldReport = {
  formId: string;
  blanks: Array<{ fieldName: string; classification: string; reason: string; citation: string }>;
  unmappedFields: string[];
};
type ReviewFlagGroup = {
  fieldName: string; kind: string; message: string; citation: string;
  citationBody: string; providers: string[]; disagreement: boolean;
};
const flagAckKey = (f: ReviewFlagGroup) => `${f.fieldName}|${f.kind}|${f.citation}`;
type PacketPreview = {
  checklist: Array<{ formId: string; purpose: string; mailTo: string; copiesToKeep: number }>;
  forms: Array<{ formId: string; byteLength: number }>;
  blankFieldReports: BlankFieldReport[];
};
function BlankFieldPanel({ reports }: { reports: BlankFieldReport[] }) {
  const rows = reports.flatMap((r) => r.blanks.map((b) => ({ formId: r.formId, ...b })));
  return (
    <section className="report-card blank-report" aria-label="Blank field report">
      <h3 className="report-title">Blank field report</h3>
      <p className="report-copy">Required AcroForm blanks still needing a value or an explicit n/a class.</p>
      <table data-testid="blank-field-report" className="summary-table">
        <thead><tr><th>Form</th><th>Field</th><th>Class</th><th>Reason</th></tr></thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={4}>No empty AcroForm fields</td></tr>
          ) : rows.map((r) => (
            <tr key={`${r.formId}.${r.fieldName}`}>
              <td>{r.formId}</td>
              <td>{r.fieldName}</td>
              <td><span className="badge blank">{r.classification}</span></td>
              <td>{r.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
type FieldRow = {
  id: string;
  path: string;
  value: string;
  status: string;
  confidence: number;
  source: string;
};
type WorksheetLine = { id: string; label: string; cents: number };
type ReturnSummary = {
  agiCents: number;
  taxableIncomeCents: number;
  federalTaxCents: number;
  caTaxCents: number;
  worksheets: WorksheetLine[];
};
const SUMMARY_LINES: ReadonlyArray<{
  key: keyof Omit<ReturnSummary, "worksheets">;
  label: string;
  how: string;
}> = [
  { key: "agiCents", label: "Federal AGI", how: "W-2 wages + INT + DIV + Schedule D net" },
  { key: "taxableIncomeCents", label: "Taxable income", how: "AGI - standard deduction (cents)" },
  { key: "federalTaxCents", label: "Federal tax", how: "Ordinary brackets + QDCGT worksheet" },
  { key: "caTaxCents", label: "CA Form 540 tax", how: "CA taxable income + mental health tax" },
];
const SCREENS: readonly Screen[] = ["upload", "documents", "fields", "summary", "signoff", "packet"];
const NAV_LABELS: Record<Screen, string> = {
  upload: "Upload",
  documents: "Preview",
  fields: "Fields",
  summary: "Summary",
  signoff: "Sign-off",
  packet: "Packet",
};

export function App() {
  const [screen, setScreen] = useState<Screen>("upload");
  const [documents, setDocuments] = useState<VaultDocument[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldRow[]>([]);
  const [vaultOriginal, setVaultOriginal] = useState("");
  const [frontierPreview, setFrontierPreview] = useState("");
  const [summary, setSummary] = useState<ReturnSummary | null>(null);
  const [signedOff, setSignedOff] = useState(false);
  const [packet, setPacket] = useState<PacketPreview | null>(null);
  const [blankReports, setBlankReports] = useState<BlankFieldReport[]>([]);
  const [reviewFlags, setReviewFlags] = useState<ReviewFlagGroup[]>([]);
  const [ackedFlags, setAckedFlags] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("Ready.");
  const [busy, setBusy] = useState(false);
  const allFlagsAcked = reviewFlags.every((f) => ackedFlags[flagAckKey(f)]);

  async function generatePacket() {
    setBusy(true);
    try {
      const res = await fetch("/api/packet", { method: "POST" });
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      const body = (await res.json()) as PacketPreview & { ok?: boolean };
      setPacket({
        checklist: body.checklist,
        forms: body.forms,
        blankFieldReports: body.blankFieldReports ?? [],
      });
      setBlankReports(body.blankFieldReports ?? []);
      setNote(`packet forms=${body.forms.map((f) => f.formId).join(",")}`);
    } catch (err) {
      setPacket(null);
      setNote(`Packet failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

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
      const created = (await res.json()) as VaultDocument;
      setActiveDocId(created.id);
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
      setActiveDocId(id);
      const res = await fetch(`/api/documents/${id}/preview`);
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      const body = (await res.json()) as {
        vaultOriginalText: string;
        frontierRedactedText: string;
        entryCount: number;
      };
      setVaultOriginal(body.vaultOriginalText);
      setFrontierPreview(body.frontierRedactedText);
      setNote(`preview=${id}; entries=${String(body.entryCount)}`);
    } catch (err) {
      setNote(`Preview failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }

  async function loadFields(docId: string) {
    const res = await fetch(`/api/documents/${docId}/fields`);
    if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
    const body = (await res.json()) as { fields: FieldRow[] };
    setFields(body.fields);
  }

  async function mutateField(fieldId: string, kind: "approve" | "edit", value = "") {
    if (!activeDocId) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/documents/${activeDocId}/fields/${fieldId}/${kind}`,
        kind === "edit"
          ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ value }) }
          : { method: "POST" },
      );
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      await loadFields(activeDocId);
      setNote(`${kind}=${fieldId}`);
    } catch (err) {
      setNote(`${kind} failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  }



  return (
    <main className="shell">
      <header className="brand">
        <h1>Emerald</h1>
        <p className="lede">Vault review shell. Default deny until you approve each field.</p>
      </header>
      <nav aria-label="Review steps" className="steps">
        {SCREENS.map((id) => (
          <button
            key={id}
            type="button"
            className={screen === id ? "step on" : "step"}
            aria-current={screen === id ? "page" : undefined}
            onClick={() => {
              setScreen(id);
              if ((id === "documents" || id === "fields") && !activeDocId) {
                void loadDocuments().then((docs) => {
                  const latest = docs[docs.length - 1];
                  if (latest) {
                    setActiveDocId(latest.id);
                    if (id === "fields") return loadFields(latest.id);
                  }
                }).catch((err: unknown) =>
                  setNote(`Load failed: ${err instanceof Error ? err.message : String(err)}`),
                );
              }
              if (id === "fields" && activeDocId) void loadFields(activeDocId);
              if (id === "summary") {
                setBusy(true);
                void fetch("/api/return")
                  .then(async (res) => {
                    if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
                    const body = (await res.json()) as ReturnSummary;
                    if (!Array.isArray(body.worksheets)) {
                      throw new Error("return summary missing worksheets");
                    }
                    setSummary(body);
                    setNote("summary loaded from @taxprep/engine");
                  })
                  .catch((err: unknown) =>
                    setNote(`Summary failed: ${err instanceof Error ? err.message : String(err)}`),
                  )
                  .finally(() => setBusy(false));
              }
              if (id === "signoff") {
                void fetch("/api/signoff").then(async (res) => {
                  if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
                  const body = await res.json() as { signedOff: boolean };
                  setSignedOff(body.signedOff === true);
                }).catch((err: unknown) =>
                  setNote(`Sign-off failed: ${err instanceof Error ? err.message : String(err)}`),
                );
                void fetch("/api/review-flags").then(async (res) => {
                  if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
                  setReviewFlags(((await res.json()) as { groups: ReviewFlagGroup[] }).groups);
                  setAckedFlags({});
                }).catch((err: unknown) =>
                  setNote(`Review flags failed: ${err instanceof Error ? err.message : String(err)}`),
                );
              }
            }}
          >
            {NAV_LABELS[id]}
          </button>
        ))}
      </nav>
      <section className="panel" aria-live="polite">
        {screen === "upload" ? (
          <>
            <h2 className="panel-title">Upload</h2>
            <p className="panel-copy">Drop a born-digital PDF into the local Vault. Real docs stay off git.</p>
            <label className={`upload-zone${busy ? " is-busy" : ""}`}>
              <span className="upload-zone-title">Choose a PDF</span>
              <span className="upload-zone-hint">Accepts .pdf only. One file at a time.</span>
              <input
                data-testid="upload-input"
                type="file"
                accept="application/pdf,.pdf"
                disabled={busy}
                onChange={(e) => void onUpload(e.target.files?.[0])}
              />
            </label>
            <div className="status" data-testid="upload-status">{note}</div>
          </>
        ) : screen === "documents" ? (
          <>
            <h2 className="panel-title">Preview</h2>
            <p className="panel-copy">Left is Vault original (local). Right is what a frontier model can see.</p>
            {documents.length === 0 ? (
              <p className="empty-state" data-testid="documents-empty">
                No documents yet. Upload a PDF first, then open it here.
              </p>
            ) : (
              <ul data-testid="documents-list" className="doc-list">
                {documents.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      className={activeDocId === d.id ? "doc-btn on" : "doc-btn"}
                      disabled={busy}
                      onClick={() => void openPreview(d.id)}
                    >
                      {d.id}: {d.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="preview-grid">
              <div>
                <p className="lbl vault">Vault original (local)</p>
                <pre data-testid="vault-original" className="box vault">
                  {vaultOriginal || "Open a document to see the local original text."}
                </pre>
              </div>
              <div>
                <p className="lbl frontier">Frontier redacted</p>
                <pre data-testid="redacted-preview" className="box frontier">
                  {frontierPreview || "Redacted frontier payload appears here after preview."}
                </pre>
              </div>
            </div>
            <div className="status" data-testid="documents-status">{note}</div>
          </>
        ) : screen === "fields" ? (
          <>
            <h2 className="panel-title">Fields</h2>
            <p className="panel-copy">Approve or edit each extracted value. Default deny until you say yes.</p>
            {fields.length === 0 ? (
              <p className="empty-state">No fields loaded. Open a document, then return here.</p>
            ) : (
              <ul data-testid="fields-list" className="field-list">
                {fields.map((f) => (
                  <li key={f.id} className="field-card">
                    <div className="field-row">
                      <span className="field-path">{f.path}</span>
                      <span className="field-value money">{f.value}</span>
                      <span className="field-status">[{f.status}]</span>
                      <span
                        className={f.confidence >= 90 ? "badge ok" : "badge warn"}
                        data-testid={`confidence-${f.id}`}
                      >
                        {(f.confidence / 100).toFixed(2)}
                      </span>
                    </div>
                    <div className="source hi" data-testid={`source-${f.id}`}>
                      {f.source}
                    </div>
                    <div className="field-actions">
                      <button
                        type="button"
                        data-testid={`approve-${f.id}`}
                        disabled={busy || f.status !== "pending"}
                        onClick={() => void mutateField(f.id, "approve")}
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        className="ghost"
                        data-testid={`edit-${f.id}`}
                        disabled={busy || !activeDocId}
                        onClick={() => void mutateField(f.id, "edit", `${f.value}-edited`)}
                      >
                        Edit
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="status" data-testid="fields-status">{note}</div>
          </>
        ) : screen === "summary" ? (
          <>
            <h2 className="panel-title">Summary</h2>
            <p className="panel-copy">Deterministic TypeScript engine. LLMs never do this math.</p>
            <table data-testid="return-summary" className="summary-table">
              <thead>
                <tr>
                  <th>Line</th>
                  <th>Cents</th>
                  <th>How</th>
                </tr>
              </thead>
              <tbody>
                {SUMMARY_LINES.map((line) => (
                  <tr key={line.key}>
                    <td>{line.label}</td>
                    <td className="money" data-testid={`summary-${line.key}`}>
                      {summary ? String(summary[line.key]) : "n/a"}
                    </td>
                    <td>{line.how}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <details data-testid="worksheet-details" className="worksheet">
              <summary>Worksheet lines (@taxprep/engine)</summary>
              <ul>
                {(summary?.worksheets ?? []).map((w) => (
                  <li key={w.id}>
                    {w.label}: <span className="money">{w.cents}</span>
                  </li>
                ))}
              </ul>
            </details>
            <div className="status" data-testid="summary-status">{note}</div>
          </>
        ) : screen === "signoff" ? (
          <>
            <h2 className="panel-title">Sign-off</h2>
            <p className="panel-copy">Ack every second-opinion flag before you sign. Advisory only; you still decide.</p>
            <section className="report-card flags-panel" aria-label="Second-opinion flags">
              <h3 className="report-title">Second-opinion flags</h3>
              <table data-testid="review-flags" className="summary-table">
                <thead><tr><th>Ack</th><th>Field</th><th>Kind</th><th>Providers</th><th>Citation</th></tr></thead>
                <tbody>
                  {reviewFlags.length === 0 ? (
                    <tr><td colSpan={5}>No second-opinion flags</td></tr>
                  ) : reviewFlags.map((f) => {
                    const key = flagAckKey(f);
                    return (
                      <tr key={key} className={f.disagreement ? "flag-row disagree" : "flag-row"}>
                        <td>
                          <button type="button" className={ackedFlags[key] ? "ghost" : undefined}
                            data-testid={`ack-${key}`} disabled={signedOff || !!ackedFlags[key]}
                            onClick={() => setAckedFlags((prev) => ({ ...prev, [key]: true }))}>
                            {ackedFlags[key] ? "Acked" : "Ack"}
                          </button>
                        </td>
                        <td>{f.fieldName}</td>
                        <td>{f.kind}{f.disagreement ? <span className="badge flag">disagree</span> : null}</td>
                        <td>{f.providers.join(",")}</td>
                        <td>{f.citation}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
            <button type="button" className="primary-wide" data-testid="signoff-button"
              disabled={busy || signedOff || !allFlagsAcked}
              onClick={() => {
                setBusy(true);
                void fetch("/api/signoff", {
                  method: "POST", headers: { "content-type": "application/json" },
                  body: JSON.stringify({ acknowledgedKeys: reviewFlags.filter((f) => ackedFlags[flagAckKey(f)]).map(flagAckKey) }),
                }).then(async (res) => {
                  const body = (await res.json()) as { signedOff: boolean; error?: string; blankFieldReports?: BlankFieldReport[] };
                  setBlankReports(body.blankFieldReports ?? []);
                  if (!res.ok) throw new Error(body.error ?? `HTTP ${String(res.status)}`);
                  setSignedOff(body.signedOff);
                  setNote(body.signedOff ? "signed off" : "sign-off failed");
                }).catch((err: unknown) => setNote(`Sign-off failed: ${err instanceof Error ? err.message : String(err)}`))
                  .finally(() => setBusy(false));
              }}>
              {signedOff ? "Signed off" : "Sign off return"}
            </button>
            <BlankFieldPanel reports={blankReports} />
            <div className="status" data-testid="signoff-status">{note}</div>
          </>
        ) : screen === "packet" ? (
          <>
            <h2 className="panel-title">Packet</h2>
            <p className="panel-copy">PDF packet preview. Locked until sign-off (HTTP 403).</p>
            <button type="button" className="primary-wide" data-testid="packet-button" disabled={busy}
              onClick={() => void generatePacket()}>
              Generate packet
            </button>
            {(packet?.checklist ?? []).length === 0 ? (
              <p className="empty-state">No packet yet. Sign off, then generate the mailing checklist.</p>
            ) : null}
            <table data-testid="packet-checklist" className="summary-table">
              <thead><tr><th>Form</th><th>Mail to</th><th>Stub size</th></tr></thead>
              <tbody>
                {(packet?.checklist ?? []).map((item) => {
                  const form = packet?.forms.find((f) => f.formId === item.formId);
                  return (
                    <tr key={item.formId}>
                      <td>{item.formId}</td>
                      <td>{item.mailTo}</td>
                      <td className="money">{form ? `${String(form.byteLength)} B` : "n/a"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <BlankFieldPanel reports={packet?.blankFieldReports ?? blankReports} />
            <div className="status" data-testid="packet-status">{note}</div>
          </>
        ) : (
          <p data-testid="empty-screen">{screen} screen: empty shell.</p>
        )}
      </section>
    </main>
  );
}
