/** Tier-1 tools: Vault / local only. Never register on the hosted agent. */
export const TIER1_TOOL_NAMES = [
  "ingest_pdf",
  "redact_document",
  "get_raw_document",
  "get_redaction_map",
  "run_tax_engine",
  "fill_forms",
  "build_mailing_checklist",
] as const;

/** Tier-2 tools: cloud-safe; hosted frontier may call these. */
export const TIER2_TOOL_NAMES = [
  "list_redacted_documents",
  "get_redacted_text",
  "extract_fields",
  "search_irs_instructions",
  "get_form_schema",
  "propose_line_mapping",
  "explain_difference",
  "log_inference_metrics",
] as const;

export type Tier1ToolName = (typeof TIER1_TOOL_NAMES)[number];
export type Tier2ToolName = (typeof TIER2_TOOL_NAMES)[number];

export type HostedToolDescriptor = {
  name: Tier2ToolName;
  description: string;
};

const DESCRIPTIONS: Record<Tier2ToolName, string> = {
  list_redacted_documents: "List redacted docs for a tax year (no raw text dump).",
  get_redacted_text: "Fetch redacted document text only.",
  extract_fields: "Extract fields into a schema from redacted text.",
  search_irs_instructions: "Search pinned IRS/FTB instruction chunks (FTS5).",
  get_form_schema: "Return JSON Schema for a form id (no PII).",
  propose_line_mapping: "Map extracted fields to form lines with citations.",
  explain_difference: "Explain a field or worksheet difference (redacted).",
  log_inference_metrics: "Persist provider/token/latency/cost metrics.",
};

/** Tool list exposed to hosted Claude/GPT. Tier-1 names must never appear. */
export function hostedToolList(): HostedToolDescriptor[] {
  return TIER2_TOOL_NAMES.map((name) => ({
    name,
    description: DESCRIPTIONS[name],
  }));
}
