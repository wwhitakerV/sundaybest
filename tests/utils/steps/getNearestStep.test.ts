import { getNearestStep } from "@/utils/steps/getNearestStep";

describe("getNearestStep", () => {
  // Seven steps along 300pt: one every 50pt.
  it("is the step nearest a point along the track", () => {
    expect(getNearestStep(0, 300, 7)).toBe(0);
    expect(getNearestStep(74, 300, 7)).toBe(1);
    expect(getNearestStep(76, 300, 7)).toBe(2);
    expect(getNearestStep(300, 300, 7)).toBe(6);
  });

  it("stops at the ends for a point past them", () => {
    expect(getNearestStep(-40, 300, 7)).toBe(0);
    expect(getNearestStep(360, 300, 7)).toBe(6);
  });

  it("is the first step on a track not measured yet, or with one step", () => {
    expect(getNearestStep(120, 0, 7)).toBe(0);
    expect(getNearestStep(120, 300, 1)).toBe(0);
  });
});
