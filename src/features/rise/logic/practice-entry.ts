import type { RiseIntro } from "@/entities/rise";

/**
 * Whether the game opens straight into the practice round: when Home's
 * "How to play" asks for it, and every time until RISE is learned. Not yet
 * known (`practiceDone` null), it waits.
 */
export function opensOnPractice({
  intro,
  practiceDone,
}: {
  intro: RiseIntro | null;
  practiceDone: boolean | null;
}): boolean {
  return intro === "how-to-play" || practiceDone === false;
}
