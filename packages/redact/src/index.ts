import { applyRegexSecondPass } from "./regex.js";
import { assertNoPiiEgress } from "./egress.js";

export type PiiType =
  | "person"
  | "ssn"
  | "ein"
  | "address"
  | "account"
  | "payer";

export type RedactionEntry = {
  token: string;
  piiType: PiiType;
  /** Plaintext stays Vault-local; never send to frontier. */
  plaintext: string;
  start: number;
  end: number;
};

export type RedactionResult = {
  redactedText: string;
  entries: RedactionEntry[];
};

/**
 * Local redaction model interface.
 * Weights / OpenAI-compatible endpoint still TBD; callers depend on this contract only.
 */
export interface Redactor {
  redact(rawText: string): Promise<RedactionResult>;
}

/** Phase 0 stub: identity pass-through with empty map. Replace when local model is chosen. */
export class StubRedactor implements Redactor {
  async redact(rawText: string): Promise<RedactionResult> {
    return {
      redactedText: rawText,
      entries: [],
    };
  }
}

/** Runs a base redactor (local model or recorded), then regex second pass. */
export class PipelineRedactor implements Redactor {
  constructor(private readonly base: Redactor) {}

  async redact(rawText: string): Promise<RedactionResult> {
    const first = await this.base.redact(rawText);
    return applyRegexSecondPass(rawText, first.entries);
  }
}

export { applyRegexSecondPass, assertNoPiiEgress };

export { RecordedRedactor } from "./recorded.js";
export { recallForTypes } from "./recall.js";
