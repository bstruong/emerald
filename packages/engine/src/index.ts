import type { Cents, ReturnInput } from "@taxprep/contracts";

export type ReturnComputationStub = {
  agiCents: Cents;
  taxableIncomeCents: Cents;
  taxCents: Cents;
};

/**
 * Deterministic tax engine stub.
 * Phase 3 implements federal + CA worksheets. No LLM imports allowed here.
 */
export function computeReturnStub(input: ReturnInput): ReturnComputationStub {
  if (input.taxYear !== 2026) {
    throw new Error(`Unsupported tax year: ${String(input.taxYear)}`);
  }
  return {
    agiCents: 0,
    taxableIncomeCents: 0,
    taxCents: 0,
  };
}
