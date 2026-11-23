import type { ApiStudyDay } from "./contracts";

/**
 * Whether a study day may be kept on the phone: only when the licence allows
 * it for the day's passage and for every verse its stages show.
 */
export function studyDayCacheable(envelope: { day: ApiStudyDay }): boolean {
  return envelope.day.scripture.cacheAllowed && envelope.day.stageVerses.every((passage) => passage.cacheAllowed);
}
