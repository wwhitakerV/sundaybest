import { aPlan } from "@tests/factories/api-plans";

import { describePlanFeature } from "@/features/progress/logic/plan-feature";

describe("describePlanFeature", () => {
  it("counts the days explored in a plan still going", () => {
    const plan = aPlan({ status: "active", lengthDays: 7, completedDays: 1 });
    expect(describePlanFeature(plan).explored).toBe("1 of 7 days explored");
  });

  it("says a finished plan is finished, with all its days", () => {
    const plan = aPlan({ status: "completed", lengthDays: 3, completedDays: 3 });
    expect(describePlanFeature(plan).explored).toBe("3/3 • You're finished");
  });
});
