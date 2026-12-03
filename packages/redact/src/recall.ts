type Span = { start: number; end: number; piiType: string };

function overlaps(a: Span, b: Span): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Micro recall over gold spans whose piiType is in `types`. */
export function recallForTypes(
  gold: readonly Span[],
  predicted: readonly Span[],
  types: readonly string[],
): number {
  const targets = gold.filter((s) => types.includes(s.piiType));
  if (targets.length === 0) return 1;
  let hits = 0;
  for (const span of targets) {
    if (
      predicted.some(
        (p) => p.piiType === span.piiType && overlaps(p, span),
      )
    ) {
      hits += 1;
    }
  }
  return hits / targets.length;
}
