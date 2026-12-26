import type { PlanLength } from "@/types/domain";
import { formatPlanLength } from "./plan-wording";

/** A plan starts on Monday — the day after the Sunday its sermon was preached. */
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** How long a plan of this length runs, and the day it ends: "3 days · Ends Wednesday". */
export function describePlanLength(days: PlanLength): string {
  return `${formatPlanLength(days)} · Ends ${WEEKDAYS.at(days - 1) ?? "Sunday"}`;
}
