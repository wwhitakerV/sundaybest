import { hashString } from "@/utils/random/hashString";
import { mulberry32 } from "@/utils/random/mulberry32";

/**
 * How a plan's shell cracks: every plan shares one crack pattern, turned its
 * own way — started `around` a share of a turn round the ball, `mirror`ed
 * left to right and `flip`ped top to bottom (each 1 or −1) — so no two plans
 * break alike. The same every time for the same plan.
 */
export function crackTurn(
  planId: string,
  version: number,
): { around: number; mirror: 1 | -1; flip: 1 | -1 } {
  const random = mulberry32(hashString(`${planId}|v${version}|cracks`));
  return {
    around: random(),
    mirror: random() < 0.5 ? -1 : 1,
    flip: random() < 0.5 ? -1 : 1,
  };
}

/**
 * Whether a plan's shell has broken open (1) or still holds (0), from how far
 * it's done (`done`, 0–1): whole through every step, its last day too, and
 * broken open only once the plan's last step is done — the moment it's
 * finished, never before.
 */
export function shellOpened(done: number): number {
  return done >= 1 ? 1 : 0;
}

/**
 * Where the crack map's breaking seams begin in its order of opening (0–1):
 * every crack of the art opens before it, the seams that split the shell
 * into its pieces after (`scripts/cracks/build.mjs` bakes them so).
 */
export const SEAMS_FROM = 0.85;

/**
 * How far a plan's shell has cracked (0–1, as the crack map orders its
 * cracks), from how far it's done (`done`, 0–1) and its length: the art's
 * cracks from the very first step — quickest at the start, so the first
 * steps already show plainly — every one open by the last day; then, across
 * the last day, the breaking seams, ready for the shell to break apart when
 * the plan's done (`shellOpened`). A plan of one day cracks across its steps. Only ever
 * cracks further as more is done.
 */
export function shellCracked(done: number, lengthDays: number): number {
  const days = Math.max(1, Math.round(lengthDays));
  const at = Math.min(1, Math.max(0, done));
  const lastDay = (days - 1) / days;
  // A plan of one day has no days before its last: every crack across its steps.
  if (days === 1) return at;
  if (at >= lastDay) return SEAMS_FROM + ((1 - SEAMS_FROM) * (at - lastDay)) / (1 - lastDay);
  const through = at / lastDay;
  return SEAMS_FROM * (1 - (1 - through) ** 4);
}
