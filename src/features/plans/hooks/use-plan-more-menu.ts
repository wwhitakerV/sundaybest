import { useRouter } from "expo-router";

import { PLACE_ROUTES, placePageHref, toPlace, type TabPage } from "@/entities/tabs";
import { useFocusedPlace } from "@/hooks/use-focused-place";
import { getMoreMenuItems, type MoreMenuKey } from "../logic/more-menu";
import { useConfirmResetPlan } from "./use-confirm-reset-plan";

/**
 * What you can do with a plan, from About this plan: set its daily reminder,
 * read how plans are made — each opened over the plan — and reset it,
 * behind a confirmation.
 */
export function usePlanMoreMenu(planId: string) {
  const router = useRouter();
  const resets = useConfirmResetPlan();
  const focusedPlace = useFocusedPlace(PLACE_ROUTES);

  // Over the plan, where it is — its tab, Plans' search, over Weeks — so Back returns to it.
  const openHere = (page: TabPage) =>
    router.push(placePageHref(toPlace(focusedPlace(), "plans"), page));

  const actions: Record<MoreMenuKey, () => void> = {
    reminder: () => openHere("daily-reminder"),
    howMade: () => openHere("how-plans-are-made"),
    // Asked first: it can't be undone.
    reset: () => resets.confirm(planId),
  };

  return getMoreMenuItems().map((item) => ({ ...item, select: actions[item.key] }));
}
