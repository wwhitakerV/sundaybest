import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useCurrentUserQuery } from "@/core/api/reader-queries";
import { getPlanModes, setPlanMode, type PlanMode } from "./plan-modes";

const NONE: Readonly<Record<string, PlanMode>> = {};

function modesKey(userId: string | null) {
  return ["local", "plan-modes", userId ?? "no-user"] as const;
}

/** The mode this reader picked for each plan on this phone, by plan — none until the phone's said. */
export function usePlanModes(): Readonly<Record<string, PlanMode>> {
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  const query = useQuery({
    queryKey: modesKey(userId),
    queryFn: () => getPlanModes(userId!),
    enabled: userId !== null,
  });
  return query.data ?? NONE;
}

/**
 * Picking a plan's mode: known at once, and kept on the phone — if the
 * phone can't keep it, the plan opens in its default next time.
 */
export function useSetPlanMode(): (planId: string, mode: PlanMode) => void {
  const queryClient = useQueryClient();
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  return useCallback(
    (planId: string, mode: PlanMode) => {
      if (userId === null) return;
      queryClient.setQueryData<Record<string, PlanMode>>(modesKey(userId), (current) => ({
        ...current,
        [planId]: mode,
      }));
      void setPlanMode(userId, planId, mode).catch(() => undefined);
    },
    [userId, queryClient],
  );
}
