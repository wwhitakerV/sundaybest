import { useRouter } from "expo-router";
import { useCallback } from "react";

import { planCompleteHref, type ReopenedFrom } from "@/entities/plan";
import { placePlanHref } from "@/entities/tabs";

/**
 * Opens a plan from Plans or its search, on top of where the reader is: its
 * overview, or for a finished plan its Plan complete, rising over full
 * screen. Once it's up, Plan complete lays the overview under itself
 * (`useLayOverviewUnder`), so its close lands there.
 */
export function useOpenPlan(place: ReopenedFrom) {
  const router = useRouter();
  return useCallback(
    (planId: string, finished: boolean) =>
      router.push(finished ? planCompleteHref(planId, place) : placePlanHref(place, planId)),
    [router, place],
  );
}
