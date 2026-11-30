import type { ApiPlanDetail } from "@/core/api/contracts/plans";

/**
 * What a finished plan gathered, counted as Progress's rows count it — for
 * this plan only: its passages and the books they're in, the reflections
 * written for it on this phone (`notes`), and its Quick Checks' answers
 * remembered and missed (none, when it had no Quick Check).
 */
export function planGathered(plan: ApiPlanDetail, notes: number) {
  const references = plan.days.flatMap((day) => day.scriptureReferences);
  const checks = plan.days.flatMap((day) => (day.quickCheck ? [day.quickCheck] : []));
  const right = checks.reduce((sum, check) => sum + (check.correctCount ?? 0), 0);
  const asked = checks.reduce((sum, check) => sum + (check.questionCount ?? 0), 0);
  return {
    passages: new Set(references.map(({ reference }) => reference)).size,
    books: new Set(references.map(({ book }) => book)).size,
    notes,
    quickCheck: asked > 0 ? { right, missed: asked - right } : null,
  };
}
