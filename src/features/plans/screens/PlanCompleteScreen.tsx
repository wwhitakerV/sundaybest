import { useState } from "react";

import { PlanCompletePage } from "../components/PlanCompletePage";
import { ReplayControl } from "../components/ReplayControl";
import { StudyNotFound } from "../components/StudyNotFound";
import { usePlanComplete } from "../hooks/use-plan-complete";

/** Development builds only: the control that plays the page's opening again. */
const REPLAYABLE = __DEV__;

/**
 * A finished plan's page (`PlanCompletePage`): reached straight from its
 * last day, or by opening a finished plan, over its overview. The first time
 * it plays the last day and the burst; after that it's simply there. While
 * developing, Replay plays it all again from the start.
 */
export function PlanCompleteScreen() {
  // Each replay is a fresh page, its planet played as if never seen.
  const [take, setTake] = useState(0);
  const view = usePlanComplete(take);

  if (!view.found && !view.loading) {
    return (
      <StudyNotFound testID="plan-complete-not-found" error={view.error} onRetry={view.retry} />
    );
  }

  return (
    <>
      <PlanCompletePage key={take} view={view} />
      {REPLAYABLE && view.found && (
        <ReplayControl
          testID="plan-complete-replay"
          placement="centre"
          onReplay={() => setTake((now) => now + 1)}
        />
      )}
    </>
  );
}
