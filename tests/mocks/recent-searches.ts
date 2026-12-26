/**
 * New Plan's recent searches, in memory, for tests that render New Plan — in
 * place of `@/core/storage/recent-searches`, which needs the device database:
 *
 *     jest.mock("@/core/storage/recent-searches", () =>
 *       jest.requireActual("@tests/mocks/recent-searches"),
 *     );
 *
 * Plain functions, not `jest.fn`, so Jest's mock resets leave them working.
 * `rememberOnDevice(...)` sets what the phone holds; `heldOnDevice()` reads it.
 */
let held: string[] = [];

export function rememberOnDevice(terms: string[]): void {
  held = [...terms];
}

export function heldOnDevice(): readonly string[] {
  return held;
}

export function getRecentSearches(): Promise<string[]> {
  return Promise.resolve([...held]);
}

export function keepRecentSearches(_userId: string, terms: readonly string[]): Promise<void> {
  held = [...terms];
  return Promise.resolve();
}
