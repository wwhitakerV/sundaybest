import type { PlanMode } from "@/core/storage/plan-modes";

/**
 * Each plan's mode, in memory, for tests that render a plan page — in place
 * of `@/core/storage/plan-modes`, which needs the device database:
 *
 *     jest.mock("@/core/storage/plan-modes", () => jest.requireActual("@tests/mocks/plan-modes"));
 *
 * Plain functions, so Jest's mock resets leave them working. `forgetPlanModes()`
 * empties the device.
 */
const modes = new Map<string, PlanMode>();

export { planModeSchema } from "@/core/storage/plan-modes";

/** What's kept on the device, by plan. */
export function keptPlanModes(): ReadonlyMap<string, PlanMode> {
  return modes;
}

export function forgetPlanModes(): void {
  modes.clear();
}

export function getPlanModes(_userId: string): Promise<Record<string, PlanMode>> {
  return Promise.resolve(Object.fromEntries(modes));
}

export function setPlanMode(_userId: string, planId: string, mode: PlanMode): Promise<void> {
  modes.set(planId, mode);
  return Promise.resolve();
}
