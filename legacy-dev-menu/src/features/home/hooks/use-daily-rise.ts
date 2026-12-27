import { useState } from "react";
import { useWindowDimensions } from "react-native";
import { useIsFocused, useRouter } from "expo-router";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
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
  useRiseAutoplay,
} from "@/entities/rise";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { riseCardAction } from "../logic/rise-card-action";
import { useGameMode } from "./use-game-mode";
import { useRiseCard } from "./use-rise-card";

/** The preview's height: as tall as it's wide — room for balloons to rise, and for the saved to drift above the line. */
const PREVIEW_SHARE = 1;

/**
 * Home's Daily game section: today's number; today's score, once played;
 * and, as the developer menu has it (`useGameMode`), the game card — RISE's
 * key art and one button (`riseCardAction`): How to play until the practice
 * round's done (or a real day's been played), then Play today's six — or
 * RISE's live preview playing its demo pairs, only while it's `shown` and
 * Home's in view, never under Reduce Motion.
 */
export function useDailyRise(shown: boolean) {
  const router = useRouter();
  const isFocused = useIsFocused();
  const reduceMotion = useReduceMotion();
  const { width: windowWidth } = useWindowDimensions();
  const [day] = useState(() => riseDayNumber(Date.now()));
  const { results } = useGameResults("rise");
  const played = results?.find((result) => result.daily === day) ?? null;
  const width = windowWidth - PAGE_INSET * 2;
  const height = Math.round(width * PREVIEW_SHARE);
  const mode = useGameMode();
  const playing = shown && isFocused && !reduceMotion;
  const { game, question } = useRiseAutoplay(width, height, mode === "live" && playing);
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
    mode,
    card,
    action,
    /** The card's button, and the card itself: How to play until it's learned, else the game. */
    onCardPress: () => open(action.kind === "how-to-play" ? "how-to-play" : undefined),
    onHowToPlay: () => open("how-to-play"),
    day: formatRiseDay(day),
    game,
    /** The demo pair's question, on its line as the game shows it — none between pairs. */
    question,
    width,
    height,
    /** Today's score and time to spare, for the card's words, once played. */
    result: played
      ? {
          headline: `Today: ${played.saved ?? 0} of 6`,
          meta: `${formatSpare(played.survivedMs)} TO SPARE · NEW SIX TOMORROW`,
        }
      : null,
    /** Today's score and time to spare, in a line, once played. */
    played: played
      ? `Today ${played.saved ?? 0} of 6, ${formatSpare(played.survivedMs)} to spare. A new six tomorrow.`
      : null,
    /** The preview's board failed on the UI thread: it stops, and says so — never silently. */
    onBoardError: (where: string, message: string) =>
      logger.error("RISE preview: the board failed", { where, message }),
    onOpen: () => open(),
  };
}
