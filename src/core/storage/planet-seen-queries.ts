import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { SESSION_GC_TIME } from "@/core/api/query-options";
import { useCurrentUserQuery } from "@/core/api/reader-queries";
import { getPlanetsSeen, markPlanetSeen } from "./planets-seen";

const NONE: Readonly<Record<string, unknown>> = {};

function seenKey(userId: string | null) {
  return ["local", "planets-seen", userId ?? "no-user"] as const;
}

/** How the phone's remembered planets are read: by a page, or warmed at launch (`LaunchWarmup`). */
export function planetsSeenQueryOptions(userId: string) {
  return {
    queryKey: seenKey(userId),
    queryFn: () => getPlanetsSeen(userId),
    gcTime: SESSION_GC_TIME,
  };
}

/**
 * How this reader last saw each plan's planet on this phone, by plan, as
 * stored — null until the phone has said, so nothing plays before it's
 * known; none when there's no reader to ask for.
 */
export function usePlanetsSeen(): Readonly<Record<string, unknown>> | null {
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  const query = useQuery({
    ...planetsSeenQueryOptions(userId ?? ""),
    queryKey: seenKey(userId),
    enabled: userId !== null,
  });
  if (userId === null) return me.isPending ? null : NONE;
  if (query.isPending) return null;
  return query.data ?? NONE;
}

/**
 * Recording how a plan's planet was just shown: known at once, and kept on
 * the phone — if the phone can't keep it, the change simply plays again.
 */
export function useMarkPlanetSeen(): (planId: string, snapshot: unknown) => void {
  const queryClient = useQueryClient();
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  return useCallback(
    (planId: string, snapshot: unknown) => {
      if (userId === null) return;
      queryClient.setQueryData<Record<string, unknown>>(seenKey(userId), (current) => ({
        ...current,
        [planId]: snapshot,
      }));
      void markPlanetSeen(userId, planId, snapshot, new Date().toISOString()).catch(
        () => undefined,
      );
    },
    [userId, queryClient],
  );
}
