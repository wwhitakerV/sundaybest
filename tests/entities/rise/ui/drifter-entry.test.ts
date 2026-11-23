import { drifterEntry, drifterGame, stepDrifter } from "@/entities/rise/ui/drifter";

/** A fixed run of "random" numbers, so each entry is known. */
function sequence(...values: number[]) {
  let i = 0;
  return () => values[i++ % values.length]!;
}

/** Straight into the page from each edge (y runs down). */
const INTO_PAGE = { left: [1, 0], right: [-1, 0], top: [0, 1], bottom: [0, -1] } as const;

describe("drifterEntry", () => {
  it("comes in from a different place along the bottom, at its own slant, for different draws", () => {
    const a = drifterEntry(sequence(0.05, 0.2, 0.5, 0.5));
    const b = drifterEntry(sequence(0.6, 0.9, 0.1, 0.9));
    expect(a.x).not.toBe(b.x);
    expect(a).not.toEqual(b);
  });

  it("always comes in from the bottom, never the top or sides", () => {
    for (let k = 0; k < 100; k += 1) {
      let seed = k + 3;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      expect(drifterEntry(random).side).toBe("bottom");
    }
  });

  it("always heads into the page, away from the edge it came in at", () => {
    for (let k = 0; k < 200; k++) {
      let seed = k + 1;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const entry = drifterEntry(random);
      const [ix, iy] = INTO_PAGE[entry.side];
      expect(Math.cos(entry.heading) * ix + Math.sin(entry.heading) * iy).toBeGreaterThan(0);
      expect(entry.x).toBeGreaterThanOrEqual(0);
      expect(entry.x).toBeLessThanOrEqual(1);
      expect(entry.y).toBeGreaterThanOrEqual(0);
      expect(entry.y).toBeLessThanOrEqual(1);
    }
  });
});

describe("drifterGame", () => {
  it("starts its balloon at its entry, inside the page, going the entry's way", () => {
    const entry = drifterEntry(sequence(0.05, 0.5, 0.5, 0.5));
    const game = drifterGame(390, 600, "Apple", null, entry);
    const balloon = game.balloons[0]!;
    expect(balloon.x).toBeGreaterThan(0);
    expect(balloon.x).toBeLessThan(390);
    expect(balloon.y).toBeGreaterThan(0);
    expect(balloon.y).toBeLessThan(600);
    expect(Math.sign(balloon.vx)).toBe(Math.sign(Math.cos(entry.heading)));
  });
});

describe("a burst page's balloon over the words", () => {
  it("waits to burst until it's clear of them, so its blot never lands on the text", () => {
    const entry = drifterEntry(sequence(0.9, 0.5, 0.5, 0.5));
    const game = drifterGame(390, 600, "Steam", null, entry);
    game.stage.keepClear = [0, 0, 390, 600];
    let ms = 0;
    for (let i = 0; i < 200; i += 1) {
      ms += 16;
      stepDrifter(game, false, ms, 16);
    }
    expect(game.balloons[0]!.mode).toBe(3);
    game.stage.keepClear = [];
    stepDrifter(game, false, ms + 16, 16);
    expect(game.balloons[0]!.mode).not.toBe(3);
  });
});
