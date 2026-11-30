import type { Moment } from "@/core/storage/moments-seen";

/**
 * The one-time moments a reader has had, in memory, for tests that render one
 * (Home's welcome) — in place of `@/core/storage/moments-seen`, which needs
 * the device database:
 *
 *     jest.mock("@/core/storage/moments-seen", () =>
 *       jest.requireActual("@tests/mocks/moments-seen"),
 *     );
 *
 * Plain functions, not `jest.fn`, so Jest's mock resets between tests leave
 * them working. `forgetMomentsSeen()` empties the device.
 */
const seen = new Set<Moment>();

/** Empties the device of every moment had. */
export function forgetMomentsSeen(): void {
  seen.clear();
}

export function getSeenMoments(_userId: string): Promise<Moment[]> {
  return Promise.resolve([...seen]);
}

export function markMomentSeen(_userId: string, moment: Moment): Promise<void> {
  seen.add(moment);
  return Promise.resolve();
}
