import { useEffect, useRef } from "react";
import { useLocalSearchParams } from "expo-router";

import { isPracticeDone, parseRiseParams } from "@/entities/rise";
import { opensOnPractice } from "../logic/practice-entry";

/**
 * Arriving to learn RISE — from Home's "How to play", or any time until
 * it's learned (`opensOnPractice`) — the coached practice round starts as
 * soon as the board can (`canStart`): once a visit, never again on it.
 * While it isn't known yet whether it will (`deciding`), the game's own
 * start waits, so it never shows under it.
 */
export function usePracticeEntry(
  practiceSeen: boolean | null,
  resultCount: number | undefined,
  canStart: boolean,
  start: () => void,
) {
  const { intro } = parseRiseParams(useLocalSearchParams());
  const practiceDone = isPracticeDone(practiceSeen, resultCount);
  const opens = opensOnPractice({ intro, practiceDone });
  const started = useRef(false);

  // The arrival, synchronised to the board: started once it's built and its day known.
  useEffect(() => {
    if (!opens || !canStart || started.current) return;
    started.current = true;
    start();
  });

  return { opens, deciding: practiceDone === null && intro === null };
}
