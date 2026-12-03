const SSN = /\b\d{3}-\d{2}-\d{4}\b/;
const EIN = /\b\d{2}-\d{7}\b/;

/** Fail loud if frontier-bound text still contains SSN/EIN-shaped strings. */
export function assertNoPiiEgress(payload: string): void {
  if (SSN.test(payload)) {
    throw new Error("egress blocked: SSN-shaped string in frontier payload");
  }
  if (EIN.test(payload)) {
    throw new Error("egress blocked: EIN-shaped string in frontier payload");
  }
}
