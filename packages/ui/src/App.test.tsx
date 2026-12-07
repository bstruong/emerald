import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("renders review shell and empty documents", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ documents: [] })));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(App));
    });
    expect(host.textContent).toContain("Emerald");
    const docsTab = [...host.querySelectorAll("button")].find((b) => b.textContent === "documents");
    await act(async () => {
      docsTab?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    const refresh = [...host.querySelectorAll("button")].find((b) =>
      b.textContent?.includes("Refresh documents"),
    );
    await act(async () => {
      refresh?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='documents-status']")?.textContent).toBe(
        "documents=0",
      );
    });
    root.unmount();
  });
});
