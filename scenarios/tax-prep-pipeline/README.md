# Alpha-compatible scenario: tax-prep-pipeline

Deterministic graders only. Hosted models are never asked whether an answer is correct.

## Qualification thresholds

| Task | Gate |
|------|------|
| `engine-schedule-d-net` | gate Pass@1 = 1.0 |
| `isolation-no-pii-egress` | gate Pass@1 = 1.0 (packaged later) |
| `extract-w2-fields` | graded Pass@1 target >= 0.90 (packaged later) |
| `redact-w2-basic` | recall >= 0.99 (existing Vitest) |

## Run the oracle task locally

```bash
pnpm --filter @taxprep/engine test
```

The engine package loads `tasks/engine-schedule-d-net/expected.json` and asserts Schedule D netting.
Set `ALPHA_ROOT` later to point an Alpha harness at this `scenarios/` tree.
