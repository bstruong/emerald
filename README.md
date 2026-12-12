# Emerald

Personal TY2026 federal + California mail-packet tax-prep pipeline. LLMs extract and classify; deterministic TypeScript does the math; a human approves every field before print-ready PDFs.

## Why it exists

End reliance on TurboTax for one filer's own return with a local-first, privacy-preserving tax-prep review path: a Vault privacy boundary, a frontier agent loop over redacted tokens only, and Alpha-style deterministic evals on synthetic docs only.

## Privacy boundary

```mermaid
flowchart LR
  subgraph vault [Vault local]
    Upload --> Redact --> Review
    Review --> Engine --> SignOff --> Packet
  end
  subgraph frontier [Hosted Claude or GPT]
    Classify --> Extract
  end
  Redact -->|tokens only| Classify
  Extract -->|proposed fields| Review
```

1. **Vault (local):** ingest, redact/tokenize, Hono review API, Vite SPA, tax engine, pdf-lib fill, re-id. Binds to `127.0.0.1` by default; no authn/authz (single-operator localhost only; do not expose to a network).
2. **Frontier:** redacted text and opaque tokens only, via one provider interface (Claude and GPT interchangeable). Hosted provider API keys stay in local env (never committed).
3. **Human:** sole authority to approve fields and unlock the mailing packet.

Real tax documents never enter git. Fixtures under `fixtures/synthetic/` only (names like `SYNTHETIC Payroll`, masks `***-**-0000`).

## Demo (synthetic only)

Clean checkout:

```bash
pnpm install
./scripts/demo-synthetic.sh
```

The script runs Alpha-compatible Vitest graders (redact recall, isolation, extract JsonSchema, classify, engine oracle, packet gate). Then open the review UI:

```bash
pnpm dev:vault   # http://127.0.0.1:8787/health
pnpm dev:ui      # approve fields -> compute -> sign-off -> packet
```

You will see: upload synthetic PDF text, redacted preview, per-field approve/edit, return summary in integer cents, sign-off gate, mailing checklist. Packet generation returns 403 until sign-off.

## Architecture

- **Vault vs frontier:** PII and redaction maps stay local; hosted models never see raw SSNs or addresses.
- **Tool tiers:** Tier-1 Vault-only; hosted agent registers Tier-2 tools only.
- **Deterministic engine:** AGI, taxable income, QDCGT, Schedule B/D, CA 540; LLMs never do tax math.
- **TypeScript on Rails:** fat domain, skinny agent, golden tests, fail loud on bad cents/enums.

## Stack

TypeScript, pnpm workspaces, Vite React SPA, Hono Vault API, Vitest, Zod (app) + JSON Schema (Alpha), pdf-lib, SQLite FTS5 (retrieval stub), local OpenAI-compatible redact (weights TBD), Claude/GPT/Gemini/Grok behind one provider interface (fake adapters in CI).

| Package | Role |
|---------|------|
| `@taxprep/contracts` | Zod types + Alpha JSON Schema |
| `@taxprep/engine` | Federal + CA math (integer cents) |
| `@taxprep/redact` | Local redact / egress scanner |
| `@taxprep/agent` | Hosted providers + extract + second-opinion review |
| `@taxprep/forms-pdf` | pdf-lib fill + completeness gate + mailing checklist |
| `@taxprep/vault` | Hono Vault HTTP API |
| `@taxprep/ui` | Vite React review SPA |

## Evals

Scenario: `scenarios/tax-prep-pipeline/` (set `ALPHA_ROOT` later for an Alpha harness).

| Task | Gate |
|------|------|
| `isolation-no-pii-egress` | Pass@1 = 1.0 |
| `redact-w2-basic` | recall >= 0.99 |
| `extract-w2-fields` | graded Pass@1 >= 0.90 |
| `classify-form-type` | Pass@1 = 1.0 |
| `engine-schedule-d-net` | Pass@1 = 1.0 |
| `packet-blank-field-gate` | Pass@1 = 1.0 |
| `second-opinion-review` | Pass@1 = 1.0 |

Completeness gate: required-field manifests + PDF blank-field read-back block the packet. Second-opinion review is advisory only (Zod flags need FTS5 citations; agreement never auto-approves; the human operator acks flags on sign-off).

```bash
pnpm --filter @taxprep/engine test
pnpm --filter @taxprep/redact test
pnpm --filter @taxprep/contracts test
pnpm --filter @taxprep/agent test
pnpm --filter @taxprep/forms-pdf test
```

Sanitized evidence: `writeRunArtifacts(resultsDir, store.list())` writes gitignored `results/metrics.jsonl` + `run-summary.json` (tokens/latency/cost only). Sample table from `fixtures/synthetic/run-summary.sample.json`: stub demo 2 calls, 13/5 tokens, 4 ms, 0 µUSD. No real PII or doc hashes.

## What v1 supports / does not

**Supports:** W-2, 1099-INT/DIV/B; Form 1040 + Schedules B/D; CA Form 540; standard deduction; mail packet after human sign-off.

**Does not:** e-file, itemized deductions, Schedule C/E, multi-state, credits beyond this profile, other people's returns. Design: `docs/` / plan store (personal scope).

## Progression

Sapphire (finance Vault + tiered tools), then **Emerald** (tax Vault + frontier agent + engine), then Alpha (deterministic graders over both).

## Status

Phases 0-5 landed: contracts, redact, extract, engines, review UI, packet scaffold, Alpha scenarios, public demo, cost/latency run summary. Review UI wireframes: `docs/wireframes/`. Phase 6 (TY2026 remap) waits on IRS/FTB form publish.

## Disclaimer

Not tax advice. Not a commercial product. Mail-file personal use only.

## License / IRS form blanks

Code is MIT (see `LICENSE`). Official IRS/FTB AcroForm PDFs are **not** redistributed here: download year-pinned blanks from IRS/FTB, point a local path via env, never commit filled returns or real docs. `results/` is disposable and gitignored.
