import {
  SCULPTURE_MARKS,
  SCULPTURE_STEPS,
  grownParts,
  sculptureRecipe,
  sculptureVersion,
  type SculptureProgress,
  type SculptureRecipe,
  type SculptureStep,
} from "@/entities/sculpture/logic/sculpture-recipe";

const PLAN = "00000000-0000-4000-8000-0000000003e8";
const OTHER = "00000000-0000-4000-8000-0000000007d0";
const ALL_STEPS: SculptureStep[] = ["read", "scripture", "pray", "reflect", "quickCheck"];
const LENGTHS = [1, 2, 3, 4, 5, 6, 7];
/** Version 1, as first made: day 2 of a three-day plan. */
const LOCK = {
  reads: 4,
  readLon: -1.200533285293017,
  readHeight: 0.6783642557088961,
  readCorners: 8,
  readRadius: 0.09204189493186737,
  teeth: 6,
  pattern: "lines",
  branches: 2,
};

function recipe(planId = PLAN, lengthDays = 7): SculptureRecipe {
  return sculptureRecipe({ planId, lengthDays, version: 1 });
}

function everything(lengthDays: number): SculptureProgress {
  return Object.fromEntries(
    Array.from({ length: lengthDays }, (_, index) => [index + 1, ALL_STEPS]),
  );
}

/** Every part a finished plan grows: every step done on every day. */
function finished(lengthDays: number) {
  return grownParts(recipe(PLAN, lengthDays), everything(lengthDays));
}

const TAU = Math.PI * 2;

/** Which eighth of the way round the sphere a longitude falls in (0–7). */
function octant(lon: number): number {
  return Math.floor((((lon % TAU) + TAU) % TAU) / (TAU / 8));
}

describe("sculptureRecipe", () => {
  it("makes exactly the same sculpture for the same plan, every time", () => {
    expect(recipe()).toEqual(recipe());
  });

  it("makes a different sculpture for a different plan", () => {
    expect(recipe(OTHER).days[0]?.path[0]).not.toEqual(recipe().days[0]?.path[0]);
  });

  it("gives each day some of the change, and every step a part in it", () => {
    for (const lengthDays of LENGTHS) {
      const made = recipe(PLAN, lengthDays);
      expect(made.days).toHaveLength(lengthDays);
      for (const day of made.days) {
        expect(Object.keys(day.parts).sort()).toEqual([...SCULPTURE_STEPS].sort());
        expect(Object.values(day.parts).flat().length).toBeGreaterThan(0);
      }
      for (const step of SCULPTURE_STEPS) {
        expect(made.days.reduce((sum, day) => sum + day.parts[step].length, 0)).toBeGreaterThan(0);
      }
    }
  });

  it("joins the days into one sculpture: each starts where the one before ended", () => {
    const { days } = recipe(PLAN, 5);
    for (let index = 1; index < days.length; index += 1) {
      expect(days[index]?.path[0]).toEqual(days[index - 1]?.path.at(-1));
    }
  });

  it("runs the same path whatever the plan's length: only how it's shared out changes", () => {
    const one = recipe(PLAN, 1).days;
    const seven = recipe(PLAN, 7).days;
    expect(seven[0]?.path[0]).toEqual(one[0]?.path[0]);
    expect(seven.at(-1)?.path.at(-1)).toEqual(one[0]?.path.at(-1));
  });

  it("keeps its path clear of the poles, where the surface eases to plain", () => {
    for (const day of recipe().days) {
      for (const point of day.path) expect(Math.abs(point.lat)).toBeLessThan(0.75);
    }
  });

  it("keeps every part clear of the poles too", () => {
    for (const part of finished(7)) {
      for (const point of part.path) expect(Math.abs(point.lat)).toBeLessThan(1);
    }
  });

  it("changes the surface in fifty places from bare to finished", () => {
    expect(finished(7)).toHaveLength(50);
  });

  it("changes a one-day plan as much as a seven-day one", () => {
    for (const lengthDays of LENGTHS) expect(finished(lengthDays)).toHaveLength(50);
  });

  it("gives most of the change to the steps every day has: Devotion, Scripture and Pray", () => {
    const required = finished(7).filter((part) =>
      ["read", "scripture", "pray"].includes(part.step),
    );
    expect(required.length / 50).toBeGreaterThanOrEqual(0.7);
  });

  it("reworks most of the sphere by the end, not one band of it", () => {
    for (const lengthDays of [1, 7]) {
      const places = new Set(
        finished(lengthDays).map((part) => {
          const start = part.path[0] ?? { lon: 0, lat: 0 };
          return `${octant(start.lon)}${start.lat < 0 ? "S" : "N"}`;
        }),
      );
      expect(places.size).toBeGreaterThanOrEqual(12);
    }
  });

  it("mixes a few large forms with many small details", () => {
    const shards = finished(7).flatMap((part) => (part.kind === "shard" ? [part.radius] : []));
    expect(Math.max(...shards) / Math.min(...shards)).toBeGreaterThan(2.5);
  });

  it("raises Devotion as jagged pieces: uneven outlines of many corners", () => {
    const shards = finished(7).flatMap((part) => (part.kind === "shard" ? [part] : []));
    expect(shards).toHaveLength(12);
    for (const shard of shards) {
      const reaches = shard.corners.map((corner) => corner.reach);
      expect(shard.corners.length).toBeGreaterThanOrEqual(7);
      expect(Math.max(...reaches) - Math.min(...reaches)).toBeGreaterThan(0.2);
    }
  });

  it("gives Scripture's ridges teeth", () => {
    const teeth = finished(7).flatMap((part) => (part.kind === "crest" ? [part.teeth] : []));
    expect(teeth).toHaveLength(13);
    expect(Math.min(...teeth)).toBeGreaterThanOrEqual(4);
  });

  it("etches Reflect's patterns in every kind across a plan with marks enough", () => {
    const rich = grownParts(
      sculptureRecipe({ planId: PLAN, lengthDays: 7, version: 1, marks: 350 }),
      everything(7),
    );
    const patterns = new Set(rich.flatMap((part) => (part.kind === "etch" ? [part.pattern] : [])));
    expect(patterns).toEqual(new Set(["lines", "hatch", "cross", "zigzag"]));
  });

  it("keeps version 1 exactly as it was first made", () => {
    const day = sculptureRecipe({ planId: PLAN, lengthDays: 3, version: 1 }).days[1];
    expect(day?.path[0]?.lon).toBeCloseTo(2.2603056259, 9);
    expect(day?.path[0]?.lat).toBeCloseTo(-0.1232949591, 9);
    expect(day?.path.at(-1)?.lon).toBeCloseTo(-0.4624080072, 9);
    expect(day?.path.at(-1)?.lat).toBeCloseTo(0.3080260531, 9);
    expect(day?.parts.read).toHaveLength(LOCK.reads);
    expect(day?.parts.read[0]?.path[0]?.lon).toBeCloseTo(LOCK.readLon, 9);
    expect(day?.parts.read[0]?.height).toBeCloseTo(LOCK.readHeight, 9);
    expect(day?.parts.read[0]?.corners).toHaveLength(LOCK.readCorners);
    expect(day?.parts.read[0]?.radius).toBeCloseTo(LOCK.readRadius, 9);
    expect(day?.parts.scripture[0]?.teeth).toBe(LOCK.teeth);
    expect(day?.parts.reflect[0]?.pattern).toBe(LOCK.pattern);
    expect(day?.parts.pray[0]?.kind === "fold" && day.parts.pray[0].branches).toHaveLength(
      LOCK.branches,
    );
  });

  it("falls back to the newest version for one it doesn't know", () => {
    expect(sculptureRecipe({ planId: PLAN, lengthDays: 3, version: 999 })).toEqual(
      sculptureRecipe({ planId: PLAN, lengthDays: 3, version: 1 }),
    );
  });
});

describe("grownParts", () => {
  it("is nothing before a step's been done: the bare plaster", () => {
    expect(grownParts(recipe(), {})).toEqual([]);
  });

  it("grows only the parts of the steps done", () => {
    const grown = grownParts(recipe(), { 1: ["read", "pray"] });
    expect([...new Set(grown.map((part) => `${part.day} ${part.step}`))]).toEqual([
      "1 read",
      "1 pray",
    ]);
  });

  it("changes the surface in a dozen places with a single step of a one-day plan", () => {
    expect(grownParts(recipe(PLAN, 1), { 1: ["read"] }).length).toBeGreaterThanOrEqual(10);
  });

  it("makes the same sculpture whatever order the steps were done in", () => {
    const one = grownParts(recipe(), { 2: ["pray", "read", "scripture"], 1: ["reflect"] });
    const other = grownParts(recipe(), { 1: ["reflect"], 2: ["scripture", "pray", "read"] });
    expect(one).toEqual(other);
  });

  it("never changes a part already grown as another step is done", () => {
    const before = grownParts(recipe(), { 1: ["read"] });
    const after = grownParts(recipe(), { 1: ["read", "scripture"], 2: ["read"] });
    expect(after).toEqual(expect.arrayContaining(before));
  });

  it("grows the whole plan once every step of every day is done", () => {
    expect(grownParts(recipe(PLAN, 3), everything(3))).toHaveLength(50);
  });

  it("ignores days past the plan's end and steps it doesn't know", () => {
    const progress = { 9: ["read"], 1: ["read", "bogus"] } as unknown as SculptureProgress;
    expect(new Set(grownParts(recipe(PLAN, 3), progress).map((part) => part.step))).toEqual(
      new Set(["read"]),
    );
  });
});

describe("sculptureVersion", () => {
  it("gives every plan made so far the first version, so it never changes shape", () => {
    expect(sculptureVersion("2026-11-23T10:00:00.000Z")).toBe(1);
    expect(sculptureVersion("2020-01-01T00:00:00.000Z")).toBe(1);
  });
});

describe("a plan's total marks", () => {
  const marked = (marks: number, lengthDays = 7) =>
    grownParts(
      sculptureRecipe({ planId: PLAN, lengthDays, version: 1, marks }),
      everything(lengthDays),
    );

  it("carries 50 when none is given", () => {
    expect(finished(7)).toHaveLength(SCULPTURE_MARKS);
    expect(SCULPTURE_MARKS).toBe(50);
  });

  it.each([50, 125, 700])("carries exactly the total it's given, at any length (%i)", (marks) => {
    for (const lengthDays of [1, 4, 7]) expect(marked(marks, lengthDays)).toHaveLength(marks);
  });

  it("keeps most of any total for the steps every day has", () => {
    const required = marked(100).filter((part) =>
      ["read", "scripture", "pray"].includes(part.step),
    );
    expect(required.length / 100).toBeGreaterThanOrEqual(0.7);
  });
});
