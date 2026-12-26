import { useCallback, useMemo, useState } from "react";

import { isApiError } from "@/core/api/api-error";
import { usePlanQuery } from "@/core/api/plan-queries";
import { beatFeedback, selectionFeedback } from "@/core/haptics/haptics";
import { usePlanCarry } from "@/core/storage/plan-carry-queries";
import { useReflectionAnswers } from "@/core/storage/reflection-answer-queries";
import { sampleStory } from "../data/sample-story";
import { buildFilm } from "../logic/film";
import { filmTimeline } from "../logic/film-timeline";

/** The server's answers that a plan isn't there for this reader: said plainly, never retried. */
const MISSING = new Set(["NOT_FOUND", "FORBIDDEN", "PLAN_NOT_READY"]);

/** Between answers, joined: a character no answer is typed with. */
const BETWEEN = "\u0000";

/**
 * "What you covered"'s view model, open over Progress: the plan's film
 * (`buildFilm`) and when each scene starts (`filmTimeline`), the scene on
 * screen — each arrival marked with a beat — what the reader said they'd
 * carry (kept on the phone with `keep`, each change of pick a selection
 * haptic with `onPick`), and the way out. Told with the
 * plan's own story (written once it was ready); without one, development
 * builds tell it with a sample, and say so (`sample`), and a build for
 * readers tells what the plan holds. A plan that
 * couldn't be reached offers to try again. Closed, it's back on Progress (`close`).
 */
export function useWhatYouCovered(input: { planId: string; close: () => void }) {
  const { planId, close } = input;
  const planQuery = usePlanQuery(planId);
  const plan = planQuery.data?.plan ?? null;
  const promptIds = useMemo(
    () => plan?.days.flatMap((day) => day.reflectionPrompts.map(({ id }) => id)) ?? [],
    [plan],
  );
  const answers = useReflectionAnswers(promptIds);
  // What was written, as one text: the film's built again only when it changes.
  const written = promptIds.map((id) => answers.answerFor(id)).join(BETWEEN);
  const writtenFor = useMemo(() => {
    const texts = written.split(BETWEEN);
    const byId = new Map(promptIds.map((id, index) => [id, texts.at(index) ?? ""]));
    return (id: string) => byId.get(id) ?? "";
  }, [written, promptIds]);
  const carry = usePlanCarry(planId);
  const [scene, setScene] = useState(0);
  // Its own story once one's written; the sample in development builds until then, and said so.
  const sample = __DEV__ && plan !== null && plan.story === null;

  const film = useMemo(() => {
    if (!plan || answers.loading || !carry.ready) return null;
    const story = plan.story ?? (sample ? sampleStory(plan.lengthDays) : null);
    return buildFilm({ plan, story, written: writtenFor, picked: carry.picks });
  }, [plan, answers.loading, carry.ready, carry.picks, writtenFor, sample]);
  const timeline = useMemo(() => (film ? filmTimeline(film) : null), [film]);

  const onScene = useCallback((next: number) => {
    setScene(next);
    beatFeedback();
  }, []);

  if (!film || !timeline) {
    return {
      found: false,
      // Told no plan, there's nothing to wait for.
      loading: planId !== "" && (planQuery.isPending || answers.loading || !carry.ready),
      // Only a failure to reach the server is worth trying again; the rest are answers.
      unreachable:
        planQuery.isError && !(isApiError(planQuery.error) && MISSING.has(planQuery.error.code)),
      retry: () => void planQuery.refetch(),
      close,
    } as const;
  }
  return {
    found: true,
    loading: false,
    film,
    timeline,
    scene,
    sample,
    onScene,
    onPick: selectionFeedback,
    keep: carry.keep,
    close,
  } as const;
}
