# Security

Emerald is a single-operator, localhost tax-prep pipeline. The Vault API has no authentication and must stay bound to loopback (`VAULT_HOST=127.0.0.1`). Do not publish the Vault or review UI to the internet.

## Reporting a vulnerability

Please use GitHub private vulnerability reporting on this repository (Security tab), or open a private advisory. Do not file public issues with exploit details for unpatched problems.

## Secrets

Never commit `.env`, hosted model API keys, real tax documents, or redaction maps with plaintext. See `.env.example` and `AGENTS.md`.
