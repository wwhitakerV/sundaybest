import { useState } from "react";
import { runOnJS, useAnimatedReaction, type SharedValue } from "react-native-reanimated";

import { motion } from "@/theme";
import { sceneAt } from "../logic/film-timeline";

/**
 * The last scene whose colour has finished blooming, `time` into the film:
 * the film builds the scenes round it (`sceneBuilt`) only once it's
 * settled, never mid-bloom.
 */
export function useSettledScene(time: SharedValue<number>, starts: readonly number[]): number {
  const [settled, setSettled] = useState(0);
  useAnimatedReaction(
    () => sceneAt(time.get() - motion.film.washMs, starts),
    (now, before) => {
      if (now !== before) runOnJS(setSettled)(now);
    },
    [starts],
  );
  return settled;
}
