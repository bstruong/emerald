import type { PiiType, RedactionEntry, RedactionResult } from "./index.js";

const PATTERNS: ReadonlyArray<{
  piiType: PiiType;
  source: string;
  flags: string;
  prefix: string;
}> = [
  { piiType: "ssn", source: String.raw`\b\d{3}-\d{2}-\d{4}\b`, flags: "g", prefix: "SSN" },
  { piiType: "ein", source: String.raw`\b\d{2}-\d{7}\b`, flags: "g", prefix: "EIN" },
  { piiType: "account", source: String.raw`\b\d{8,17}\b`, flags: "g", prefix: "ACCOUNT" },
];

function overlaps(
  a: { start: number; end: number },
  b: { start: number; end: number },
): boolean {
  return a.start < b.end && b.start < a.end;
}

function nextIndex(entries: RedactionEntry[], prefix: string): number {
  let max = 0;
  for (const e of entries) {
    const m = e.token.match(new RegExp(`^\\[${prefix}_(\\d+)\\]$`));
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max + 1;
}

/** Deterministic regex second pass over raw text; prior spans win on overlap. */
export function applyRegexSecondPass(
  rawText: string,
  prior: RedactionEntry[],
): RedactionResult {
  const entries = [...prior];
  for (const pattern of PATTERNS) {
    const re = new RegExp(pattern.source, pattern.flags);
    for (const match of rawText.matchAll(re)) {
      const start = match.index ?? -1;
      if (start < 0 || match[0] === undefined) continue;
      const end = start + match[0].length;
      if (entries.some((e) => overlaps(e, { start, end }))) continue;
      const n = nextIndex(entries, pattern.prefix);
      entries.push({
        token: `[${pattern.prefix}_${n}]`,
        piiType: pattern.piiType,
        plaintext: match[0],
        start,
        end,
      });
    }
  }
  entries.sort((a, b) => a.start - b.start || b.end - a.end);
  let redactedText = "";
  let cursor = 0;
  for (const e of entries) {
    if (e.start < cursor) continue;
    redactedText += rawText.slice(cursor, e.start) + e.token;
    cursor = e.end;
  }
  redactedText += rawText.slice(cursor);
  return { redactedText, entries };
}
