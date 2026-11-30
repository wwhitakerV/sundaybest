import { CROSS_AT_REST, CROSS_ENTRANCE, crossPose } from "@/features/progress/logic/cross-entrance";

const HEIGHT = 120;

describe("crossPose", () => {
  it("stands where it rests, whole, once it has risen and faded in", () => {
    expect(crossPose(CROSS_AT_REST, HEIGHT)).toEqual({ lift: 0, fade: 1 });
  });

  it("starts unseen, below where it rests", () => {
    const pose = crossPose({ rise: 0, fade: 0 }, HEIGHT);
    expect(pose.fade).toBe(0);
    expect(pose.lift).toBeCloseTo(HEIGHT * CROSS_ENTRANCE.from);
  });

  it("shows whole on its own clock, well before it has risen", () => {
    expect(crossPose({ rise: 0.2, fade: 1 }, HEIGHT).fade).toBe(1);
  });

  it("goes a little past where it rests before it settles", () => {
    expect(crossPose({ rise: 1.05, fade: 1 }, HEIGHT).lift).toBeLessThan(0);
  });
});
