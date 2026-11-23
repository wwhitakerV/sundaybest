import {
  STAGE_HERO,
  stageLinePoints,
  stageLineShift,
  stagePlacesAt,
  wordsSideOf,
} from "@/features/formation/logic/stage-track";

const WIDTH = 390;
/** The stage under the masthead: its top and height on the board (points). */
const STAGE = { top: 260, height: 480 };
/** A day: its own station (no object), then its six faculties. */
const DAY = [-1, 0, 1, 2, 3, 4, 5];

describe("stagePlacesAt", () => {
  it("brings the station in hand to the hero place, off the page's middle", () => {
    const see = stagePlacesAt(1, WIDTH, STAGE, DAY)[1]!;
    expect(see.scale).toBe(1);
    expect(Math.abs(see.x - WIDTH / 2)).toBeGreaterThan(WIDTH * 0.1);
    expect(see.y).toBeGreaterThan(STAGE.top);
    expect(see.y).toBeLessThan(STAGE.top + STAGE.height / 2);
  });

  it("sets each faculty's hero place on its own side, so no two stages compose alike", () => {
    const see = stagePlacesAt(1, WIDTH, STAGE, DAY)[1]!;
    const hear = stagePlacesAt(2, WIDTH, STAGE, DAY)[2]!;
    expect(Math.sign(see.x - WIDTH / 2)).not.toBe(Math.sign(hear.x - WIDTH / 2));
  });

  it("keeps the next station smaller, below, and partly in view", () => {
    const [, see, hear] = stagePlacesAt(1, WIDTH, STAGE, DAY);
    expect(hear!.scale).toBeLessThan(see!.scale);
    expect(hear!.y).toBeGreaterThan(see!.y);
    const top = hear!.y - (STAGE_HERO * WIDTH * hear!.scale) / 2;
    expect(top).toBeLessThan(STAGE.top + STAGE.height);
  });

  it("lets the light fall away from the one in hand", () => {
    const [, see, hear, understand] = stagePlacesAt(1, WIDTH, STAGE, DAY);
    expect(see!.prominence).toBeGreaterThan(hear!.prominence);
    expect(hear!.prominence).toBeGreaterThanOrEqual(understand!.prominence);
  });

  it("fades a passed station as it rises under the masthead", () => {
    const see = stagePlacesAt(3, WIDTH, STAGE, DAY)[1]!;
    expect(see.presence).toBeLessThan(1);
  });
});

describe("wordsSideOf", () => {
  it("sets the words opposite the object", () => {
    expect(wordsSideOf(WIDTH * 0.7, WIDTH)).toBe("left");
    expect(wordsSideOf(WIDTH * 0.3, WIDTH)).toBe("right");
  });
});

describe("the pencil line", () => {
  it("runs through every station's place, built once and only slid", () => {
    const points = stageLinePoints(WIDTH, STAGE, DAY);

    for (const shown of [0, 1, 2.5, 4]) {
      const shift = stageLineShift(shown, WIDTH);
      const places = stagePlacesAt(shown, WIDTH, STAGE, DAY);
      places.forEach((place, i) => {
        expect(points[i]!.x).toBeCloseTo(place.x);
        expect(points[i]!.y + shift).toBeCloseTo(place.y);
      });
    }
  });
});
