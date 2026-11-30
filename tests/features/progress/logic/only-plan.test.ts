import { onlyPlan } from "@/features/progress/logic/only-plan";

const items = [
  { id: "a", planId: "plan-1" },
  { id: "b", planId: "plan-2" },
];

describe("onlyPlan", () => {
  it("keeps everything when no plan is asked for", () => {
    expect(onlyPlan(items, null)).toEqual(items);
  });

  it("keeps only the plan's own when one is", () => {
    expect(onlyPlan(items, "plan-2")).toEqual([{ id: "b", planId: "plan-2" }]);
  });
});
