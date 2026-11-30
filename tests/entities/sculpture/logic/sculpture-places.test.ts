import { dayShare, partStart } from "@/entities/sculpture/logic/sculpture-places";

/** A sequence of the same number, over and over. */
const always = (value: number) => () => value;

describe("partStart", () => {
  it("gathers a part round its day's stretch", () => {
    const start = partStart(always(0.5), [{ lon: 1, lat: 0.2 }]);
    expect(start.lon).toBeCloseTo(1, 5);
    expect(start.lat).toBeCloseTo(0.2, 5);
  });

  it("still starts a part somewhere on the sphere when its day has no stretch", () => {
    const start = partStart(always(0.1), []);
    expect(Math.abs(start.lon)).toBeLessThanOrEqual(Math.PI);
    expect(Math.abs(start.lat)).toBeLessThan(1);
  });
});

describe("dayShare", () => {
  it("shares a total across the days so they add up to exactly it", () => {
    const shares = [1, 2, 3, 4, 5, 6, 7].map((day) => dayShare(90, day, 7));
    expect(shares.reduce((sum, share) => sum + share, 0)).toBe(90);
  });
});
