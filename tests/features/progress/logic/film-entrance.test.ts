import {
  captionIn,
  floodClosed,
  leaveSteps,
  planetGrowth,
} from "@/features/progress/logic/film-entrance";
import { SPIN_MS } from "@/features/progress/logic/tap-spin";
import { motion } from "@/theme";

const { film } = motion;

describe("floodClosed", () => {
  it("starts pouring in the moment the film opens", () => {
    expect(floodClosed(0)).toBe(0);
    expect(floodClosed(film.flood.ms / 4)).toBeGreaterThan(0);
  });

  it("is in behind the planet by the spin's halfway, so the spin slows on white", () => {
    expect(film.flood.ms).toBe(SPIN_MS / 2);
  });

  it("has closed in behind the planet once its time is up", () => {
    expect(floodClosed(film.flood.ms)).toBe(1);
  });
});

describe("planetGrowth", () => {
  it("starts growing the moment the planet's tapped, as the spin starts", () => {
    expect(planetGrowth(0, 0)).toBe(1);
    expect(planetGrowth(SPIN_MS / 4, 0)).toBeGreaterThan(1);
  });

  it("only ever grows on the way in: no swell and settle", () => {
    const sizes = Array.from({ length: 23 }, (_, step) => planetGrowth((SPIN_MS * step) / 22, 0));
    sizes.slice(1).forEach((size, step) => expect(size).toBeGreaterThanOrEqual(sizes[step]!));
  });

  it("is a fifth larger, and has stopped growing, as the spin ends", () => {
    expect(planetGrowth(SPIN_MS, 0)).toBeCloseTo(1.2);
    expect(planetGrowth(SPIN_MS * 2, 0)).toBeCloseTo(1.2);
  });

  it("shrinks back to its own size as the film closes, never snapping at the end", () => {
    expect(planetGrowth(SPIN_MS, 0.5)).toBeGreaterThan(1);
    expect(planetGrowth(SPIN_MS, 0.5)).toBeLessThan(1.2);
    expect(planetGrowth(SPIN_MS, 1)).toBe(1);
  });
});

describe("captionIn", () => {
  it("brings the plan's name in only once the flood has closed", () => {
    expect(captionIn(film.flood.ms)).toBe(0);
  });

  it("has the name fully in as the entrance ends", () => {
    expect(captionIn(film.enterMs)).toBe(1);
  });
});

describe("leaveSteps", () => {
  it("starts with nothing gone", () => {
    expect(leaveSteps(0)).toEqual({ words: 0, colour: 0, planet: 0, flood: 0 });
  });

  it("takes the words first, before the flood has begun to pull back", () => {
    const early = leaveSteps(0.3);
    expect(early.words).toBe(1);
    expect(early.flood).toBe(0);
  });

  it("draws the colour back into the planet before the flood pulls back", () => {
    const middle = leaveSteps(0.6);
    expect(middle.colour).toBeGreaterThan(0.9);
    expect(middle.flood).toBe(0);
  });

  it("has everything gone at the end", () => {
    expect(leaveSteps(1)).toEqual({ words: 1, colour: 1, planet: 1, flood: 1 });
  });
});
