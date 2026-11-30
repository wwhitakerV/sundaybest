import { hashString } from "@/utils/random/hashString";
import { mulberry32 } from "@/utils/random/mulberry32";
import type { SpherePoint } from "./sculpture-path";
import { between, dayShare, partLine, partSize, partStart } from "./sculpture-places";

/** The study's steps, each building its own kind of part. */
export const SCULPTURE_STEPS = ["read", "scripture", "pray", "reflect", "quickCheck"] as const;
export type SculptureStep = (typeof SCULPTURE_STEPS)[number];

/** What every part has: its day, its step, its own short line across the surface, and how high it stands (0–1). */
type PartBase = { day: number; step: SculptureStep; path: readonly SpherePoint[]; height: number };

/** One corner of a jagged piece's outline: which way from its middle (radians), and how far out (0–1). */
type ShardCorner = { angle: number; reach: number };
/**
 * Devotion: raised, jagged pieces — an uneven outline of corners round where
 * it starts, drawn out along its line by `stretch`, and stepped up in
 * `tiers`, each a plateau inside the one below.
 */
type ShardPart = PartBase & {
  kind: "shard";
  radius: number;
  corners: ShardCorner[];
  stretch: number;
  tiers: number;
};
/** Scripture: sharp ridges, toothed along their length: `teeth` points, `jag` of its width either side. */
type CrestPart = PartBase & { kind: "crest"; width: number; teeth: number; jag: number };
/** One fold branching off its line: where along it (0–1), which side, its angle off it and its length. */
type FoldBranch = { at: number; side: 1 | -1; angle: number; length: number };
/** Pray: folds and gullies, branching off their sides. */
type FoldPart = PartBase & { kind: "fold"; width: number; branches: FoldBranch[] };
/** The patterns Reflect etches. */
type EtchPattern = "lines" | "hatch" | "cross" | "zigzag";

/** One of the patterns, evenly, from a number 0–1. */
function etchPattern(value: number): EtchPattern {
  const index = Math.floor(value * 4);
  if (index === 0) return "lines";
  if (index === 1) return "hatch";
  return index === 2 ? "cross" : "zigzag";
}
/** Reflect: etched patterns along its line — parallel lines, hatching, cross-hatching or zigzags. */
type EtchPart = PartBase & {
  kind: "etch";
  pattern: EtchPattern;
  lines: number;
  apart: number;
  width: number;
};
/** Quick Check: terraced hills, stepped rings round them as on a map. */
type ContourPart = PartBase & { kind: "contour"; rings: number; apart: number };

export type SculpturePart = ShardPart | CrestPart | FoldPart | EtchPart | ContourPart;

/** A day's parts, by the step that grows them. */
export type SculptureParts = {
  read: ShardPart[];
  scripture: CrestPart[];
  pray: FoldPart[];
  reflect: EtchPart[];
  quickCheck: ContourPart[];
};

/** How many marks a finished plan carries when it's given no other total. */
export const SCULPTURE_MARKS = 50;

/**
 * Each step's share of a plan's marks, shared out across its days — so a
 * plan of one day changes as much as one of seven, in fewer, larger steps.
 * Three quarters of them from the steps every day has (Devotion, Scripture,
 * Pray), so a plan finished without the optional ones is still plainly
 * transformed. (At 50: 12, 13, 12, 6, 7.)
 */
const SHARE: Readonly<Record<SculptureStep, number>> = {
  read: 90,
  scripture: 85,
  pray: 85,
  reflect: 45,
  quickCheck: 45,
};
const SHARES = SCULPTURE_STEPS.map((step) => SHARE[step]);
const SHARE_TOTAL = SHARES.reduce((sum, share) => sum + share, 0);

/** Each step's whole-plan count of `marks`, by its share: whole numbers adding up to exactly `marks`. */
function stepBudget(step: SculptureStep, marks: number): number {
  const index = SCULPTURE_STEPS.indexOf(step);
  const before = SHARES.slice(0, index).reduce((sum, share) => sum + share, 0);
  const upTo = before + SHARE[step];
  return Math.floor((marks * upTo) / SHARE_TOTAL) - Math.floor((marks * before) / SHARE_TOTAL);
}

/**
 * A jagged outline: 7 to 12 corners round a circle, each at an uneven angle
 * and reach, so no two pieces are alike and none is round. The first corner
 * reaches out furthest and the next one is cut well in, so every piece is
 * plainly jagged.
 */
function shardCorners(random: () => number): ShardCorner[] {
  const count = 7 + Math.floor(random() * 6);
  return Array.from({ length: count }, (_, index) => ({
    angle: ((index + between(random, -0.35, 0.35)) / count) * Math.PI * 2,
    reach: index === 0 ? 1 : index === 1 ? between(random, 0.45, 0.6) : between(random, 0.5, 1),
  }));
}

type Made = { random: () => number; size: number; path: SpherePoint[]; height: number };

/**
 * Every step's parts of one day: its share of the step's budget, each part
 * drawn from its own sequence — seeded by the plan, version, day, step and
 * its place among them alone — so no part ever changes as another is grown,
 * whatever order the steps are done in.
 */
export function dayParts(input: {
  planId: string;
  version: number;
  day: number;
  days: number;
  path: readonly SpherePoint[];
  /** How many marks the whole plan carries, finished. */
  marks: number;
}): SculptureParts {
  const { planId, version, day, days, path, marks } = input;
  /** Each of a step's parts for the day, made by `make` from its own sequence, size and line. */
  function grow<Part>(
    step: SculptureStep,
    reach: readonly [number, number],
    make: (made: Made, base: PartBase) => Part,
  ): Part[] {
    return Array.from({ length: dayShare(stepBudget(step, marks), day, days) }, (_, index) => {
      const random = mulberry32(hashString(`${planId}|v${version}|day${day}|${step}|${index}`));
      const size = partSize(random);
      const line = partLine(random, partStart(random, path), size * between(random, ...reach));
      const height = between(random, 0.6, 1) * (0.5 + 0.5 * size);
      return make({ random, size, path: line, height }, { day, step, path: line, height });
    });
  }

  return {
    read: grow("read", [0.1, 0.2], ({ random, size }, base) => ({
      ...base,
      kind: "shard",
      radius: size * between(random, 0.08, 0.16),
      corners: shardCorners(random),
      stretch: between(random, 1, 2.2),
      tiers: 1 + Math.floor(random() * 3),
    })),
    scripture: grow("scripture", [0.4, 0.9], ({ random, size }, base) => ({
      ...base,
      kind: "crest",
      width: size * between(random, 0.03, 0.06),
      teeth: 4 + Math.floor(random() * 8),
      jag: between(random, 0.6, 1.4),
    })),
    pray: grow("pray", [0.3, 0.6], ({ random, size }, base) => ({
      ...base,
      kind: "fold",
      width: size * between(random, 0.03, 0.05),
      branches: Array.from({ length: 1 + Math.floor(random() * 3) }, () => ({
        at: random(),
        side: random() < 0.5 ? -1 : 1,
        angle: between(random, 0.5, 1.2),
        length: size * between(random, 0.12, 0.3),
      })),
    })),
    reflect: grow("reflect", [0.3, 0.7], ({ random }, base) => ({
      ...base,
      kind: "etch",
      pattern: etchPattern(random()),
      lines: Math.round(between(random, 3, 5)),
      apart: between(random, 0.012, 0.02),
      width: between(random, 0.004, 0.007),
    })),
    quickCheck: grow("quickCheck", [0.1, 0.3], ({ random, size }, base) => ({
      ...base,
      kind: "contour",
      rings: Math.round(2 + size * 2 + random()),
      apart: size * between(random, 0.02, 0.035),
    })),
  };
}
