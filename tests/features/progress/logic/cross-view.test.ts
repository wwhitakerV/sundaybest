import { crackTurn } from "@/entities/sculpture";
import { SURFACE } from "@/features/progress/components/planet-light";
import { CROSS_SHOWN, crossPushes, crossShown } from "@/features/progress/logic/cross-view";

const TAU = Math.PI * 2;
const PLANS = Array.from({ length: 40 }, (_, k) => crackTurn(`plan-${k}`, 1));
const SPINS = Array.from({ length: 8 }, (_, k) => (TAU * k) / 8 + 0.3);
const FIRST = PLANS[0] ?? { around: 0, mirror: 1, flip: 1 };
const NONE: number[] = [];

describe("crossShown", () => {
  it("says how much of the cross shows, from none to all of it", () => {
    SPINS.forEach((spin) => {
      const share = crossShown(FIRST, spin, SURFACE.tilt, NONE);
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(1);
    });
  });

  it("changes as the planet turns: its pieces come between the eye and the cross, and go", () => {
    const shares = SPINS.map((spin) => crossShown(FIRST, spin, SURFACE.tilt, NONE));
    expect(Math.max(...shares) - Math.min(...shares)).toBeGreaterThan(0.2);
  });
});

describe("crossPushes", () => {
  it("pushes the pieces in its way aside till at least 85% of the cross shows, however it broke", () => {
    PLANS.forEach((turn) =>
      SPINS.forEach((spin) => {
        const pushes = crossPushes(turn, spin, SURFACE.tilt);
        expect(crossShown(turn, spin, SURFACE.tilt, pushes)).toBeGreaterThanOrEqual(CROSS_SHOWN);
      }),
    );
  });

  it("pushes nothing aside when the cross already shows", () => {
    PLANS.forEach((turn) =>
      SPINS.forEach((spin) => {
        if (crossShown(turn, spin, SURFACE.tilt, NONE) < CROSS_SHOWN) return;
        expect(crossPushes(turn, spin, SURFACE.tilt).every((push) => push === 0)).toBe(true);
      }),
    );
  });

  it("pushes no piece further than it may go", () => {
    PLANS.forEach((turn) =>
      SPINS.forEach((spin) =>
        crossPushes(turn, spin, SURFACE.tilt).forEach((push) =>
          expect(push).toBeLessThanOrEqual(1.2),
        ),
      ),
    );
  });
});
