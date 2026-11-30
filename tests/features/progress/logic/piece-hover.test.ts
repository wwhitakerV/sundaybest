import { HOVER, hoverAt, hoverEase } from "@/features/progress/logic/piece-hover";

const over = (index: number, ms: number, step = 50) =>
  Array.from({ length: Math.floor(ms / step) }, (_, k) => hoverAt(index, k * step));

describe("hoverAt", () => {
  it("drifts a piece only a few points from where it rests", () => {
    over(3, HOVER.ms * 3).forEach(([x, y]) =>
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(HOVER.reach + 1e-9),
    );
  });

  it("drifts slowly: never more than a fraction of a point a frame", () => {
    const path = over(5, HOVER.ms * 2, 1000 / 60);
    path.slice(1).forEach(([x, y], k) => {
      const [px = 0, py = 0] = path[k] ?? [];
      expect(Math.hypot(x - px, y - py)).toBeLessThan(0.1);
    });
  });

  it("keeps moving, so it reads as alive", () => {
    const xs = over(2, HOVER.ms * 2).map(([x]) => x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(HOVER.reach / 2);
  });

  it("moves each piece out of step with the others, never all together", () => {
    const a = over(0, HOVER.ms, 500);
    const b = over(1, HOVER.ms, 500);
    const apart = a.map(([x, y], k) => Math.hypot(x - (b[k]?.[0] ?? 0), y - (b[k]?.[1] ?? 0)));
    expect(Math.max(...apart)).toBeGreaterThan(HOVER.reach / 2);
  });
});

describe("hoverEase", () => {
  it("holds the pieces still the moment they come to rest, so nothing jumps", () => {
    expect(hoverEase(0)).toBe(0);
    expect(hoverEase(-500)).toBe(0);
  });

  it("eases the hover in gently, never stepping a frame", () => {
    for (let ms = 0; ms < HOVER.easeMs; ms += 1000 / 60) {
      expect(hoverEase(ms + 1000 / 60) - hoverEase(ms)).toBeLessThan(0.05);
    }
  });

  it("hovers fully once it has eased in", () => {
    expect(hoverEase(HOVER.easeMs)).toBe(1);
    expect(hoverEase(HOVER.easeMs * 4)).toBe(1);
  });
});
