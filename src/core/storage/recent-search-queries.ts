import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { SESSION_GC_TIME } from "@/core/api/query-options";
import { useCurrentUserQuery } from "@/core/api/reader-queries";
import { getRecentSearches, keepRecentSearches } from "./recent-searches";

const NONE: readonly string[] = [];

function recentKey(userId: string | null) {
  return ["local", "recent-sermon-searches", userId ?? "no-user"] as const;
}

/**
 * New Plan's recent searches on this phone, newest first — none until the
 * phone's said — and how to keep a new list of them. Known at once, and kept
 * on the phone; if the phone can't keep them, they simply last the session.
 */
export function useRecentSearches(): {
  terms: readonly string[];
  keep: (terms: readonly string[]) => void;
} {
  const queryClient = useQueryClient();
  const me = useCurrentUserQuery();
  const userId = me.data?.user.id ?? null;
  const query = useQuery({
    queryKey: recentKey(userId),
    queryFn: () => getRecentSearches(userId ?? ""),
    gcTime: SESSION_GC_TIME,
    enabled: userId !== null,
  });
  const keep = useCallback(
    (terms: readonly string[]) => {
      if (userId === null) return;
      queryClient.setQueryData<readonly string[]>(recentKey(userId), terms);
      void keepRecentSearches(userId, terms, new Date().toISOString()).catch(() => undefined);
    },
    [userId, queryClient],
  );
  return { terms: query.data ?? NONE, keep };
}
