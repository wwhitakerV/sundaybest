import { useLocalSearchParams, useRouter } from "expo-router";

import { parsePlanParams } from "@/entities/plan";
import { usePlanBoard } from "./use-plan-board";
import { usePlanDetail } from "./use-plan-detail";
import { useOpenPlan } from "@/core/storage/plan-opened-queries";
import { getBoardMenuItems } from "../logic/more-menu";

/**
 * Plan Overview, the page: the plan named in its route (`usePlanDetail`),
 * and Back — to the page it was opened from, in its own tab (Plans, Home,
 * Progress), as iOS's Back does. Every tab's first page sits under it.
 * Opened, it's recorded as the plan the reader was in last. A plan with a
 * board opens on it, unless the reader last chose the Reader
 * (`usePlanBoard`).
 */
export function usePlanOverview() {
  const router = useRouter();
  const planId = parsePlanParams(useLocalSearchParams())?.planId ?? "";
  const detail = usePlanDetail(planId);
  const board = usePlanBoard(planId);
  // Recorded as the plan the reader was in last — after asking whether it's the plan's first visit.
  const firstOpen = useOpenPlan(planId);
  // On its board, About this plan and the plan as text live in More.
  const boardItems = getBoardMenuItems().map((item) => ({
    ...item,
    select: item.key === "about" ? board.openAbout : board.openText,
  }));
  const more = detail.found
    ? {
        ...detail.more,
        items: board.mode === "interactive" ? [...boardItems, ...detail.more.items] : detail.more.items,
      }
    : undefined;
  return {
    ...detail,
    ...(more && { more }),
    board,
    firstOpen: firstOpen === true,
    goBack: () => router.back(),
  };
}
