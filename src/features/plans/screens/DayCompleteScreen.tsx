import { useState } from "react";

import { DayCompletePage } from "../components/DayCompletePage";
import { ReplayControl } from "../components/ReplayControl";
import { StudyNotFound } from "../components/StudyNotFound";
import { useDayComplete } from "../hooks/use-day-complete";

/** Development builds only: the control that plays the page's opening again. */
const REPLAYABLE = __DEV__;

/**
 * A day's one finish page (`DayCompletePage`): it opens on the plan's planet
 * alone while the day's markings are made, then settles, the day in review
 * waiting below. Done slides the study away, back to where it was started,
 * or goes on to Plan complete. While developing, Replay plays it all again
 * from the start.
 */
export function DayCompleteScreen() {
  const view = useDayComplete();
  // Each replay is a fresh page: its opening, scroll and dock all start over.
  const [take, setTake] = useState(0);

  if (!view.found && !view.loading) {
    return (
      <StudyNotFound testID="day-complete-not-found" error={view.error} onRetry={view.retry} />
    );
  }

  return (
    <>
      <DayCompletePage key={take} view={view} />
      {REPLAYABLE && view.found && (
        <ReplayControl testID="day-complete-replay" onReplay={() => setTake((now) => now + 1)} />
      )}
    </>
  );
}
