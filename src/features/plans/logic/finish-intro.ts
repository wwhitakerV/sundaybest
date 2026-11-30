import { motion } from "@/theme";

const { burstMs, crossAfterBreakMs, crossFadeMs, turnMs } = motion.planObject;
const { beatMs, spin } = motion.finishIntro;

/** How long Day complete's planet is left alone: its day's markings made, then a beat. */
export const DAY_INTRO_HOLD_MS = spin.growMs + spin.beatMs;

/**
 * How long Plan complete's planet is left alone: its last day's markings
 * made, its turn slowed, its burst and the cross come into view, then a beat.
 */
export const PLAN_INTRO_HOLD_MS =
  spin.growMs + spin.easeMs + burstMs + crossAfterBreakMs + crossFadeMs + beatMs;

/** How many times its own speed Day complete's planet turns while the day's markings are made. */
export const FINALE_SPEED = turnMs / spin.turnMs;
