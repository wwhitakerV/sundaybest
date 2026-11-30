/** A list's items for one plan only (`planId`), or all of them when no plan is asked for. */
export function onlyPlan<T extends { planId: string }>(
  items: readonly T[],
  planId: string | null,
): T[] {
  return planId === null ? [...items] : items.filter((item) => item.planId === planId);
}
