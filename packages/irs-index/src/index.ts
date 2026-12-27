import { DatabaseSync } from "node:sqlite";

export type IrsChunk = {
  taxYear: number;
  formId: string;
  lineId: string;
  publication: string;
  sectionTitle: string;
  body: string;
};
export type IrsSearchHit = IrsChunk & { citation: string };

/** Synthetic paraphrase corpus for offline CI (not official IRS text). */
export const SEED_CHUNKS_TY2026: readonly IrsChunk[] = [
  { taxYear: 2026, formId: "1040", lineId: "1a", publication: "1040-instr-synth", sectionTitle: "Wages", body: "Form 1040 line 1a reports total wages from Form W2 box 1." },
  { taxYear: 2026, formId: "1040", lineId: "15", publication: "1040-instr-synth", sectionTitle: "Taxable income", body: "Form 1040 line 15 is taxable income after the standard deduction." },
  { taxYear: 2026, formId: "ScheduleD", lineId: "7", publication: "sch-d-instr-synth", sectionTitle: "Short-term net", body: "Schedule D line 7 nets short-term capital gains and losses." },
  { taxYear: 2026, formId: "ScheduleD", lineId: "15", publication: "sch-d-instr-synth", sectionTitle: "Long-term net", body: "Schedule D line 15 nets long-term capital gains and losses." },
];

export type IrsIndex = {
  search(args: { query: string; formId?: string; taxYear?: number; limit?: number }): IrsSearchHit[];
  close(): void;
};

function toFtsQuery(raw: string): string {
  const terms = raw.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  if (terms.length === 0) throw new Error("search_irs_instructions: empty query");
  return terms.join(" AND ");
}

/** SQLite FTS5 index of public instruction chunks. Defaults to in-memory storage. */
export function openIrsIndex(
  chunks: readonly IrsChunk[] = SEED_CHUNKS_TY2026,
  filename = ":memory:",
): IrsIndex {
  const db = new DatabaseSync(filename);
  const exists = db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'chunks_fts'",
  ).get();
  if (!exists) {
    try {
      db.exec("BEGIN");
      db.exec(`CREATE VIRTUAL TABLE chunks_fts USING fts5(
        tax_year UNINDEXED, form_id UNINDEXED, line_id UNINDEXED,
        publication UNINDEXED, section_title, body)`);
      const insert = db.prepare(
        `INSERT INTO chunks_fts(tax_year, form_id, line_id, publication, section_title, body) VALUES (?, ?, ?, ?, ?, ?)`,
      );
      for (const c of chunks) {
        insert.run(c.taxYear, c.formId, c.lineId, c.publication, c.sectionTitle, c.body);
      }
      db.exec("COMMIT");
    } catch (err) {
      db.close();
      throw err;
    }
  }
  return {
    search({ query, formId, taxYear = 2026, limit = 5 }) {
      const match = toFtsQuery(query);
      const sql = formId
        ? `SELECT tax_year AS taxYear, form_id AS formId, line_id AS lineId, publication,
                  section_title AS sectionTitle, body FROM chunks_fts
           WHERE chunks_fts MATCH ? AND tax_year = ? AND form_id = ? LIMIT ?`
        : `SELECT tax_year AS taxYear, form_id AS formId, line_id AS lineId, publication,
                  section_title AS sectionTitle, body FROM chunks_fts
           WHERE chunks_fts MATCH ? AND tax_year = ? LIMIT ?`;
      const rows = (formId
        ? db.prepare(sql).all(match, taxYear, formId, limit)
        : db.prepare(sql).all(match, taxYear, limit)) as IrsChunk[];
      return rows.map((row) => ({
        ...row,
        citation: `${row.publication} ${row.formId} line ${row.lineId}`,
      }));
    },
    close() {
      db.close();
    },
  };
}

export function searchIrsInstructions(
  index: IrsIndex,
  args: { query: string; formId?: string; taxYear?: number; limit?: number },
): IrsSearchHit[] {
  return index.search(args);
}
