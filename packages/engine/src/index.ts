import type { ReturnComputation, ReturnInput } from "@taxprep/contracts";
import { computeCaRollup, computeCaTax } from "./ca.js";
import { computeFederalRollup } from "./federal.js";
import { computeOrdinaryTax } from "./tax.js";
import { computeQdcgtTax, preferentialIncomeCents } from "./qdcgt.js";

export {
  computeFederalRollup,
  computeScheduleB,
  computeScheduleDNet,
  STANDARD_DEDUCTION_2026_CENTS,
} from "./federal.js";
export type { FederalRollup } from "./federal.js";
export { computeOrdinaryTax, ORDINARY_BRACKETS_2026 } from "./tax.js";
export {
  computeQdcgtTax,
  preferentialIncomeCents,
  PREFERENTIAL_BRACKETS_2026,
} from "./qdcgt.js";
export { computeCaRollup, computeCaTax } from "./ca.js";

/** Federal + CA 540 return. */
export function computeFederalReturn(input: ReturnInput): ReturnComputation {
  const rollup = computeFederalRollup(input);
  const pref = preferentialIncomeCents(input);
  const taxed =
    pref > 0
      ? computeQdcgtTax({
          taxableIncomeCents: rollup.taxableIncomeCents,
          preferentialCents: pref,
          filingStatus: input.filingStatus,
        })
      : computeOrdinaryTax({
          taxableIncomeCents: rollup.taxableIncomeCents,
          filingStatus: input.filingStatus,
        });
  const ca = computeCaRollup(input);
  const caTax = computeCaTax({
    caTaxableIncomeCents: ca.caTaxableIncomeCents,
    filingStatus: input.filingStatus,
  });
  return {
    agiCents: rollup.agiCents,
    taxableIncomeCents: rollup.taxableIncomeCents,
    federalTaxCents: taxed.taxCents,
    caTaxCents: caTax.taxCents,
    worksheets: [...rollup.worksheets, ...taxed.worksheets, ...ca.worksheets, ...caTax.worksheets],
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
