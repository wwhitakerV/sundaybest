/**
 * What readers said they'd carry from each plan, in memory, for tests that
 * play "What you covered" — in place of `@/core/storage/plan-carries`, which
 * needs the device database:
 *
 *     jest.mock("@/core/storage/plan-carries", () =>
 *       jest.requireActual("@tests/mocks/plan-carries"),
 *     );
 *
 * Plain functions, not `jest.fn`, so Jest's mock resets leave them working.
 * `forgetPlanCarries()` empties the device.
 */
const kept = new Map<string, string[]>();

/** What's kept on the device for a plan. */
export function carriedFrom(planId: string): readonly string[] | undefined {
  return kept.get(planId);
}

/** Empties the device. */
export function forgetPlanCarries(): void {
  kept.clear();
}

export function getPlanCarry(_userId: string, planId: string): Promise<string[] | null> {
  return Promise.resolve(kept.get(planId) ?? null);
}

export function keepPlanCarry(
  _userId: string,
  planId: string,
  picks: readonly string[],
  _at: string,
): Promise<void> {
  kept.set(planId, [...picks]);
  return Promise.resolve();
}

export function deletePlanCarry(_userId: string, planId: string): Promise<void> {
  kept.delete(planId);
  return Promise.resolve();
}
