import { SPIN_MS, TAP_SPIN_SPEED, tapSpinSpeed } from "@/features/progress/logic/tap-spin";
import { motion } from "@/theme";

const { spin } = motion.film;

describe("tapSpinSpeed", () => {
  it("starts at the planet's own speed, the moment it's tapped", () => {
    expect(tapSpinSpeed(0)).toBe(1);
  });

  it("turns as fast as Day complete's once it has quickened", () => {
    expect(tapSpinSpeed(spin.quickenMs + 1)).toBeCloseTo(TAP_SPIN_SPEED);
  });

  it("is back to the planet's own speed once it has slowed", () => {
    expect(tapSpinSpeed(SPIN_MS)).toBe(1);
  });
});

describe("SPIN_MS", () => {
  it("is the whole spin: quickening, its fast turn, and slowing", () => {
    expect(SPIN_MS).toBe(spin.quickenMs + spin.fastMs + spin.easeMs);
  });
});

describe("TAP_SPIN_SPEED", () => {
  it("is Day complete's finale speed: one turn in its spin's time", () => {
    expect(TAP_SPIN_SPEED).toBe(motion.planObject.turnMs / motion.finishIntro.spin.turnMs);
  });
});
