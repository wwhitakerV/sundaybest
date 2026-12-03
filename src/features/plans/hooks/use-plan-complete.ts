import { useLocalSearchParams, useRouter } from "expo-router";

import { parsePlanParams, parseReopenedFrom, planPageHref, type PlanPage } from "@/entities/plan";
import { usePlanQuery } from "@/core/api/plan-queries";
import { useModalSession } from "@/hooks/use-modal-session";
import { useReflectionAnswerCount } from "@/core/storage/reflection-answer-queries";
import {
  describePlanFeature,
  describeQuickCheck,
  describeWord,
  describeWords,
  usePlanPlanet,
} from "@/features/progress";
import { planGathered } from "../logic/plan-complete-rows";
import { useConfirmResetPlan } from "./use-confirm-reset-plan";
import { useLayOverviewUnder } from "./use-lay-overview-under";
import { usePageUp } from "./use-page-up";

/**
 * Plan complete, laid out as Progress is: the plan's title and church, its
 * planet breaking open (`usePlanPlanet`, from how its last day left it), and
 * what it gathered on Progress's rows — the reflections counted from this
 * phone only. Reset plan asks first, then takes the plan back to its start
 * and closes onto where it was opened (its overview, from Plans).
 */
export function usePlanComplete() {
  const router = useRouter();
  const session = useModalSession();
  const resets = useConfirmResetPlan();

  const params = useLocalSearchParams();
  const planId = parsePlanParams(params)?.planId ?? "";
  // Reopened from a list: once it's up, its overview is laid under it, for its close to land on.
  useLayOverviewUnder(planId, parseReopenedFrom(params));

  const planQuery = usePlanQuery(planId);
  // Seen before, its words still come in once the page is fully up.
  const up = usePageUp();

  const plan = planQuery.data?.plan ?? null;

  const reflectionIds =
    plan?.days.flatMap((day) => day.reflectionPrompts.map(({ id }) => id)) ?? [];

  const notesQuery = useReflectionAnswerCount(reflectionIds);
  // Its last day and burst play the first time it's ever opened; after that it's shown open.
  const planet = usePlanPlanet(plan, { firstTime: "lastDay" });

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
      up,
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
    up,
    // Asked first; closes onto where it was opened once it's done.
    reset: () => resets.confirm(plan.id, close),
    // Sharing the finished planet is to come: until it's built, Share does nothing.
    share: () => undefined,
  } as const;
}
