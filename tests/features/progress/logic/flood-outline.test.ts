import { FLOOD_POINTS, floodOutline } from "@/features/progress/logic/flood-outline";
import { motion } from "@/theme";

const origin = { x: 195, y: 300 };
const away = (p: { x: number; y: number }) => Math.hypot(p.x - origin.x, p.y - origin.y);

describe("floodOutline", () => {
  it("is a point at the planet's middle before it's grown", () => {
    const points = floodOutline(origin, 0, 1.3);
    expect(points.every(({ x, y }) => x === origin.x && y === origin.y)).toBe(true);
  });

  it("goes all the way round in evenly spaced points", () => {
    expect(floodOutline(origin, 100, 0)).toHaveLength(FLOOD_POINTS);
  });

  it("never wavers in past its circle, so what it's covered stays covered", () => {
    for (const point of floodOutline(origin, 400, 2.1)) {
      expect(away(point)).toBeGreaterThanOrEqual(400 - 1e-9);
    }
  });

  it("wavers out no further than its waver allows", () => {
    const most = 400 * (1 + 2 * motion.film.flood.waver);
    for (const point of floodOutline(origin, 400, 2.1)) {
      expect(away(point)).toBeLessThanOrEqual(most + 1e-9);
    }
  });

  it("wavers, never a perfect circle", () => {
    const aways = floodOutline(origin, 400, 0.5).map(away);
    expect(Math.max(...aways) - Math.min(...aways)).toBeGreaterThan(1);
  });
});
