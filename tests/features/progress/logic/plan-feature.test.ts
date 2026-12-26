import { aPlan } from "@tests/factories/api-plans";

import { describePlanFeature } from "@/features/progress/logic/plan-feature";

describe("describePlanFeature", () => {
  it("counts the days explored in a plan still going, in tracked capitals as said", () => {
    const plan = aPlan({ status: "active", lengthDays: 7, completedDays: 1 });
    expect(describePlanFeature(plan).explored).toBe("1 OF 7 DAYS");
  });

  it("counts a one-day plan's day in the singular", () => {
    const plan = aPlan({ status: "active", lengthDays: 1, completedDays: 0 });
    expect(describePlanFeature(plan).explored).toBe("0 OF 1 DAY");
  });

  it("says a finished plan is finished", () => {
    const plan = aPlan({ status: "completed", lengthDays: 3, completedDays: 3 });
    expect(describePlanFeature(plan).explored).toBe("FINISHED");
  });
});
