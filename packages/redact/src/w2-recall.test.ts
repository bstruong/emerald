import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  assertNoPiiEgress,
  PipelineRedactor,
  recallForTypes,
  RecordedRedactor,
  type PiiType,
  type RedactionEntry,
} from "./index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const fixtureDir = join(root, "fixtures/synthetic/w2-basic");

describe("W-2 recorded + regex recall", () => {
  it("meets recall >= 0.99 for SSN, person, and address without GPU", async () => {
    const rawText = readFileSync(join(fixtureDir, "document.txt"), "utf8");
    const gold = JSON.parse(
      readFileSync(join(fixtureDir, "gold.json"), "utf8"),
    ) as {
      redactionSpans: Array<{
        piiType: PiiType;
        plaintext: string;
        start: number;
        end: number;
      }>;
    };

    // Recorded local-model path: person + address only; regex catches SSN.
    const recordedEntries: RedactionEntry[] = gold.redactionSpans
      .filter((s) => s.piiType === "person" || s.piiType === "address")
      .map((s, i) => ({
        token: s.piiType === "person" ? `[PERSON_${i + 1}]` : `[ADDR_${i + 1}]`,
        piiType: s.piiType,
        plaintext: s.plaintext,
        start: s.start,
        end: s.end,
      }));

    const redactor = new PipelineRedactor(
      new RecordedRedactor(new Map([[rawText, recordedEntries]])),
    );
    const result = await redactor.redact(rawText);
    const recall = recallForTypes(gold.redactionSpans, result.entries, [
      "ssn",
      "person",
      "address",
    ]);
    expect(recall).toBeGreaterThanOrEqual(0.99);
    assertNoPiiEgress(result.redactedText);
  });
});
