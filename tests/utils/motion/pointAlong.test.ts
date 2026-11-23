import { pointAlong } from "@/utils/motion/pointAlong";

const path = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 20 },
];

describe("pointAlong", () => {
  it("is the first point at the start and the last at the end", () => {
    expect(pointAlong(path, 0)).toEqual({ x: 0, y: 0 });
    expect(pointAlong(path, 1)).toEqual({ x: 10, y: 20 });
  });

  it("goes between points by its share of them", () => {
    expect(pointAlong(path, 0.25)).toEqual({ x: 5, y: 0 });
    expect(pointAlong(path, 0.75)).toEqual({ x: 10, y: 10 });
  });

  it("holds at its ends past them", () => {
    expect(pointAlong(path, -1)).toEqual({ x: 0, y: 0 });
    expect(pointAlong(path, 2)).toEqual({ x: 10, y: 20 });
  });

  it("is nowhere on no path", () => {
    expect(pointAlong([], 0.5)).toEqual({ x: 0, y: 0 });
  });
});
