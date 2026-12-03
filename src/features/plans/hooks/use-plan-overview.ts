import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";

import { useRemindersQuery } from "@/core/api/reader-queries";
import { usesTwentyFourHourClock } from "@/core/localization/clock";
import { opensAtItsFinish, parsePlanParams } from "@/entities/plan";
import { formatClockTime } from "@/utils/time/formatClockTime";
import { usePlanDetail } from "./use-plan-detail";
import { useDropFinishWhenShown } from "./use-drop-finish-when-shown";
import { useRecordPlanOpened } from "./use-record-plan-opened";

/**
 * Plan Overview, the page: the plan named in its route (`usePlanDetail`);
 * About this plan, opened from the sermon's artwork in the header, with what
 * you can do with the plan; Continue, for the
 * day shown; and Back — to the page it was opened from, in its own tab
 * (Plans, Home, Progress), as iOS's Back does. Every tab's first page sits
 * under it. Opened, it's recorded as the plan the reader was in last.
 */
export function usePlanOverview() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const planId = parsePlanParams(params)?.planId ?? "";
  const detail = usePlanDetail(planId);
  const [aboutOpen, setAboutOpen] = useState(false);
  useRecordPlanOpened(planId);
  // Laid under its reopened Plan complete: settled before it's revealed (`laidUnder`).
  const laidUnder = opensAtItsFinish(params);
  useDropFinishWhenShown(laidUnder);

  const continueLook = detail.found ? (detail.selected?.continue ?? null) : null;
  const closeAbout = () => setAboutOpen(false);
  // The daily reminder as it's set, so its pill says when it is.
  const reminder = useRemindersQuery().data?.reminders.find((item) => item.kind === "dailyStudy");
  const reminderLabel = reminder?.enabled
    ? `Daily · ${formatClockTime(reminder.time, { twentyFourHour: usesTwentyFourHourClock() })}`
    : "Reminder off";
  const menu = detail.found ? detail.more : [];
  // A page opened from the sheet starts its push, then the sheet closes a frame on — one
  // movement, as the generation sheet's Open does.
  const openFromSheet = (select: () => void) => () => {
    select();
    requestAnimationFrame(closeAbout);
  };

  return {
    ...detail,
    laidUnder,
    goBack: () => router.back(),
    /** About this plan's sheet, from the sermon's artwork in the header. */
    aboutSheet: {
      open: aboutOpen,
      show: () => setAboutOpen(true),
      close: closeAbout,
      /** Its fixed foot: the daily reminder, saying when it is, and how plans are made. */
      actions: menu.flatMap((action) =>
        action.key === "reset"
          ? []
          : [
              {
                key: action.key,
                label: action.key === "reminder" ? reminderLabel : action.label,
                select: openFromSheet(action.select),
              },
            ],
      ),
      /** Resetting the plan, at the sheet's end: asked first, over the sheet. */
      reset: () => menu.find((action) => action.key === "reset")?.select(),
      // Sharing the plan is to come: until it's built, Share this plan does nothing.
      share: () => undefined,
    },
    /** The day shown's way on: the step it names, or nothing while the day waits to open. */
    continueDay: () => {
      if (!detail.found || !continueLook?.opens) return;
      detail.openStep(continueLook.opens);
    },
  };
}
