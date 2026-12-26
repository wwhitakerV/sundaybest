import { grownPlace } from "@/features/progress/logic/grown-place";
import { motion } from "@/theme";

const PLACE = { x: 0, y: 200, width: 390, height: 300 };

describe("grownPlace", () => {
  it("keeps the planet's top where it sits on Progress", () => {
    expect(grownPlace(PLACE, false).y).toBe(200);
  });

  it("grows it downward, its full growth below that top", () => {
    expect(grownPlace(PLACE, false).height).toBeCloseTo(300 * motion.film.planetGrow);
  });

  it("grows it evenly either side, its middle staying across the screen", () => {
    const grown = grownPlace(PLACE, false);
    expect(grown.x + grown.width / 2).toBeCloseTo(195);
  });

  it("leaves it its own size under Reduce Motion, where it doesn't grow", () => {
    expect(grownPlace(PLACE, true)).toEqual(PLACE);
  });
});
