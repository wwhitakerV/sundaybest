/**
 * How far round a planet's edge its red light reaches as a change plays: on
 * from where it was lit before (`litFrom`) to as far as the plan's done
 * (`lit`), as far as the change has grown (`grow`, 0–1) — with the markings.
 */
export function litShown(lit: number, litFrom: number | undefined, grow: number): number {
  "worklet";
  return litFrom === undefined ? lit : litFrom + (lit - litFrom) * grow;
}
