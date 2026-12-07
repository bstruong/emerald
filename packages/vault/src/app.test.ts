import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";

describe("Vault documents", () => {
  it("accepts PDF upload and lists it", async () => {
    const store: { id: string; name: string; sizeBytes: number }[] = [];
    const app = createApp(store);
    const form = new FormData();
    form.set("file", new File([new Uint8Array([1, 2, 3])], "w2.pdf", { type: "application/pdf" }));
    const post = await app.request("/api/documents", { method: "POST", body: form });
    expect(post.status).toBe(201);
    expect(await post.json()).toEqual({ id: "doc_1", name: "w2.pdf", sizeBytes: 3 });
    expect(await (await app.request("/api/documents")).json()).toEqual({
      documents: [{ id: "doc_1", name: "w2.pdf", sizeBytes: 3 }],
    });
  });
});
