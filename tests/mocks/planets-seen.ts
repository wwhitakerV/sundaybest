/**
 * How each plan's planet was last seen, in memory, for tests — in place of
 * `@/core/storage/planets-seen`, which needs the device database:
 *
 *     jest.mock("@/core/storage/planets-seen", () =>
 *       jest.requireActual("@tests/mocks/planets-seen"),
 *     );
 *
 * Plain functions, not `jest.fn`, so Jest's mock resets between tests leave
 * them working. `forgetPlanetsSeen()` empties the device.
 */
const seen = new Map<string, unknown>();

/** What's recorded on the device, by plan. */
export function planetsSeen(): ReadonlyMap<string, unknown> {
  return seen;
}

/** Empties the device of every record. */
export function forgetPlanetsSeen(): void {
  seen.clear();
}

export function getPlanetsSeen(_userId: string): Promise<Record<string, unknown>> {
  return Promise.resolve(Object.fromEntries(seen));
}

export function markPlanetSeen(
  _userId: string,
  planId: string,
  snapshot: unknown,
  _at: string,
): Promise<void> {
  seen.set(planId, JSON.parse(JSON.stringify(snapshot)));
  return Promise.resolve();
}
