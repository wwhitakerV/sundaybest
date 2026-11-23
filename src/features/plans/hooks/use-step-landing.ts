import { useEffect, useRef } from "react";

import type { Id } from "@/types/domain";
import {
  completedOnLanding,
  toPageIndex,
  type StudyPosition,
  type StudyStepKey,
} from "../logic/study-steps";

type Record = (step: StudyStepKey) => void;

/**
 * A study's steps recorded as its pages are landed on — no Next needed:
 * Devotion and Pray on landing, Scripture once every passage's page has been
 * (`completedOnLanding`). The pages seen are this visit's alone. `request`
 * records any step once a visit (Reflect, when it's answered): never one
 * already done, and never asked for again — a write that fails isn't retried
 * on its own (offline, the outbox keeps it). `asked` is what's been asked for
 * and isn't back as done, so Finish can make sure of it, once, by hand.
 */
export function useStepLanding({
  dayId,
  completedSteps,
  pages,
  position,
  record,
}: {
  dayId: Id | null;
  completedSteps: readonly StudyStepKey[];
  pages: readonly number[];
  position: StudyPosition;
  record: Record;
}) {
  // This visit's pages seen, and the steps asked for: both start again with each day.
  const visit = useRef<{ dayId: Id | null; seen: Set<number>; asked: Set<StudyStepKey> }>({
    dayId: null,
    seen: new Set(),
    asked: new Set(),
  });
  const pageIndex = toPageIndex(position, pages);

  function current() {
    if (visit.current.dayId !== dayId) {
      visit.current = { dayId, seen: new Set(), asked: new Set() };
    }
    return visit.current;
  }

  function request(step: StudyStepKey) {
    const { asked } = current();
    if (completedSteps.includes(step) || asked.has(step)) return;
    asked.add(step);
    record(step);
  }

  // The page shown is the page landed on: telling the server, as the reader arrives. It runs
  // again as the steps come back done, which changes nothing: a page is seen once, a step asked
  // for once.
  useEffect(() => {
    if (!dayId) return;
    const { seen } = current();
    seen.add(pageIndex);
    const step = completedOnLanding(position.step, pages, seen);
    if (step) request(step);
  });

  return {
    request,
    /** The steps asked for this visit, not yet back as done. */
    asked: (): readonly StudyStepKey[] =>
      [...current().asked].filter((step) => !completedSteps.includes(step)),
  };
}
