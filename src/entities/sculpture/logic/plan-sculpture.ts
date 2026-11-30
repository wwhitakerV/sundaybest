import { z } from "zod";

import { crackTurn, shellCracked, shellOpened } from "./sculpture-cracks";
import { inscription, inscriptionAxis, type InscriptionTexts } from "./sculpture-inscription";
import {
  SCULPTURE_STEPS,
  grownParts,
  sculptureRecipe,
  sculptureVersion,
  type SculptureProgress,
  type SculptureStep,
} from "./sculpture-recipe";

/** How much of its room a plan's words fill: as the sculpture gallery starts, where it was tuned. */
const INSCRIPTION_FILL = 0.5;
/** A day's study steps, before its Quick Check: Read, Scripture, Reflect (optional) and Pray. */
const DAY_STEPS = 4;

/**
 * A plan's day, as its planet needs it: the steps finished on it (its Quick
 * Check among them once finished), whether it has a Quick Check, its title,
 * its passages' references, and what was written for it on this phone.
 */
export type PlanSculptureDay = {
  day: number;
  done: readonly SculptureStep[];
  hasQuickCheck: boolean;
  title: string;
  references: readonly string[];
  reflections: readonly string[];
};

/** How a plan's planet looked when it was last seen: what had grown, how far it was done, and whether it had broken open. */
export type PlanPlanetSnapshot = { progress: SculptureProgress; done: number; opened: number };

const snapshotSchema = z.object({
  progress: z.record(z.string().regex(/^\d+$/), z.array(z.enum(SCULPTURE_STEPS))),
  done: z.number().min(0).max(1),
  opened: z.number().min(0).max(1),
});

/** A planet as it was remembered, read back (`PlanPlanetSnapshot`): nothing when it isn't one. */
export function parsePlanPlanetSnapshot(value: unknown): PlanPlanetSnapshot | null {
  const parsed = snapshotSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** What each day has grown by: the steps finished on it. */
export function planSculptureProgress(days: readonly PlanSculptureDay[]): SculptureProgress {
  return Object.fromEntries(days.map((entry) => [entry.day, [...entry.done]]));
}

/**
 * The words cut round a plan, day by day: its passages' references, and its
 * title — or, once something's been written for it, that in the title's place.
 */
export function planInscriptionTexts(days: readonly PlanSculptureDay[]): InscriptionTexts {
  return Object.fromEntries(
    days.map((entry) => {
      const written = entry.reflections.map((line) => line.trim()).filter(Boolean);
      return [
        entry.day,
        written.length > 0
          ? { scripture: entry.references, reflect: written }
          : { scripture: entry.references, pray: entry.title },
      ];
    }),
  );
}

/**
 * How much of a plan is done (0–1): each day an equal part, and each of its
 * steps (its Quick Check too, where it has one) an equal part of that — whole
 * once the plan is finished, as Reflect can be passed over.
 */
export function planDone(days: readonly PlanSculptureDay[], completed: boolean): number {
  if (completed) return 1;
  if (days.length === 0) return 0;
  const shares = days.map(
    (entry) => entry.done.length / (DAY_STEPS + (entry.hasQuickCheck ? 1 : 0)),
  );
  return shares.reduce((sum, share) => sum + share, 0) / days.length;
}

const sameProgress = (a: SculptureProgress, b: SculptureProgress) =>
  JSON.stringify(a) === JSON.stringify(b);

/**
 * A plan's planet, from the plan: what has grown and is written on it, how
 * far its shell has cracked and whether it has broken open, its edge lit as
 * far as it's done — each change since it was last `seen` played from there,
 * and nothing played for a plan never seen. `holdOpen` keeps its shell whole,
 * however far it's done (its last day's finish, before it breaks). `now` is
 * what it shows, to be remembered as seen.
 */
export function planSculpture(input: {
  planId: string;
  createdAt: string;
  lengthDays: number;
  days: readonly PlanSculptureDay[];
  completed: boolean;
  seen?: PlanPlanetSnapshot | null;
  holdOpen?: boolean;
}) {
  const { planId, lengthDays, days, seen } = input;
  const version = sculptureVersion(input.createdAt);
  const recipe = sculptureRecipe({ planId, lengthDays, version });
  const texts = planInscriptionTexts(days);
  const progress = planSculptureProgress(days);
  const done = planDone(days, input.completed);
  const opened = input.holdOpen ? 0 : shellOpened(done);
  const now: PlanPlanetSnapshot = { progress, done, opened };
  const grew = seen && !sameProgress(seen.progress, progress) ? seen.progress : null;
  const written = (from: SculptureProgress) =>
    inscription({ lengthDays, texts, progress: from, fill: INSCRIPTION_FILL });
  // Only what changed has a `From`: what didn't is simply as it is.
  return {
    lit: done,
    ...(seen && seen.done !== done && { litFrom: seen.done }),
    parts: grownParts(recipe, progress),
    ...(grew && { grownFrom: grownParts(recipe, grew), inscribedFrom: written(grew) }),
    inscription: written(progress),
    bandAxis: inscriptionAxis(planId, version),
    crackTurn: crackTurn(planId, version),
    cracked: shellCracked(done, lengthDays),
    ...(seen && seen.done !== done && { crackedFrom: shellCracked(seen.done, lengthDays) }),
    opened,
    ...(seen && seen.opened !== opened && { openedFrom: seen.opened }),
    now,
  };
}

/**
 * How a plan's planet looked just before its latest change — for it to play
 * that change: a finished plan with its shell still whole; otherwise, without
 * the last step finished on its latest day. Nothing for a plan with no step
 * done.
 */
export function planSculptureBefore(input: {
  planId: string;
  createdAt: string;
  lengthDays: number;
  days: readonly PlanSculptureDay[];
  completed: boolean;
}): PlanPlanetSnapshot | null {
  if (input.completed) return { ...planSculpture(input).now, opened: 0 };
  const latest = input.days.reduce<PlanSculptureDay | null>(
    (last, entry) => (entry.done.length > 0 && entry.day > (last?.day ?? 0) ? entry : last),
    null,
  );
  if (!latest) return null;
  const days = input.days.map((entry) =>
    entry === latest ? { ...entry, done: entry.done.slice(0, -1) } : entry,
  );
  return planSculpture({ ...input, days }).now;
}
