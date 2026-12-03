import { PlanCompletePage } from "../components/PlanCompletePage";
import { StudyNotFound } from "../components/StudyNotFound";
import { usePlanComplete } from "../hooks/use-plan-complete";

/**
 * A finished plan's page (`PlanCompletePage`): reached straight from its
 * last day, or by opening a finished plan, over its overview. The first time
 * it plays the last day and the burst; after that it's simply there.
 */
export function PlanCompleteScreen() {
  const view = usePlanComplete();

  if (!view.found && !view.loading) {
    return (
      <StudyNotFound testID="plan-complete-not-found" error={view.error} onRetry={view.retry} />
    );
  }

  return <PlanCompletePage view={view} />;
}
