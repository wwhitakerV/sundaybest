import { FORMATION_PAPER } from "@/theme";

/** The shadow tint each finish multiplies into the page (`FORMATION_PAPER`). */
export const TINTS = {
  ceramic: FORMATION_PAPER.shadow,
  stone: FORMATION_PAPER.shadowStone,
  red: FORMATION_PAPER.shadowRed,
} as const;
