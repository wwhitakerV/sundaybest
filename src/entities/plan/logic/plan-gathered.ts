/** A plan as far as counting what it gathered needs: each day's passages and Quick Check. */
export type GatheredPlan = {
  days: readonly {
    scriptureReferences: readonly { reference: string; book: string }[];
    quickCheck: { correctCount: number | null; questionCount: number | null } | null;
  }[];
};

/**
 * What a plan gathered, counted as Progress's rows count it — for this plan
 * only: its passages and the books they're in, each once; the reflections
 * written for it on this phone (`notes`); how many Quick Checks were taken
 * (`quickChecks`); and their answers remembered and missed (none, when it
 * asked nothing).
 */
export function planGathered(plan: GatheredPlan, notes: number) {
  const references = plan.days.flatMap((day) => day.scriptureReferences);
  const checks = plan.days.flatMap((day) => (day.quickCheck ? [day.quickCheck] : []));
  const right = checks.reduce((sum, check) => sum + (check.correctCount ?? 0), 0);
  const asked = checks.reduce((sum, check) => sum + (check.questionCount ?? 0), 0);
  return {
    passages: new Set(references.map(({ reference }) => reference)).size,
    books: new Set(references.map(({ book }) => book)).size,
    notes,
    quickChecks: checks.filter((check) => check.correctCount !== null).length,
    quickCheck: asked > 0 ? { right, missed: asked - right } : null,
  };
}
