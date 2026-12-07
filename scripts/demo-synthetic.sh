#!/usr/bin/env bash
# Synthetic-only smoke for a clean checkout. No real PII; no network model calls.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "${ROOT}"

echo "== Emerald synthetic demo =="
echo "Fixtures: fixtures/synthetic/ (SYNTHETIC Payroll, masks only)"

if [[ ! -d node_modules ]]; then
  pnpm install
fi

pnpm --filter @taxprep/contracts test
pnpm --filter @taxprep/redact test
pnpm --filter @taxprep/engine test
pnpm --filter @taxprep/agent test
pnpm --filter @taxprep/forms-pdf test

echo
echo "Graders green: redact recall, isolation, extract JsonSchema, classify, engine oracle, packet gate, second-opinion review."
echo "Cost/latency: fixtures/synthetic/run-summary.sample.json; live -> results/ (gitignored)."
echo "Next: pnpm dev:vault && pnpm dev:ui  -> approve -> compute -> sign-off -> mailing checklist."
echo "Done. No real tax docs were used."
