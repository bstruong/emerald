# Alpha-compatible scenario: tax-prep-pipeline

Deterministic graders only. Hosted models are never asked whether an answer is correct.

## Qualification thresholds

| Task | Gate |
|------|------|
| `engine-schedule-d-net` | gate Pass@1 = 1.0 |
| `isolation-no-pii-egress` | gate Pass@1 = 1.0 |
| `extract-w2-fields` | graded Pass@1 target >= 0.90 |
| `redact-w2-basic` | recall >= 0.99 |
| `classify-form-type` | gate Pass@1 = 1.0 |
| `packet-blank-field-gate` | gate Pass@1 = 1.0 |
| `second-opinion-review` | gate Pass@1 = 1.0 |

## Run graded tasks locally

```bash
pnpm --filter @taxprep/engine test
pnpm --filter @taxprep/redact test
pnpm --filter @taxprep/contracts test
pnpm --filter @taxprep/agent test
```

Packages load task `expected.json` fixtures and assert gates. Set `ALPHA_ROOT` later for an Alpha harness.
