import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("App redacted preview", () => {
  it("uploads then shows redacted preview text", async () => {
    const docs: { id: string; name: string; sizeBytes: number }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/preview")) {
          return Response.json({
            id: "doc_1",
            name: "w2.pdf",
            vaultOriginalText: "Employee Alex Synthetic SSN 000-00-0001",
            frontierRedactedText: "Employee [PERSON_1] SSN [SSN_1]",
            entryCount: 2,
          });
        }
        if (url.includes("/api/documents") && init?.method === "POST") {
          docs.push({ id: "doc_1", name: "w2.pdf", sizeBytes: 3 });
          return Response.json(docs[0], { status: 201 });
        }
        return Response.json({ documents: docs });
      }),
    );
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(App));
    });
    const input = host.querySelector("[data-testid='upload-input']") as HTMLInputElement;
    await act(async () => {
      Object.defineProperty(input, "files", {
        value: [new File([new Uint8Array([1, 2, 3])], "w2.pdf", { type: "application/pdf" })],
      });
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='documents-list']")?.textContent).toContain("w2.pdf");
    });
    const open = [...host.querySelectorAll("button")].find((b) => b.textContent?.includes("doc_1"));
    await act(async () => {
      open?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='vault-original']")?.textContent).toContain("000-00-0001");
      expect(host.querySelector("[data-testid='redacted-preview']")?.textContent).toContain("[SSN_1]");
      expect(host.querySelector("[data-testid='redacted-preview']")?.textContent).not.toContain("000-00-0001");
    });
    root.unmount();
  });
});

describe("App field confidence", () => {
  it("renders confidence badge and source highlight", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/fields")) {
          return Response.json({
            documentId: "doc_1",
            fields: [
              {
                id: "field_1",
                path: "wagesCents",
                value: "8500000",
                status: "pending",
                confidence: 97,
                source: "Wages tips other compensation: 85000.00",
              },
            ],
          });
        }
        if (url.includes("/api/documents") && init?.method === "POST") {
          return Response.json({ id: "doc_1", name: "w2.pdf", sizeBytes: 3 }, { status: 201 });
        }
        return Response.json({ documents: [{ id: "doc_1", name: "w2.pdf", sizeBytes: 3 }] });
      }),
    );
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(App));
    });
    const input = host.querySelector("[data-testid='upload-input']") as HTMLInputElement;
    await act(async () => {
      Object.defineProperty(input, "files", {
        value: [new File([new Uint8Array([1, 2, 3])], "w2.pdf", { type: "application/pdf" })],
      });
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='documents-list']")).toBeTruthy();
    });
    const fieldsNav = [...host.querySelectorAll("button")].find((b) => b.textContent === "Fields");
    await act(async () => {
      fieldsNav?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='confidence-field_1']")?.textContent).toBe("0.97");
      expect(host.querySelector("[data-testid='source-field_1']")?.textContent).toMatch(/Wages/);
      expect(host.querySelector("[data-testid='source-field_1']")?.className).toContain("hi");
    });
    root.unmount();
  });
});

describe("App return summary", () => {
  it("renders federal and CA cents with deterministic how labels", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo) => {
        if (String(input).includes("/api/return")) {
          return Response.json({
            agiCents: 8_500_000,
            taxableIncomeCents: 7_123_450,
            federalTaxCents: 845_120,
            caTaxCents: 312_400,
            worksheets: [{ id: "agi", label: "Federal AGI", cents: 8_500_000 }],
          });
        }
        return Response.json({ documents: [] });
      }),
    );
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(App));
    });
    const summaryNav = [...host.querySelectorAll("button")].find((b) => b.textContent === "Summary");
    await act(async () => {
      summaryNav?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='summary-agiCents']")?.textContent).toBe("8500000");
      expect(host.querySelector("[data-testid='summary-caTaxCents']")?.textContent).toBe("312400");
      expect(host.querySelector("[data-testid='return-summary']")?.textContent).toMatch(/QDCGT/);
      expect(host.querySelector("[data-testid='worksheet-details']")?.textContent).toMatch(/Federal AGI/);
    });
    root.unmount();
  });
});

describe("App packet tab", () => {
  it("shows checklist table after generate on packet nav", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo, init?: RequestInit) => {
        if (String(input).includes("/api/packet") && init?.method === "POST") {
          return Response.json({
            checklist: [{ formId: "f1040", purpose: "Federal", mailTo: "IRS", copiesToKeep: 1 }],
            forms: [{ formId: "f1040", byteLength: 18432 }],
            blankFieldReports: [{
              formId: "f1040",
              unmappedFields: [],
              blanks: [{ fieldName: "paidPreparer", classification: "n/a", reason: "empty n/a field", citation: "self" }],
            }],
          });
        }
        if (String(input).includes("/api/review-flags")) {
          return Response.json({ approved: false, groups: [{
            fieldName: "wagesLine1a", kind: "empty_required", message: "empty",
            citation: "1040-instr-synth 1040 line 1a", citationBody: "wages",
            providers: ["anthropic", "xai"], disagreement: true,
          }] });
        }
        if (String(input).includes("/api/signoff") && init?.method === "POST") {
          return Response.json({
            signedOff: false,
            error: "pdf blank-field gate failed",
            blankFieldReports: [],
          }, { status: 409 });
        }
        return Response.json({ documents: [] });
      }),
    );
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(App));
    });
    const packetNav = [...host.querySelectorAll("button")].find((b) => b.textContent === "Packet");
    await act(async () => {
      packetNav?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await act(async () => {
      host.querySelector("[data-testid='packet-button']")?.dispatchEvent(
        new MouseEvent("click", { bubbles: true }),
      );
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='packet-checklist']")?.textContent).toMatch(/f1040/);
      expect(host.querySelector("[data-testid='blank-field-report']")?.textContent).toMatch(/paidPreparer/);
    });
    const signNav = [...host.querySelectorAll("button")].find((b) => b.textContent === "Sign-off");
    await act(async () => {
      signNav?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='review-flags']")?.textContent).toMatch(/wagesLine1a/);
      expect((host.querySelector("[data-testid='signoff-button']") as HTMLButtonElement).disabled).toBe(true);
    });
    await act(async () => {
      host.querySelector(
        "[data-testid='ack-wagesLine1a|empty_required|1040-instr-synth 1040 line 1a']",
      )?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    await vi.waitFor(() => {
      expect((host.querySelector("[data-testid='signoff-button']") as HTMLButtonElement).disabled).toBe(false);
    });
    await act(async () => {
      host.querySelector("[data-testid='signoff-button']")?.dispatchEvent(
        new MouseEvent("click", { bubbles: true }),
      );
    });
    await vi.waitFor(() => {
      expect(host.querySelector("[data-testid='signoff-status']")?.textContent).toMatch(/blank-field gate/);
    });
    root.unmount();
  });
});
