import { useMemo, useState } from "react";

import { usePlanQuery, usePlansQuery } from "@/core/api/plan-queries";
import { selectionFeedback } from "@/core/haptics/haptics";
import { usePlansOpened } from "@/core/storage/plan-opened-queries";
import { describePlanFeature, shelfPlans, toShelfPlan } from "../logic/plan-feature";
import { useFilmOverProgress } from "./use-film-over-progress";
import { usePlanPlanet } from "./use-plan-planet";
import { useWeekView } from "./use-week-view";

/**
 * Progress's view model: the reader's plans as a shelf (`shelfPlans`), one
 * featured — the one picked, else the one opened last — with how far it's
 * done (`describePlanFeature`) and its own planet (`usePlanPlanet`); and the
 * reader's all-time rows under it. "What you covered" opens over it, round
 * its own planet (`film`, `stage`), the tab bar stepping away while it's
 * open.
 */
export function useProgressView() {
  const week = useWeekView();
  const plansQuery = usePlansQuery();
  const opened = usePlansOpened();
  const [picked, setPicked] = useState<string | null>(null);
  const plans = useMemo(
    () => shelfPlans(plansQuery.data?.plans ?? [], opened),
    [plansQuery.data, opened],
  );
  // The pick holds while its plan's still on the shelf; otherwise the first is featured.
  const featured = plans.find((plan) => plan.id === picked) ?? plans[0] ?? null;
  const planQuery = usePlanQuery(featured?.id ?? "");
  const plan = planQuery.data?.plan ?? null;
  const current = useMemo(() => (plan ? describePlanFeature(plan) : null), [plan]);
  // A plan picked shows the last one until it's here: the card never empties while the next loads.
  const [shown, setShown] = useState(current);
  if (current && current !== shown) setShown(current);
  const feature = current ?? shown;
  // The planet keeps the last plan's too, so it never empties while the next is read.
  const planetNow = usePlanPlanet(plan);
  const [planetShown, setPlanetShown] = useState(planetNow);
  if (planetNow && planetNow !== planetShown) setPlanetShown(planetNow);
  const planet = planetNow ?? planetShown;
  // The film opens only on the plan shown's own planet: never the last one's, kept while it's read.
  const film = useFilmOverProgress(featured?.id ?? null, planetNow);
  const shelf = useMemo(() => plans.map(toShelfPlan), [plans]);

  return {
    loading: week.loading || plansQuery.isPending || (featured !== null && feature === null),
    error: week.error,
    retry: week.retry,
    feature,
    planet,
    /** The plans to pick from — only when there's more than one. */
    shelf: shelf.length > 1 ? shelf : null,
    featuredId: featured?.id ?? null,
    pickPlan: (id: string) => {
      if (id === featured?.id) return;
      selectionFeedback();
      setPicked(id);
    },
    ...film,
    rows: week.rows,
  } as const;
}
