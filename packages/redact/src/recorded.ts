import type { RedactionEntry, RedactionResult, Redactor } from "./index.js";

/**
 * CI stand-in for the local LLM redactor (weights TBD).
 * Returns recorded spans for exact raw-text keys; unknown text yields empty map.
 */
export class RecordedRedactor implements Redactor {
  private readonly byText: ReadonlyMap<string, readonly RedactionEntry[]>;

  constructor(recordings: ReadonlyMap<string, readonly RedactionEntry[]>) {
    this.byText = recordings;
  }

  async redact(rawText: string): Promise<RedactionResult> {
    const entries = this.byText.get(rawText);
    return {
      redactedText: rawText,
      entries: entries ? [...entries] : [],
    };
  }
}
