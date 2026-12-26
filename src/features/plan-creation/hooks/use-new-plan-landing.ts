import { useMemo } from "react";

import { useDiscoverQuery } from "@/core/api/discover-queries";
import { usePlansQuery } from "@/core/api/plan-queries";
import { useRecentSearches } from "@/core/storage/recent-search-queries";
import { toSermonSearchResult, type SermonSearchResult } from "../data/search-sermons";
import { arrangeShelves, type Shelves } from "../logic/arrange-shelves";
import { forYou } from "../logic/for-you";
import { rememberSearch } from "../logic/recent-searches";

/** New Plan's gallery in its shelves: on its way, there, or not to be had (then left out). */
type Gallery =
  | { status: "loading" }
  | { status: "ready"; shelves: Shelves<SermonSearchResult> }
  | { status: "unavailable" };

export type NewPlanLanding = {
  /** The reader's recent searches on this phone, newest first. */
  recent: readonly string[];
  /** What several people are searching this week. */
  trending: readonly string[];
  gallery: Gallery;
  clearRecent: () => void;
  /** Keeps a search among the recent ones. */
  remember: (query: string) => void;
};

const NONE: readonly string[] = [];

/**
 * New Plan's landing (ADR 0061): recent searches from the phone; trending
 * searches and the gallery from the server, warmed at launch so they're there
 * as Plus opens; and For you, worked out here from the reader's own plans and
 * searches. If the server can't say, the gallery is simply left out.
 */
export function useNewPlanLanding(): NewPlanLanding {
  const discover = useDiscoverQuery();
  const recent = useRecentSearches();
  const plans = usePlansQuery().data?.plans;

  const gallery = useMemo<Gallery>(() => {
    if (!discover.data) return discover.isError ? { status: "unavailable" } : { status: "loading" };
    const sermons = discover.data.sermons.map(toSermonSearchResult);
    const own = (plans ?? []).filter((plan) => !plan.isSample).map((plan) => plan.sermon);
    const mine = forYou({
      library: sermons,
      churches: own.flatMap((sermon) => sermon.church ?? []),
      searches: recent.terms,
      usedIds: own.map((sermon) => sermon.id),
    });
    return {
      status: "ready",
      shelves: arrangeShelves({ sermons, popularIds: discover.data.popular, forYou: mine }),
    };
  }, [discover.data, discover.isError, plans, recent.terms]);

  return {
    recent: recent.terms,
    trending: discover.data?.trending ?? NONE,
    gallery,
    clearRecent: () => recent.keep(NONE),
    remember: (query) => {
      const next = rememberSearch(recent.terms, query);
      if (next !== recent.terms) recent.keep(next);
    },
  };
}
