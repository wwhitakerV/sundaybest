import type { ApiRecalledQuickCheck } from "@/core/api/contracts";

/** A day's finished Quick Check, as the page opens it. */
export type TakenDay = { quizId: string };

/** A plan's taken days, by number, each with its Quick Check. */
export function takenDays(
  quickChecks: readonly ApiRecalledQuickCheck[],
  planId: string,
): ReadonlyMap<number, TakenDay> {
  return new Map(
    quickChecks
      .filter((quickCheck) => quickCheck.planId === planId)
      .map((quickCheck) => [quickCheck.dayNumber, { quizId: quickCheck.quizId }] as const),
  );
}

/** The picked day's heading: its number and passage as the section's label, over its title. */
export function describeDayHead(day: { dayNumber: number; title: string; reference: string }) {
  return { label: `DAY ${day.dayNumber} · ${day.reference.toUpperCase()}`, title: day.title };
}

/** Where the picked day stands: finished, being taken again, or never taken. */
export type DayStanding = "finished" | "partway" | "untaken";

/** The dock's one button: the day taken again, gone on with, or — never taken — its study opened. */
export function dockAction(standing: DayStanding, dayNumber: number) {
  if (standing === "finished") {
    return { kind: "retake", label: `Retake Day ${dayNumber}` } as const;
  }
  if (standing === "partway") {
    return { kind: "continue", label: `Continue Day ${dayNumber}` } as const;
  }
  return { kind: "open", label: `Open Day ${dayNumber}` } as const;
}
