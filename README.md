# Emerald

Personal TY2026 federal + California mail-packet tax-prep pipeline. LLMs extract and classify; deterministic TypeScript does the math; a human approves every field before print-ready PDFs.

## Why it exists

End reliance on TurboTax for one filer's own return, and publish public evidence for Forward Deployed / Applied AI hiring: Vault privacy boundary, frontier agent loop, and Alpha-style deterministic evals on synthetic docs only.

## Privacy boundary (short)

1. **Vault (local):** ingest, redact/tokenize, review API (Hono), SPA (Vite React), tax engine, pdf-lib fill, re-id.
2. **Frontier (hosted Claude or GPT):** redacted text and opaque tokens only, via one provider interface.
3. **Human:** sole authority to approve fields and unlock the mailing packet.

Real tax documents never enter git. Fixtures under `fixtures/synthetic/` only.

## Stack

TypeScript, pnpm workspaces, Vite React SPA, Hono Vault API, Vitest, Zod (app) + JSON Schema (Alpha graders later), pdf-lib, SQLite FTS5 (retrieval stub), Claude and GPT behind one provider interface. Local redaction model still TBD.

## Packages

| Package | Path |
|---------|------|
| `@taxprep/contracts` | `packages/contracts` |
| `@taxprep/engine` | `packages/engine` |
| `@taxprep/redact` | `packages/redact` |
| `@taxprep/agent` | `packages/agent` |
| `@taxprep/forms-pdf` | `packages/forms-pdf` |
| `@taxprep/vault` | `packages/vault` |
| `@taxprep/ui` | `packages/ui` |

## Develop

```bash
pnpm install
pnpm test
pnpm lint
pnpm dev:vault   # http://127.0.0.1:8787/health
pnpm dev:ui      # Vite SPA; proxies /health to Vault in dev
```

## Status

Phase 0 scaffold: monorepo, invariants, CI stubs, Vault health route, minimal UI shell. Tax engine, redaction LLM, and PDF fill are stubs that compile and test. See design notes in the Emerald project store for full architecture.

## Disclaimer

Not tax advice. Not a commercial product. Mail-file personal use only.
