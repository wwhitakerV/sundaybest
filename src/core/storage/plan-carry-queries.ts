import { useCallback } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";

import { useCurrentUserQuery } from "@/core/api/reader-queries";
import { getPlanCarry, keepPlanCarry } from "./plan-carries";

const NONE: readonly string[] = [];

/** Every plan's carry on the phone, under one root: cleared together when a plan's reset. */
export const LOCAL_CARRIES = ["local", "plan-carries"] as const;

function carryKey(userId: string | null, planId: string) {
  return [...LOCAL_CARRIES, userId ?? "no-user", planId] as const;
}

/** A plan's carry as the phone keeps it: read at launch (`LaunchWarmup`), so its story never waits. */
export function planCarryQueryOptions(userId: string, planId: string) {
  return queryOptions({
    queryKey: carryKey(userId, planId),
    queryFn: () => getPlanCarry(userId, planId),
  });
}

/**
 * What this reader said they'd carry from a plan, kept on this phone — none
 * until they've said; `ready` once the phone has been read. `keep` shows the
 * new picks at once and keeps them; if the phone can't, they're simply
 * asked for again next time.
 */
export function usePlanCarry(planId: string) {
  const queryClient = useQueryClient();
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  const query = useQuery({
    ...planCarryQueryOptions(userId ?? "", planId),
    enabled: userId !== null && planId !== "",
  });
  const keep = useCallback(
    (picks: readonly string[]) => {
      if (userId === null) return;
      queryClient.setQueryData(carryKey(userId, planId), [...picks]);
      void keepPlanCarry(userId, planId, picks, new Date().toISOString()).catch(() => undefined);
    },
    [userId, planId, queryClient],
  );
  const ready = userId === null ? !me.isPending : !query.isPending;
  return { picks: query.data ?? NONE, ready, keep };
}
