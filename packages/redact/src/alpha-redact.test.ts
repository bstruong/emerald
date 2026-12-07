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
const taskDir = join(root, "scenarios/tax-prep-pipeline/tasks/redact-w2-basic");

describe("Alpha recall: redact-w2-basic", () => {
  it("meets scenario recall_min for SSN, person, address", async () => {
    const task = JSON.parse(
      readFileSync(join(taskDir, "expected.json"), "utf8"),
    ) as { fixture: string; types: PiiType[] };
    const scenario = JSON.parse(
      readFileSync(join(root, "scenarios/tax-prep-pipeline/scenario.json"), "utf8"),
    ) as { qualification: { "redact-w2-basic": { recall_min: number } } };
    const min = scenario.qualification["redact-w2-basic"].recall_min;
    expect(min).toBeGreaterThanOrEqual(0.99);

    const fixtureDir = join(root, task.fixture);
    const rawText = readFileSync(join(fixtureDir, "document.txt"), "utf8");
    const gold = JSON.parse(readFileSync(join(fixtureDir, "gold.json"), "utf8")) as {
      redactionSpans: Array<RedactionEntry>;
    };
    const recorded = gold.redactionSpans
      .filter((s) => s.piiType === "person" || s.piiType === "address")
      .map((s, i) => ({
        ...s,
        token: s.piiType === "person" ? `[PERSON_${i + 1}]` : `[ADDR_${i + 1}]`,
      }));
    const result = await new PipelineRedactor(
      new RecordedRedactor(new Map([[rawText, recorded]])),
    ).redact(rawText);
    expect(recallForTypes(gold.redactionSpans, result.entries, task.types)).toBeGreaterThanOrEqual(min);
    assertNoPiiEgress(result.redactedText);
  });
});
