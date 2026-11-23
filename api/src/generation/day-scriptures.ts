import type { GeneratedPlan } from "./schema.js";
import type { ScriptureRange } from "./scripture.js";

type ReadPassage = ScriptureRange & { reference: string };

/**
 * The other passages a day reads beside its own, in order (ADR 0052): the
 * sermon's other citations in the day's part, each with its verses — never
 * the day's own passage again, never one twice.
 */
export function readAlongside(day: Pick<GeneratedPlan["days"][number], "scripture" | "journey">): ReadPassage[] {
  const read = new Map<string, ReadPassage>();
  for (const passage of day.journey?.alsoReferenced ?? []) {
    if (passage.verseStart === null || passage.verseEnd === null || passage.reference === day.scripture.reference) continue;
    read.set(passage.reference, { ...passage, verseStart: passage.verseStart, verseEnd: passage.verseEnd });
  }
  return [...read.values()];
}
