import type { ReturnComputation, ReturnInput } from "@taxprep/contracts";
import { computeFederalRollup } from "./federal.js";
import { computeOrdinaryTax } from "./tax.js";

export {
  computeFederalRollup,
  computeScheduleB,
  computeScheduleDNet,
  STANDARD_DEDUCTION_2026_CENTS,
} from "./federal.js";
export type { FederalRollup } from "./federal.js";
export { computeOrdinaryTax, ORDINARY_BRACKETS_2026 } from "./tax.js";

/** Full federal computation through ordinary tax (preferential rates later). */
export function computeFederalReturn(input: ReturnInput): ReturnComputation {
  const rollup = computeFederalRollup(input);
  const ordinary = computeOrdinaryTax({
    taxableIncomeCents: rollup.taxableIncomeCents,
    filingStatus: input.filingStatus,
  });
  return {
    agiCents: rollup.agiCents,
    taxableIncomeCents: rollup.taxableIncomeCents,
    federalTaxCents: ordinary.taxCents,
    caTaxCents: 0,
    worksheets: [...rollup.worksheets, ...ordinary.worksheets],
  };
}

/** @deprecated Prefer computeFederalReturn. */
export function computeReturnStub(input: ReturnInput): {
  agiCents: number;
  taxableIncomeCents: number;
  taxCents: number;
} {
  const result = computeFederalReturn(input);
  return {
    agiCents: result.agiCents,
    taxableIncomeCents: result.taxableIncomeCents,
    taxCents: result.federalTaxCents,
  };
}
