#!/usr/bin/env node
/** Deterministic Emerald invariant scanner (no network, no LLM). */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const findings = [];
const files = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT }).toString("utf8").split("\0").filter(Boolean);
const REAL_SSN = /\b(?!000-00-)\d{3}-\d{2}-\d{4}\b/;
const REAL_EIN = /\b(?!00-0)\d{2}-\d{7}\b/;
const SECRET = /BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY|AKIA[0-9A-Z]{16}\b|sk-[a-zA-Z0-9]{20,}|\bapi[_-]?key\s*[:=]\s*['"][^'"]{8,}/i;
const FLOAT = /\bz\.number\(\)(?!\.int\b)|Number\.parseFloat\s*\(|(?<![\w.])parseFloat\s*\(/;
const LLM = /from\s+['"]@taxprep\/agent['"]|from\s+['"](?:openai|anthropic|@anthropic-ai\/sdk)['"]|FrontierProvider|structuredOutput\s*\(/;
const RAW = /vaultOriginalText|get_raw_document|get_redaction_map/;
for (const rel of files) {
  if (!/\.(ts|tsx|js|mjs|json|txt|md|ya?ml|env)$/i.test(rel) || rel === ".env.example") continue;
  let text;
  try { text = fs.readFileSync(path.join(ROOT, rel), "utf8"); } catch { continue; }
  const hit = (rule, detail) => findings.push(`${rule}: ${rel}: ${detail}`);
  if (/(^|\/)\.env$/.test(rel) || SECRET.test(text)) hit("secrets", "secret-like or committed .env");
  if ((rel.startsWith("packages/engine/") || rel.startsWith("packages/contracts/")) && FLOAT.test(text))
    hit("float-money", "non-int money or parseFloat");
  if (rel.startsWith("packages/engine/") && LLM.test(text)) hit("llm-tax-math", "engine must not use LLM APIs");
  if ((rel.startsWith("packages/agent/") || rel.startsWith("packages/vault/")) && /structuredOutput\s*\(/.test(text) && RAW.test(text))
    hit("unredacted-frontier", "raw/vault payload near hosted call");
  if (rel.includes("fixture") || rel.startsWith("scenarios/") || rel.includes(".test.") || /\.(txt|json)$/.test(rel)) {
    for (const m of text.match(REAL_SSN) || []) hit("synthetic-pii", `SSN ${m}`);
    for (const m of text.match(REAL_EIN) || []) hit("synthetic-pii", `EIN ${m}`);
  }
}
if (findings.length) {
  console.error("Invariant scanner FLAGGED:");
  for (const f of findings) console.error(`- ${f}`);
  process.exit(1);
}
console.log("Invariant scanner clean.");
