import { useState } from "react";
import { runOnJS, useAnimatedReaction, type SharedValue } from "react-native-reanimated";

import { savedCount } from "../logic/rise-feel";
import type { RiseGame } from "../logic/rise-rules";

/**
 * How many balloons a live board has saved so far, for its sky (`RiseSky`):
 * read on the board's thread and handed over only when it changes. Never
 * thrown: a board that can't be read keeps the count it had.
 */
export function useSavedCount(game: SharedValue<RiseGame>): number {
  const [saved, setSaved] = useState(0);
  useAnimatedReaction(
    () => {
      try {
        return savedCount(game.get());
      } catch {
        return -1;
      }
    },
    (count, previous) => {
      if (count >= 0 && count !== previous) runOnJS(setSaved)(count);
    },
  );
  return saved;
}
