import { DayCompletePage } from "../components/DayCompletePage";
import { StudyNotFound } from "../components/StudyNotFound";
import { useDayComplete } from "../hooks/use-day-complete";

/**
 * A day's one finish page (`DayCompletePage`): it opens on the plan's planet
 * alone while the day's markings are made, then settles, the day in review
 * waiting below. Done slides the study away, back to where it was started,
 * or goes on to Plan complete.
 */
export function DayCompleteScreen() {
  const view = useDayComplete();

  if (!view.found && !view.loading) {
    return (
      <StudyNotFound testID="day-complete-not-found" error={view.error} onRetry={view.retry} />
    );
  }

  return <DayCompletePage view={view} />;
}
