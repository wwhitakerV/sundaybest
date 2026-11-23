/**
 * How each day's interactive stages are written: "single", one request for the
 * whole day (prompts/interactive-prompt.ts), or "masterplan", a voice profile
 * per sermon, a masterplan per day, then each stage on its own. The worker
 * uses this; a test may ask for either.
 */
export type InteractiveWriter = "single" | "masterplan";
export const INTERACTIVE_WRITER: InteractiveWriter = "masterplan";
