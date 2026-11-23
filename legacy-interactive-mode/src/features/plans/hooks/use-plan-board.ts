import { useMemo, useState } from "react";

import { useFinishFacultyMutation } from "@/core/api/journey-queries";
import { usePlanQuery } from "@/core/api/plan-queries";
import { errorFeedback, successFeedback, tapFeedback } from "@/core/haptics/haptics";
import { boardLanding, boardOutline, boardStations, facultyAt } from "../logic/board-days";
import { usePlanMode } from "./use-plan-mode";

type Sheet = { kind: "about" } | { kind: "text" } | { kind: "faculty"; station: number } | null;

/**
 * A plan page's interactive side: its mode (and whether it has a board),
 * the board's stations and where it opens, and its sheets — About this
 * plan, the plan as text (the view holds the board, which its rows glide
 * to a station), and a faculty opened from the board, which Done finishes.
 * Finishing never opens the next or moves the board: the reader goes on.
 */
export function usePlanBoard(planId: string) {
  const plan = usePlanQuery(planId).data?.plan ?? null;
  const { mode, available, setMode } = usePlanMode(plan);
  const stations = useMemo(() => (plan ? boardStations(plan) : []), [plan]);
  const outline = useMemo(() => boardOutline(stations), [stations]);
  const start = plan ? boardLanding(plan, stations) : 0;
  const [sheet, setSheet] = useState<Sheet>(null);
  const opened = sheet?.kind === "faculty" ? stations[sheet.station] : undefined;
  const faculty = plan && opened ? facultyAt(plan, opened) : null;
  const finish = useFinishFacultyMutation(planId);

  return {
    mode,
    available,
    setMode,
    stations,
    outline,
    start,
    sheet: sheet?.kind ?? null,
    faculty,
    openAbout: () => setSheet({ kind: "about" }),
    openText: () => setSheet({ kind: "text" }),
    /** The sculpture in hand, or Begin: its faculty opens. */
    openFaculty: (station: number) => {
      tapFeedback();
      setSheet({ kind: "faculty", station });
    },
    closeSheet: () => setSheet(null),
    /** Done on the journey: the faculty at `station` finished, once. */
    finishAt: (station: number) => {
      const at = stations[station];
      const done = plan && at ? facultyAt(plan, at) : null;
      if (!at || !done || done.finished) return;
      finish.mutate(
        { dayNumber: at.dayNumber, faculty: done.entry.faculty },
        {
          onSuccess: () => successFeedback(),
          onError: () => errorFeedback(),
        },
      );
    },
    /** Done: the faculty finished — once — and the sheet away. */
    finishFaculty: () => {
      // Never held for one still sending: each finish is its own, and repeating one changes nothing.
      if (!faculty) return;
      if (!faculty.finished && opened) {
        finish.mutate(
          { dayNumber: opened.dayNumber, faculty: faculty.entry.faculty },
          {
            onSuccess: () => successFeedback(),
            onError: () => errorFeedback(),
          },
        );
      }
      setSheet(null);
    },
  };
}
