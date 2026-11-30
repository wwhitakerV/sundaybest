import type { ApiPlanDetail } from "@/core/api/contracts/plans";
import type { PlanSculptureDay, SculptureStep } from "@/entities/sculpture";

/**
 * A plan's days as its planet needs them (`planSculpture`): the steps
 * finished on each — its Quick Check too, once finished — whether it has a
 * Quick Check, its title, its passages' references, and what was written for
 * it on this phone (`written`, by reflection question; blank when nothing was).
 */
export function planPlanetDays(
  plan: ApiPlanDetail,
  written: (reflectionId: string) => string,
): PlanSculptureDay[] {
  return plan.days.map((day) => {
    const done: SculptureStep[] = [...day.progress.completedSteps];
    if (day.quickCheck?.status === "completed") done.push("quickCheck");
    return {
      day: day.dayNumber,
      done,
      hasQuickCheck: day.quickCheck !== null,
      title: day.reading.title,
      references: day.scriptureReferences.map(({ reference }) => reference),
      reflections: day.reflectionPrompts
        .map(({ id }) => written(id).trim())
        .filter((answer) => answer.length > 0),
    };
  });
}
