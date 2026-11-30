import { capsuleShape, OPEN_STRETCH } from "@/ui/organisms/tab-bar/capsule-shape";

const OPEN = 300;
const CIRCLE = 54;

describe("the tab bar capsule's shape as it springs", () => {
  describe("opening", () => {
    it("runs out to the tabs' full width", () => {
      expect(capsuleShape(0, false, OPEN, CIRCLE)).toEqual({ width: OPEN, scaleX: 1 });
    });

    // Folded back off its end, the overshoot struck full width twice: a
    // double stutter. Held there, it stretches once instead.
    it("never shrinks back off full width as it overshoots: it stretches once, past it", () => {
      const shape = capsuleShape(-0.05, false, OPEN, CIRCLE);
      expect(shape.width).toBe(OPEN);
      expect(shape.scaleX).toBeCloseTo(1 + 0.05 * OPEN_STRETCH);
    });

    it("stretches only past full width, never while it's still opening", () => {
      expect(capsuleShape(0.5, false, OPEN, CIRCLE).scaleX).toBe(1);
    });
  });

  describe("gathering in", () => {
    it("bounces off the circle, as it always has", () => {
      expect(capsuleShape(1.05, true, OPEN, CIRCLE)).toEqual({
        width: OPEN - (OPEN - CIRCLE) * 0.95,
        scaleX: 1,
      });
    });
  });
});
