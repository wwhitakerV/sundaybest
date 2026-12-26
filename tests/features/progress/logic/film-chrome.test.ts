import { barSpans, chromeWeight, topField } from "@/features/progress/logic/film-chrome";
import { motion } from "@/theme";

const { film } = motion;

/** White, then red washing in at 2000, then blue at 5000. */
const starts = [0, 2000, 5000];
const fields = ["white", "red", "blue"] as const;
/** When a scene's colour has washed out to the screen's top corners. */
const reached = (start: number) => start + film.washMs * 0.8;

describe("chromeWeight", () => {
  it("is all the opening's colour before anything washes over it", () => {
    expect(chromeWeight("white", 1500, starts, fields)).toBe(1);
    expect(chromeWeight("red", 1500, starts, fields)).toBe(0);
  });

  it("stays the colour behind it until the new one reaches the top corners", () => {
    expect(chromeWeight("white", reached(2000) - 1, starts, fields)).toBe(1);
  });

  it("crossfades to the new colour once it's reached them", () => {
    const halfway = reached(2000) + film.chromeTintMs / 2;
    expect(chromeWeight("white", halfway, starts, fields)).toBeCloseTo(0.5);
    expect(chromeWeight("red", halfway, starts, fields)).toBeCloseTo(0.5);
  });

  it("is all the new colour once the crossfade's done", () => {
    const after = reached(2000) + film.chromeTintMs;
    expect(chromeWeight("red", after, starts, fields)).toBe(1);
    expect(chromeWeight("white", after, starts, fields)).toBe(0);
  });

  it("stays whole when a scene's colour is the one before's", () => {
    const same = ["white", "blue", "blue"] as const;
    expect(chromeWeight("blue", reached(5000) + 10, starts, same)).toBe(1);
  });
});

describe("topField", () => {
  it("is the colour that's mostly at the top", () => {
    expect(topField(reached(2000) + film.chromeTintMs, starts, fields)).toBe("red");
    expect(topField(1000, starts, fields)).toBe("white");
  });
});

describe("barSpans", () => {
  it("draws one bar for a day told over several screens, across all of them", () => {
    expect(
      barSpans(
        ["opening", "day-1", "day-1", "day-2"],
        [0, 3000, 6000, 9000],
        [3000, 3000, 3000, 4000],
      ),
    ).toEqual({
      starts: [0, 3000, 9000],
      lengths: [3000, 6000, 4000],
    });
  });

  it("draws a bar for every scene when none share a group", () => {
    expect(barSpans(["a", "b"], [0, 1000], [1000, 2000])).toEqual({
      starts: [0, 1000],
      lengths: [1000, 2000],
    });
  });
});

describe("barSpans, its edges", () => {
  it("draws a group again where it comes back after another", () => {
    expect(barSpans(["a", "b", "a"], [0, 1000, 2000], [1000, 1000, 1000]).starts).toEqual([
      0, 1000, 2000,
    ]);
  });

  it("draws no bars for no scenes", () => {
    expect(barSpans([], [], [])).toEqual({ starts: [], lengths: [] });
  });
});
