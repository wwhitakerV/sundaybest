import type { ApiPlanDetail } from "@/core/api/contracts/plans";
import {
  parsePlanPlanetSnapshot,
  planSculpture,
  type PlanPlanetSnapshot,
  type PlanSculptureDay,
} from "@/entities/sculpture";

type PlayInput = {
  plan: ApiPlanDetail;
  days: readonly PlanSculptureDay[];
  /** How it was last seen, as stored: unchecked. */
  seen: unknown;
  newDay: number | undefined;
  firstTime: "rest" | "lastDay";
  holdOpen: boolean;
};

/**
 * What a plan's planet plays from as it's first shown on a visit: before a
 * day just finished, the whole day (`newDay`); else how it was last seen —
 * unless that's ahead of where it stands (it was reset), when it rests; else,
 * never seen, it rests, or plays from before its last day (`lastDay`). Null:
 * at rest, nothing played.
 */
export function playFrom(input: PlayInput): PlanPlanetSnapshot | null {
  const { plan, days, newDay, firstTime, holdOpen } = input;
  const base = {
    planId: plan.id,
    createdAt: plan.createdAt,
    lengthDays: plan.lengthDays,
    days,
    completed: plan.status === "completed",
    holdOpen,
  };
  const before = (day: number) =>
    planSculpture({
      ...base,
      days: days.map((entry) => (entry.day === day ? { ...entry, done: [] } : entry)),
      completed: false,
    }).now;

  if (newDay !== undefined) return before(newDay);
  const seen = parsePlanPlanetSnapshot(input.seen);
  if (seen) return seen.done > planSculpture(base).now.done ? null : seen;
  return firstTime === "lastDay" ? before(plan.lengthDays) : null;
}
