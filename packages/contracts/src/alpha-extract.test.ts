import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { alphaJsonSchemas, W2FieldsSchema, type W2Fields } from "./index.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const taskDir = join(root, "scenarios/tax-prep-pipeline/tasks/extract-w2-fields");

describe("Alpha JsonSchema: extract-w2-fields", () => {
  it("passes Alpha schema and graded Pass@1 threshold", () => {
    const { fields } = JSON.parse(
      readFileSync(join(taskDir, "expected.json"), "utf8"),
    ) as { fields: W2Fields };
    const scenario = JSON.parse(
      readFileSync(join(root, "scenarios/tax-prep-pipeline/scenario.json"), "utf8"),
    ) as { qualification: { "extract-w2-fields": { graded_pass_at_1: number } } };
    const threshold = scenario.qualification["extract-w2-fields"].graded_pass_at_1;
    expect(threshold).toBeGreaterThanOrEqual(0.9);
    expect(alphaJsonSchemas.w2Fields.properties.wagesCents.type).toBe("integer");
    const parsed = W2FieldsSchema.parse(fields);
    const keys = Object.keys(fields) as (keyof W2Fields)[];
    const hits = keys.filter((k) => parsed[k] === fields[k]).length;
    expect(hits / keys.length).toBeGreaterThanOrEqual(threshold);
  });
});
