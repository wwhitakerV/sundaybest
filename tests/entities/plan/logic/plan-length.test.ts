import { describePlanLength } from "@/entities/plan/logic/plan-length";

describe("describePlanLength", () => {
  it.each([
    [1, "1 day · Ends Monday"],
    [3, "3 days · Ends Wednesday"],
    [7, "7 days · Ends Sunday"],
  ] as const)("says how long %s runs, and the day it ends", (days, line) => {
    expect(describePlanLength(days)).toBe(line);
  });
});
