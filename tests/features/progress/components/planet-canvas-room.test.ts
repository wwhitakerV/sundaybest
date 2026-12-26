import { roomFor } from "@/features/progress/components/planet-canvas-room";
import { MIST_REACH } from "@/features/progress/components/mist";
import { openedScale } from "@/features/progress/logic/plate-layout";
import { motion } from "@/theme";

const SIZE = 300;

describe("roomFor", () => {
  it("leaves room round a planet whose mist may come alive for its loosened, drifting mist", () => {
    const { loosen, drift } = motion.film.mist;
    const mistEdge = (SIZE / 2) * openedScale(1) * MIST_REACH * (1.3 * (1 + loosen) + drift * 0.3);
    expect(SIZE / 2 + roomFor(SIZE, 1, true)).toBeGreaterThanOrEqual(mistEdge);
  });

  it("leaves a planet whose mist stays still the room it always had", () => {
    expect(roomFor(SIZE, 1, false)).toBe(roomFor(SIZE, 1));
  });
});
