import type { ReturnInput } from "@taxprep/contracts";
import { computeFederalRollup } from "./federal.js";

export {
  computeFederalRollup,
  computeScheduleB,
  computeScheduleDNet,
  STANDARD_DEDUCTION_2026_CENTS,
} from "./federal.js";
export type { FederalRollup } from "./federal.js";

/** Compatibility wrapper; tax brackets land in a later Phase 3 slice. */
export function computeReturnStub(input: ReturnInput): {
  agiCents: number;
  taxableIncomeCents: number;
  taxCents: number;
} {
  const rollup = computeFederalRollup(input);
  return {
    agiCents: rollup.agiCents,
    taxableIncomeCents: rollup.taxableIncomeCents,
    taxCents: 0,
  };
}
