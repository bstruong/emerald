# Emerald agent invariants

Personal TY2026 federal + California mail-packet tax-prep pipeline. Not a multi-user product. Not tax advice.

## Hard rules

1. **Integer cents only.** All money fields are `number` integers representing cents. Ban float money in engine and contracts. Zod: `z.number().int()`.
2. **Fail loud.** Invalid payloads, missing required inputs, and inconsistent filing status throw. No silent coercion of cents, dates, or enums.
3. **Vault vs frontier.** Raw PDFs, redaction maps, re-id, and Tier-1 tools stay inside the local Vault (Hono API + local LLM). Hosted Claude/GPT only see redacted text and opaque tokens via Tier-2 tools.
4. **Provider interface.** Claude and GPT are interchangeable behind one hosted provider interface. Domain code does not branch on vendor APIs.
5. **LLMs never do tax math.** Extract, classify, explain only. Deterministic TypeScript owns worksheets and packet numbers.
6. **Synthetic-only fixtures in git.** Real tax docs, real SSNs, and redaction maps with plaintext never enter the repo. Use obviously fake names (`SYNTHETIC Payroll`, masks like `***-**-0000`).
7. **Human sign-off.** Packet generation requires field-by-field approval. Default deny.
8. **Minimal dependencies.** Prefer stdlib and the locked allowlist (Hono, Zod, pdf-lib, SQLite/FTS5, Vitest, Vite/React). Do not add packages for convenience without an explicit revisit.
9. **No em or en dashes in project docs.** Use commas, colons, or hyphens instead.

## Locked stack

- TypeScript / Node, pnpm workspaces
- Vite React SPA (`@taxprep/ui`) + separate Hono Vault API (`@taxprep/vault`); not Next.js
- Zod in app; JSON Schema for Alpha graders later
- pdf-lib for form fill; SQLite + FTS5 for IRS retrieval (stubs ok in Phase 0)
- Vitest for tests
- Local redaction model: TBD (OpenAI-compatible local endpoint; stub the interface)

## Package map

| Package | Role |
|---------|------|
| `@taxprep/contracts` | Shared Zod types; JSON Schema export later |
| `@taxprep/engine` | Deterministic tax math (no LLM imports) |
| `@taxprep/redact` | Local redact / tokenize interface (weights TBD) |
| `@taxprep/agent` | Hosted provider interface + Claude/GPT adapters |
| `@taxprep/forms-pdf` | pdf-lib AcroForm fill |
| `@taxprep/vault` | Hono Vault HTTP API |
| `@taxprep/ui` | Vite React review SPA |

## Real documents

Configure a local path outside the repo (env). Never copy real docs into the workspace by default. `results/` is disposable and gitignored.

## Code review (free CI)
PRs: `review.yml` (150 LOC, invariant scan, sticky verdict). No paid LLM review APIs; Cursor checks 1-5 on top. Ollama optional Vault-side only.
