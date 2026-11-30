import { hashString } from "@/utils/random/hashString";
import {
  SCULPTURE_MARKS,
  SCULPTURE_STEPS,
  dayParts,
  type SculpturePart,
  type SculptureParts,
  type SculptureStep,
} from "./sculpture-parts";
import { dayStretch, planPath, type SpherePoint } from "./sculpture-path";

export { SCULPTURE_MARKS, SCULPTURE_STEPS };
export type { SculpturePart, SculptureStep };

/** The steps done on each day, by day number (from 1). */
export type SculptureProgress = Readonly<Record<number, readonly SculptureStep[]>>;

/** One day's formation: its stretch of the plan's path, and every step's part of it. */
type SculptureDay = { day: number; path: SpherePoint[]; parts: SculptureParts };

/** A plan's whole sculpture as it will be: every day's formation, whether grown yet or not. */
export type SculptureRecipe = { version: number; days: SculptureDay[] };

/**
 * Each version of how sculptures are made, from the date plans began using
 * it. A plan keeps the version it was made under, so improving how
 * sculptures are made never reshapes one already growing. Newest last.
 */
const VERSIONS = [{ version: 1, from: "2026-01-01T00:00:00.000Z" }] as const;
/** The newest version: what a version this app doesn't know is made as. */
const NEWEST = 1;

/** The version a plan made at `createdAt` (an ISO date-time) is sculpted with; the first, for any older. */
export function sculptureVersion(createdAt: string): number {
  let version: number = VERSIONS[0].version;
  for (const entry of VERSIONS) if (createdAt >= entry.from) version = entry.version;
  return version;
}

/**
 * A plan's whole sculpture, from its id, length and version alone: one path
 * round the sphere, each day the next stretch of it, each step a part of
 * that day's formation. The same input always makes exactly the same
 * sculpture. A version this app doesn't know is made as its newest.
 */
export function sculptureRecipe(input: {
  planId: string;
  lengthDays: number;
  version: number;
  /** How many marks the finished plan carries (`SCULPTURE_MARKS` when not given). */
  marks?: number;
}): SculptureRecipe {
  const { planId, lengthDays, marks = SCULPTURE_MARKS } = input;
  const version = VERSIONS.some((entry: { version: number }) => entry.version === input.version)
    ? input.version
    : NEWEST;
  const days = Math.max(1, Math.round(lengthDays));
  const path = planPath(hashString(`${planId}|v${version}|path`));
  return {
    version,
    days: Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const stretch = dayStretch(path, day, days);
      return {
        day,
        path: stretch,
        parts: dayParts({ planId, version, day, days, path: stretch, marks }),
      };
    }),
  };
}

/**
 * The parts grown so far: each step done on a day of the plan, in day and
 * step order — so the same steps make the same sculpture, whatever order
 * they were done in. Days past the plan's end and steps it doesn't know are
 * left out.
 */
export function grownParts(recipe: SculptureRecipe, progress: SculptureProgress): SculpturePart[] {
  return recipe.days.flatMap((day) => {
    const done = progress[day.day] ?? [];
    return SCULPTURE_STEPS.filter((step) => done.includes(step)).flatMap(
      (step): SculpturePart[] => day.parts[step],
    );
  });
}
