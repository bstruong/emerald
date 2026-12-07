import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { F1099BFields } from "@taxprep/contracts";
import { computeScheduleDNet } from "./federal.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const taskDir = join(
  root,
  "scenarios/tax-prep-pipeline/tasks/engine-schedule-d-net",
);

describe("Alpha oracle: engine-schedule-d-net", () => {
  it("matches scenario expected netCents (gate 1.0)", () => {
    const expected = JSON.parse(
      readFileSync(join(taskDir, "expected.json"), "utf8"),
    ) as { forms: F1099BFields[]; netCents: number };
    const scenario = JSON.parse(
      readFileSync(join(root, "scenarios/tax-prep-pipeline/scenario.json"), "utf8"),
    ) as {
      qualification: { "engine-schedule-d-net": { gate_pass_at_1: number } };
    };
    expect(scenario.qualification["engine-schedule-d-net"].gate_pass_at_1).toBe(1);
    expect(computeScheduleDNet(expected.forms).netCents).toBe(expected.netCents);
  });
});
