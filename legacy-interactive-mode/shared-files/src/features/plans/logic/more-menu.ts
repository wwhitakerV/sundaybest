/** What every plan's More menu offers, by key. */
export type PlanMenuKey = "reminder" | "howMade" | "reset";
/** What an interactive plan's adds. */
type BoardMenuKey = "about" | "text";
/** What Plan Detail's More menu offers, by key. */
export type MoreMenuKey = PlanMenuKey | BoardMenuKey;

/**
 * Plan Detail's More menu, in order: set the daily reminder, read how plans
 * are made, and — last, behind a
 * confirmation — reset it to not started. Nothing that loses a plan: a reset
 * clears only the reader's progress, never what the plan says.
 */
export function getMoreMenuItems(): { key: PlanMenuKey; label: string }[] {
  return [
    { key: "reminder", label: "Daily reminder" },
    { key: "howMade", label: "How plans are made" },
    { key: "reset", label: "Reset plan" },
  ];
}

/**
 * What an interactive plan's More menu adds, ahead of the rest: About this
 * plan, and the plan as text — kept off the board, so nothing competes with
 * its sculptures.
 */
export function getBoardMenuItems(): { key: BoardMenuKey; label: string }[] {
  return [
    { key: "about", label: "About this plan" },
    { key: "text", label: "The plan as text" },
  ];
}
