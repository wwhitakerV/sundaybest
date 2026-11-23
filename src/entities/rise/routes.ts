import { z } from "zod";

/**
 * The route into RISE, built in one place. Pure: it describes where to go —
 * navigating is the caller's. A literal pathname keeps it assignable to Expo
 * Router's typed `Href` without importing the router here.
 */

/** What the game can open on before it starts: the practice round (Home's "How to play"). */
export type RiseIntro = "how-to-play";

/** RISE, opening on `intro` when there's one (Home's "How to play"). */
export function riseHref(intro?: RiseIntro) {
  return { pathname: "/rise", params: intro ? { intro } : {} } as const;
}

const riseParamsSchema = z.object({ intro: z.literal("how-to-play").optional() }).catch({});

/** The game's route params, parsed: how it opens — never trusted as they come. */
export function parseRiseParams(params: unknown): { intro: RiseIntro | null } {
  const parsed = riseParamsSchema.safeParse(params ?? {});
  return { intro: parsed.success ? (parsed.data.intro ?? null) : null };
}
