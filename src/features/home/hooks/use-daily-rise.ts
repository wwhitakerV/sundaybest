import { useState } from "react";
import { useRouter } from "expo-router";

import { tapFeedback } from "@/core/haptics/haptics";
import { logger } from "@/core/monitoring/logger";
import { useGameResults } from "@/core/storage/game-result-queries";
import { useSeenMoment } from "@/core/storage/moment-seen-queries";
import {
  formatRiseDay,
  formatSpare,
  isPracticeDone,
  riseDayNumber,
  riseHref,
} from "@/entities/rise";
import { riseCardAction } from "../logic/rise-card-action";
import { useRiseCard } from "./use-rise-card";

/**
 * Home's Daily game section: today's number; today's score, once played; and
 * RISE's game card — its key art and one button (`riseCardAction`): How to
 * play until the practice round's done (or a real day's been played), then
 * Play today's six.
 */
export function useDailyRise() {
  const router = useRouter();
  const [day] = useState(() => riseDayNumber(Date.now()));
  const { results } = useGameResults("rise");
  const played = results?.find((result) => result.daily === day) ?? null;
  const card = useRiseCard({ day, detail: played?.detail ?? null });
  // Learned once the practice round's done — or a real day's already been played.
  const practice = useSeenMoment("rise-practice");
  const practiceDone = isPracticeDone(practice.seen, results?.length);
  const action = riseCardAction({ practiceDone, played: played !== null });
  const open = (intro?: "how-to-play") => {
    tapFeedback();
    router.push(riseHref(intro));
  };

  return {
    card,
    action,
    /** The card's button, and the card itself: How to play until it's learned, else the game. */
    onCardPress: () => open(action.kind === "how-to-play" ? "how-to-play" : undefined),
    onHowToPlay: () => open("how-to-play"),
    day: formatRiseDay(day),
    /** Today's score and time to spare, for the card's words, once played. */
    result: played
      ? {
          headline: `Today: ${played.saved ?? 0} of 6`,
          meta: `${formatSpare(played.survivedMs)} TO SPARE · NEW SIX TOMORROW`,
        }
      : null,
    /** The card's board failed on the UI thread: it stops, and says so — never silently. */
    onBoardError: (where: string, message: string) =>
      logger.error("RISE card: the board failed", { where, message }),
  };
}
