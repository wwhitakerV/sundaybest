import { useLocalSearchParams, useRouter } from "expo-router";

import { NEW_PLAN_HREF, parsePlanParams, planPageHref, type PlanPage } from "@/entities/plan";
import { usePlanQuery } from "@/core/api/plan-queries";
import { useModalSession } from "@/hooks/use-modal-session";
import { tapFeedback } from "@/core/haptics/haptics";
import { useReflectionAnswerCount } from "@/core/storage/reflection-answer-queries";
import {
  describePlanFeature,
  describeQuickCheck,
  describeWord,
  describeWords,
  usePlanPlanet,
} from "@/features/progress";
import { planGathered } from "../logic/plan-complete-rows";

/**
 * Plan complete, laid out as Progress is: the plan's title and church, its
 * planet breaking open (`usePlanPlanet`, from how its last day left it), and
 * what it gathered on Progress's rows — the reflections counted from this
 * phone only.
 */
export function usePlanComplete(replay = 0) {
  const router = useRouter();
  const session = useModalSession();

  const planId = parsePlanParams(useLocalSearchParams())?.planId ?? "";

  const planQuery = usePlanQuery(planId);

  const plan = planQuery.data?.plan ?? null;

  const reflectionIds =
    plan?.days.flatMap((day) => day.reflectionPrompts.map(({ id }) => id)) ?? [];

  const notesQuery = useReflectionAnswerCount(reflectionIds);
  // Its last day and burst play the first time it's ever opened; after that it's shown open.
  const planet = usePlanPlanet(plan, { firstTime: "lastDay", replay });

  const loading = planQuery.isPending || notesQuery.isPending;

  // Back to where the study was started, in one slide down, as iOS returns from a modal.
  const close = () => session.exit();

  if (!plan || notesQuery.data === undefined) {
    return {
      found: false,
      loading,

      error: planQuery.error ?? notesQuery.error,

      retry: async () => {
        await Promise.all([planQuery.refetch(), notesQuery.refetch()]);
      },

      close,
    } as const;
  }

  const gathered = planGathered(plan, notesQuery.data);
  const feature = describePlanFeature(plan);
  const open = (page: PlanPage) => () => router.push(planPageHref(plan.id, page));

  return {
    found: true,
    loading: false,
    title: feature.title,
    church: feature.church,
    planet,
    /** What the plan gathered, on Progress's rows, each opening its page for this plan over Plan complete. */
    rows: {
      word: describeWord(gathered.passages, gathered.books),
      words: describeWords(gathered.notes),
      quickCheck: gathered.quickCheck
        ? describeQuickCheck(gathered.quickCheck.right, gathered.quickCheck.missed)
        : null,
      onOpenWord: open("word"),
      onOpenWords: open("words"),
      onOpenQuickCheck: open("recall"),
    },
    close,
    addSermon: () => {
      tapFeedback();
      // Over Plan complete, in one movement; leaving New Plan takes the study with it.
      router.push(NEW_PLAN_HREF);
    },
    // Sharing the finished planet is to come: until it's built, Share does nothing.
    share: () => undefined,
  } as const;
}
