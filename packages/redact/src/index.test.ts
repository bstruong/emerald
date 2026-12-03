import { describe, expect, it } from "vitest";
import {
  assertNoPiiEgress,
  PipelineRedactor,
  StubRedactor,
} from "./index.js";

describe("PipelineRedactor regex second pass", () => {
  it("tokenizes SSN and EIN left by the stub base", async () => {
    const redactor = new PipelineRedactor(new StubRedactor());
    const raw =
      "Employee Alex Synthetic SSN 000-00-0001 EIN 00-0000001";
    const result = await redactor.redact(raw);
    expect(result.redactedText).toContain("[SSN_1]");
    expect(result.redactedText).toContain("[EIN_1]");
    expect(result.redactedText).not.toMatch(/\b000-00-0001\b/);
    expect(result.entries.some((e) => e.piiType === "ssn")).toBe(true);
  });
});

describe("assertNoPiiEgress", () => {
  it("allows tokenized payloads and rejects SSN-shaped leaks", () => {
    expect(() => assertNoPiiEgress("recipient [SSN_1] wages 100")).not.toThrow();
    expect(() => assertNoPiiEgress("leak 000-00-0001")).toThrow(/SSN-shaped/);
  });
});
