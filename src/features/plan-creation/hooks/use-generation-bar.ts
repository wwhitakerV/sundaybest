import { useEffect, useMemo, useState } from "react";
import { useRouter } from "expo-router";

import {
  useCurrentGenerationsQuery,
  useDismissGenerationMutation,
  usePlanStarts,
  useRetryGenerationMutation,
} from "@/core/api/generation-queries";
import { useCreatePlanMutation } from "@/core/api/plan-queries";
import { NEW_PLAN_HREF } from "@/entities/plan";
import { tabPlanHref, toAppTab } from "@/entities/tabs";
import { useFocusedTab } from "@/hooks/use-focused-tab";
import type { PlanGenerationStatus } from "@/types/domain";
import { toBuild } from "../data/current-builds";
import { MOCK_BUILD_ID, endMockRun, startMockRun, useMockBuild } from "../data/mock-run";
import { getGenerationBar, type GenerationBarView } from "../logic/generation-bar";
import { GENERATION_SHEET_HREF } from "../logic/routes";

/** What the bar's build is building: enough to list its steps. */
type BuildSubject = {
  status: PlanGenerationStatus;
  lengthDays: number;
  quickCheck: boolean;
};

/**
 * The generation bar's view model, shared by the bar and its sheet: the
 * reader's newest build — asked for, building, ready, or failed — and what
 * the reader can do about it. A plan dismissed while it was still being
 * asked for is dismissed on the server as soon as the server has it.
 */
export function useGenerationBar() {
  const router = useRouter();
  const focusedTab = useFocusedTab();
  const current = useCurrentGenerationsQuery();
  const { starts, landed, forget } = usePlanStarts();
  const { mutate: create } = useCreatePlanMutation();
  const { mutate: retryBuild } = useRetryGenerationMutation();
  const { mutate: dismissBuild } = useDismissGenerationMutation();
  const [hiddenStarts, setHiddenStarts] = useState<ReadonlySet<string>>(() => new Set());

  // Development builds: a mock run from the developer menu stands in for the server's builds.
  const mock = useMockBuild();
  const builds = useMemo(
    () => (mock ? [mock] : (current.data ?? []).map(toBuild)),
    [mock, current.data],
  );
  const visibleStarts = mock ? [] : starts.filter((start) => !hiddenStarts.has(start.key));
  const view = getGenerationBar(builds, visibleStarts);

  useEffect(() => {
    for (const start of landed) {
      if (!hiddenStarts.has(start.key)) continue;
      dismissBuild(start.generationId);
      forget(start.key);
    }
  }, [landed, hiddenStarts, dismissBuild, forget]);

  const start = visibleStarts.at(-1);
  const build = view?.id ? builds.find((candidate) => candidate.id === view.id) : undefined;
  const subject: BuildSubject | null = build
    ? { status: build.status, lengthDays: build.lengthDays, quickCheck: build.quickCheck }
    : start
      ? {
          status: "preparing",
          lengthDays: start.request.lengthDays,
          quickCheck: start.request.quickCheckEnabled,
        }
      : null;

  function dismiss() {
    if (!view) return;
    if (view.id === MOCK_BUILD_ID) return endMockRun();
    if (view.id) dismissBuild(view.id);
    else if (view.kind === "failed" && view.startKey) forget(view.startKey);
    else if (start) setHiddenStarts((hidden) => new Set(hidden).add(start.key));
  }

  /** Opens a ready plan — the bar's, or the one its sheet is still showing after the bar let it go. */
  function openShown(shown: GenerationBarView | null) {
    if (shown?.kind !== "ready") return;
    if (shown.id === MOCK_BUILD_ID) return endMockRun();
    // In the tab the bar is showing over: Back returns there, as iOS does.
    router.push(tabPlanHref(toAppTab(focusedTab(), "plans"), shown.planId));
    dismissBuild(shown.id);
  }

  function retry() {
    if (view?.kind !== "failed") return;
    if (view.id === MOCK_BUILD_ID) return startMockRun();
    const failedStart = view.startKey
      ? starts.find((candidate) => candidate.key === view.startKey)
      : undefined;
    if (failedStart) {
      forget(failedStart.key);
      create(failedStart.request);
    } else if (view.id) {
      retryBuild(view.id);
    }
  }

  function chooseAnother() {
    if (view?.id === MOCK_BUILD_ID) endMockRun();
    else if (view?.id) dismissBuild(view.id);
    router.push(NEW_PLAN_HREF);
  }

  return {
    view,
    subject,
    dismiss,
    open: () => openShown(view),
    openShown,
    retry,
    chooseAnother,
    expand: () => router.push(GENERATION_SHEET_HREF),
  };
}
