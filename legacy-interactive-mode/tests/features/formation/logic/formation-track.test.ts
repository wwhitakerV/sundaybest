import { IDEAL_OBJECTS } from "@/features/formation/logic/formation-ideal";
import { linesLeftAt, placesAt } from "@/features/formation/logic/formation-track";

const WIDTH = 400;
const HEADING = { top: -200, bottom: -20 };
/** Two days: each a day's own station (no object), then its six faculties. */
const TWO_DAYS = [-1, 0, 1, 2, 3, 4, 5, -1, 0, 1, 2, 3, 4, 5];

describe("placesAt", () => {
  it("places every station of every day on the track", () => {
    expect(placesAt(0, WIDTH, HEADING, TWO_DAYS)).toHaveLength(TWO_DAYS.length);
  });

  it("brings a day's first faculty to rest in the eye's own place when the track reaches it", () => {
    const eye = placesAt(1, WIDTH, HEADING, TWO_DAYS)[1]!;
    expect(eye.x).toBeCloseTo(IDEAL_OBJECTS[0]!.x * WIDTH, 0);
    expect(eye.y).toBeCloseTo(IDEAL_OBJECTS[0]!.y * WIDTH, 0);
    expect(Math.abs(eye.dx) + Math.abs(eye.dy)).toBeLessThan(1);
  });

  it("holds a later day's faculties below the screen until the track nears them", () => {
    const later = placesAt(0, WIDTH, HEADING, TWO_DAYS)[13]!;
    expect(later.y).toBeGreaterThan(2.2 * WIDTH);
  });
});

describe("linesLeftAt", () => {
  it("keeps a station's lines while faculties are still to come", () => {
    expect(linesLeftAt(3, 0, TWO_DAYS.length - 1)).toBe(1);
  });

  it("keeps a station's lines past the first day while a later day's are still to come", () => {
    expect(linesLeftAt(3, 8, TWO_DAYS.length - 1)).toBe(1);
  });

  it("clears a station's lines once the last station has passed above it", () => {
    expect(linesLeftAt(3, TWO_DAYS.length - 1, TWO_DAYS.length - 1)).toBe(0);
  });
});
