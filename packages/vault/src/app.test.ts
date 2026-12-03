import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("Vault health route", () => {
  it("returns ok JSON", async () => {
    const app = createApp();
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      service: string;
      taxYearTarget: number;
    };
    expect(body).toEqual({
      ok: true,
      service: "vault",
      taxYearTarget: 2026,
    });
  });
});
