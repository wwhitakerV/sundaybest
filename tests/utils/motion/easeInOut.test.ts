import { easeInOut } from "@/utils/motion/easeInOut";

describe("easeInOut", () => {
  it("starts at 0 and ends at 1", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
  });

  it("is halfway at halfway", () => {
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
  });

  it("starts gently, behind the straight line", () => {
    expect(easeInOut(0.2)).toBeLessThan(0.2);
  });

  it("settles gently, ahead of the straight line", () => {
    expect(easeInOut(0.8)).toBeGreaterThan(0.8);
  });

  it("holds to 0–1 outside its range", () => {
    expect(easeInOut(-0.5)).toBe(0);
    expect(easeInOut(1.5)).toBe(1);
  });
});
