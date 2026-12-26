import { letterPose, RIBBON_WINDOW, ribbonAt } from "@/ui/ribbon/ribbon";

describe("ribbonAt", () => {
  it("is how many letters' slots have passed since the line began", () => {
    expect(ribbonAt(320, 32, 20)).toBe(10);
  });

  it("stays put before the line begins, so its letters do no work while they wait", () => {
    expect(ribbonAt(-500, 32, 20)).toBe(ribbonAt(-10, 32, 20));
  });

  it("stays put once every letter has landed, so they do no more work", () => {
    expect(ribbonAt(99_999, 32, 20)).toBe(20 + RIBBON_WINDOW);
    expect(ribbonAt(99_999, 32, 20)).toBe(ribbonAt(88_888, 32, 20));
  });
});

describe("letterPose", () => {
  it("leaves a landed letter flat, with nothing left on it to draw", () => {
    expect(letterPose(1)).toEqual({ opacity: 1, transform: [] });
  });

  it("tips a letter still landing back on its baseline, below its place", () => {
    const { opacity, transform } = letterPose(0.5);
    expect(opacity).toBe(0.5);
    expect(transform).toContainEqual({ rotateX: "35deg" });
  });
});
