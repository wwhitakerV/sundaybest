import { STILL_SPIN, planetSpin } from "@/features/progress/logic/planet-spin";
import { motion } from "@/theme";

describe("planetSpin", () => {
  it("starts where Reduce Motion holds it", () => {
    expect(planetSpin(0)).toBe(STILL_SPIN);
  });

  it("turns once on its axis over a whole turn's time", () => {
    expect(planetSpin(motion.planObject.turnMs)).toBeCloseTo(STILL_SPIN + Math.PI * 2, 9);
  });
});
