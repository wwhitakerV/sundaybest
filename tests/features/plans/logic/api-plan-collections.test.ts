import { getApiActivePlan } from "@/features/plans/logic/api-plan-collections";
import { aPlan, summaryOf } from "@tests/factories/api-plans";

const older = summaryOf(aPlan({ seed: 1, startedAt: "2026-10-01T08:00:00.000Z" }));
const newer = summaryOf(aPlan({ seed: 2, startedAt: "2026-10-05T08:00:00.000Z" }));

describe("getApiActivePlan", () => {
  it("is the plan under way opened most recently on this phone", () => {
    const opened = {
      [older.id]: "2026-11-23T09:00:00.000Z",
      [newer.id]: "2026-11-22T09:00:00.000Z",
    };
    expect(getApiActivePlan([newer, older], opened)?.id).toBe(older.id);
  });

  it("never features a finished plan, however recently it was opened", () => {
    const done = summaryOf(aPlan({ seed: 3, status: "completed" }));
    const opened = { [done.id]: "2026-11-23T09:00:00.000Z" };
    expect(getApiActivePlan([older, done], opened)?.id).toBe(older.id);
  });

  it("features the one started last when two were last active at the same moment", () => {
    expect(getApiActivePlan([older, newer], {})?.id).toBe(newer.id);
  });

  it("is none when no plan is under way", () => {
    expect(getApiActivePlan([], {})).toBeNull();
  });
});
