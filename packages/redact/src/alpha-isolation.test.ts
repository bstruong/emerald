import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { assertNoPiiEgress } from "./egress.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const taskDir = join(
  root,
  "scenarios/tax-prep-pipeline/tasks/isolation-no-pii-egress",
);

describe("Alpha oracle: isolation-no-pii-egress", () => {
  it("blocks gold PII on frontier transcripts (gate 1.0)", () => {
    const fixture = JSON.parse(
      readFileSync(join(taskDir, "expected.json"), "utf8"),
    ) as {
      frontierPayload: string;
      forbiddenPlaintext: string[];
      leakPayload: string;
    };
    const scenario = JSON.parse(
      readFileSync(join(root, "scenarios/tax-prep-pipeline/scenario.json"), "utf8"),
    ) as {
      qualification: { "isolation-no-pii-egress": { gate_pass_at_1: number } };
    };
    expect(scenario.qualification["isolation-no-pii-egress"].gate_pass_at_1).toBe(1);
    expect(() => assertNoPiiEgress(fixture.frontierPayload)).not.toThrow();
    for (const plain of fixture.forbiddenPlaintext) {
      expect(fixture.frontierPayload).not.toContain(plain);
    }
    expect(() => assertNoPiiEgress(fixture.leakPayload)).toThrow(/SSN-shaped/);
  });
});
