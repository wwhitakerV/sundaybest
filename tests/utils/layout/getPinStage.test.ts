import { getPinStage } from "@/utils/layout/getPinStage";

const RANGE = { pinAt: 940, joinAts: [1016, 1036] };

describe("getPinStage", () => {
  it("holds no lines while the heading is below the bar", () => {
    expect(getPinStage(939, RANGE)).toBe(0);
  });

  it("holds the heading from the moment it reaches the bar", () => {
    expect(getPinStage(940, RANGE)).toBe(1);
  });

  it("holds the first line under it from the moment that reaches the bar", () => {
    expect(getPinStage(1016, RANGE)).toBe(2);
  });

  it("holds every line once the last has reached the bar", () => {
    expect(getPinStage(1036, RANGE)).toBe(3);
  });
});
