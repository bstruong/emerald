# Cursor rules usage - Emerald code review

## Free CI (no paid review APIs)
`.github/workflows/review.yml`: 150 LOC size gate (`large-change-approved` overrides), `scripts/scan-invariants.mjs`, sticky `Verdict: APPROVED|FLAGGED` (`<!-- emerald-shrek-review -->`, `GITHUB_TOKEN` only). Ollama optional Vault-side only, not CI.

## 1. Size gate
```bash
./scripts/check-diff-size.sh
```

Must exit 0 (≤ 150 LOC vs default branch, unless `large-change-approved`). Else never automated `APPROVED`.

## 2. Ask Composer / Chat for review
Checks 1-5 in `@code-review.mdc` are the manual/Cursor layer on top of CI. Attach:

1. `@git diff main..HEAD` (or `master` if that is the default branch)
2. `@code-review.mdc`
3. One sentence stating the PR intent
Example:
> Intent: add free Shrek review CI. Review with `@code-review.mdc` and `@git diff main..HEAD`.
