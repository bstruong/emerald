import { describe, expect, it } from "vitest";
import { createProvider, StubFrontierProvider } from "./index.js";

describe("StubFrontierProvider", () => {
  it("returns empty structured data without network", async () => {
    const provider = new StubFrontierProvider();
    const result = await provider.structuredOutput({
      model: "stub-model",
      messages: [{ role: "user", content: "classify [PERSON_1]" }],
      schemaName: "FormType",
      schema: { type: "object" },
    });
    expect(result.provider).toBe("stub");
    expect(result.data).toEqual({});
  });
});

describe("createProvider", () => {
  it("creates stub provider", () => {
    expect(createProvider("stub")).toBeInstanceOf(StubFrontierProvider);
  });

  it("fails loud for unimplemented adapters", () => {
    expect(() => createProvider("anthropic")).toThrow(/not implemented/);
  });
});
