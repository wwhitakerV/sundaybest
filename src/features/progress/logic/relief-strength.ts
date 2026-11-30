/**
 * How many marks the relief's channels were tuned to hold at full strength
 * (`RELIEF_CHANNELS`, measured by `relief-headroom.test.ts`): its own
 * reference, whatever a plan's marks are set to.
 */
const TUNED_MARKS = 350;

/**
 * How strongly a plan's marks are drawn on its relief (0–1), from how many
 * it carries finished: full strength at the count it's tuned for or fewer; more, and
 * they overlap more, so each is drawn that much lower — and the planet's
 * shader scales them back up — so a finished plan never reaches the relief's
 * ceiling and cuts its formations flat.
 */
export function reliefStrength(marks: number): number {
  return Math.min(1, TUNED_MARKS / Math.max(1, marks));
}
