import { SURFACE } from "@/features/progress/components/planet-light";
import CRACK_PLATES from "@/features/progress/data/crack-plates.json";
import { pieceBounds } from "@/features/progress/logic/piece-bounds";
import { pieceTransform } from "@/features/progress/logic/plate-layout";

const TURN = { around: 0.3, mirror: 1, flip: 1 };
const SPIN = 1.2;

describe("pieceBounds", () => {
  it("holds the piece's own middle", () => {
    CRACK_PLATES.forEach((plate, index) => {
      const bounds = pieceBounds(index, TURN, SPIN, SURFACE.tilt, 0);
      const { pivot, shift } = pieceTransform(plate, TURN, SPIN, SURFACE.tilt, 1, 0);
      const x = pivot[0] + shift[0];
      const y = pivot[1] + shift[1];
      expect(x).toBeGreaterThanOrEqual(bounds.left);
      expect(x).toBeLessThanOrEqual(bounds.right);
      expect(y).toBeGreaterThanOrEqual(bounds.top);
      expect(y).toBeLessThanOrEqual(bounds.bottom);
    });
  });

  it("is far tighter, all told, than a square round every piece's widest reach", () => {
    let tight = 0;
    let loose = 0;
    CRACK_PLATES.forEach((plate, index) => {
      const b = pieceBounds(index, TURN, SPIN, SURFACE.tilt, 0);
      tight += (b.right - b.left) * (b.bottom - b.top);
      loose += (2 * (2 * Math.sin(Math.min(Math.PI, plate.spread) / 2) + 0.08)) ** 2;
    });
    expect(tight).toBeLessThan(loose * 0.6);
  });

  it("moves with the piece when it's pushed aside", () => {
    const still = pieceBounds(4, TURN, SPIN, SURFACE.tilt, 0);
    const pushed = pieceBounds(4, TURN, SPIN, SURFACE.tilt, 0.6);
    expect(pushed.left !== still.left || pushed.top !== still.top).toBe(true);
  });
});
