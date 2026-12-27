# Security

Emerald is a single-operator tax-prep pipeline. The Vault API has no built-in authentication.

- **Laptop:** keep the default loopback binding (`VAULT_HOST=127.0.0.1`).
- **Private Kubernetes deployment:** the container listens on `VAULT_HOST=0.0.0.0` so traffic can reach it through a Kubernetes ClusterIP service. Expose it only at a private hostname (for example, `https://emerald.example.com`) over a private network, behind a private reverse proxy with TLS and basicAuth. Apply basicAuth to the UI and the API.
- Keep the service off the public internet. Do not configure public ingress, host ports, or router port forwarding to the Vault. Restrict access to the ClusterIP service to trusted cluster components, because any client that reaches the Vault directly bypasses reverse proxy authentication.

The Vault, including its uploaded documents and redaction maps, remains inside the laptop or the private Kubernetes deployment. Hosted models receive only redacted text and opaque tokens.

## Reporting a vulnerability

Please use GitHub private vulnerability reporting on this repository (Security tab), or open a private advisory. Do not file public issues with exploit details for unpatched problems.

## Stored data

`EMERALD_DATA_DIR` contains original tax document text and review state in SQLite files. Keep this directory on private, encrypted storage, restrict access to the Vault user, and protect backups with the same controls.

## Secrets

Never commit `.env`, hosted model API keys, real tax documents, or redaction maps with plaintext. See `.env.example` and `AGENTS.md`.
