import { useEffect, useMemo, useState } from "react";
import { useIsFocused } from "expo-router";

import type { ApiPlanDetail } from "@/core/api/contracts/plans";
import { useMarkPlanetSeen, usePlanetsSeen } from "@/core/storage/planet-seen-queries";
import { useReflectionAnswers } from "@/core/storage/reflection-answer-queries";
import { planSculpture, type PlanPlanetSnapshot } from "@/entities/sculpture";
import { planPlanetDays } from "../logic/plan-planet-days";
import { playFrom } from "../logic/planet-play-from";

/** Between answers, joined: a character no answer is typed with. */
const BETWEEN = "\u0000";

/**
 * This visit to the page: the plan on screen, what each plan shown so far
 * plays from (null once it's been seen and left: at rest), how many changes
 * have begun playing (each new one replays the planet's growth and burst),
 * and whether the page has been on screen in it — a visit begins while the
 * page is still hidden (a tab built ahead), its planet built and waiting.
 */
type Visit = {
  current: string | null;
  from: Readonly<Record<string, PlanPlanetSnapshot | null>>;
  plays: number;
  replay: number;
  onScreen: boolean;
};
const FRESH: Visit = { current: null, from: {}, plays: 0, replay: 0, onScreen: false };

export type PlanPlanetOptions = {
  /** Its shell kept whole, however far it's done. */
  holdOpen?: boolean;
  /** A day just finished: the whole of it plays (Day complete). */
  newDay?: number;
  /** A plan never seen before: at rest (`rest`, the default), or its last day and burst played (Plan complete). */
  firstTime?: "rest" | "lastDay";
  /** Changed, it plays again as if never seen (development's Replay). */
  replay?: number;
};

/**
 * A plan's planet, for `PlanObject`: what has grown and is written on it,
 * how far it has cracked, whether it has broken open, its edge lit as far as
 * it's done (`planSculpture`) — playing only what's changed since it was last
 * seen anywhere (`usePlanetsSeen`), once (`playFrom`): a day just finished
 * plays whole; a plan never seen rests, or plays its last day and burst.
 * Shown on screen, it's remembered as seen; paged away and back in the same
 * visit, it's at rest. Built while its page is hidden (a tab built ahead), it
 * waits (`waiting`), its change held until the page comes on screen.
 * `plays`: whether anything plays. Null until the plan, what was written for
 * it, and how it was last seen are known.
 */
export function usePlanPlanet(plan: ApiPlanDetail | null, options: PlanPlanetOptions = {}) {
  const { holdOpen = false, newDay, firstTime = "rest", replay = 0 } = options;
  const focused = useIsFocused();
  const seen = usePlanetsSeen();
  const markSeen = useMarkPlanetSeen();
  const promptIds = useMemo(
    () => plan?.days.flatMap((day) => day.reflectionPrompts.map(({ id }) => id)) ?? [],
    [plan],
  );
  const answers = useReflectionAnswers(promptIds);
  const [visit, setVisit] = useState<Visit>(FRESH);

  // What was written, as one text: the planet's built again only when it changes.
  const written = promptIds.map((id) => answers.answerFor(id)).join(BETWEEN);
  const days = useMemo(() => {
    if (!plan || answers.loading) return null;
    const texts = written.split(BETWEEN);
    const byId = new Map(promptIds.map((id, index) => [id, texts[index] ?? ""]));
    return planPlanetDays(plan, (id) => byId.get(id) ?? "");
  }, [plan, answers.loading, written, promptIds]);

  // A visit ends as the page leaves the screen, or as it's replayed; the next begins fresh,
  // still counting plays — while the page is hidden, its planet built and waiting for it.
  if ((!focused && visit.onScreen) || visit.replay !== replay) {
    setVisit({ ...FRESH, plays: visit.plays, replay });
  } else if (focused && visit.current !== null && !visit.onScreen) {
    setVisit({ ...visit, onScreen: true });
  }
  if (plan && days && seen && visit.replay === replay && visit.current !== plan.id) {
    const from = { ...visit.from };
    if (visit.current !== null) from[visit.current] = null;
    const firstLook = !(plan.id in from);
    if (firstLook) {
      const lastSeen = replay > 0 ? undefined : seen[plan.id];
      from[plan.id] = playFrom({ plan, days, seen: lastSeen, newDay, firstTime, holdOpen });
    }
    const plays = visit.plays + (firstLook ? 1 : 0);
    setVisit({ current: plan.id, from, plays, replay, onScreen: focused });
  }
  const from = plan && visit.current === plan.id ? visit.from[plan.id] : undefined;

  const shown = useMemo(() => {
    if (!plan || !days || from === undefined) return null;
    return planSculpture({
      planId: plan.id,
      createdAt: plan.createdAt,
      lengthDays: plan.lengthDays,
      days,
      completed: plan.status === "completed",
      seen: from,
      holdOpen,
    });
  }, [plan, days, from, holdOpen]);

  // Shown on screen, it's remembered as seen: the next look plays only what changes after.
  const remembered = plan && seen ? seen[plan.id] : undefined;
  useEffect(() => {
    if (!plan || !shown || !focused) return;
    if (JSON.stringify(remembered) === JSON.stringify(shown.now)) return;
    markSeen(plan.id, shown.now);
  }, [plan, shown, remembered, markSeen, focused]);

  return useMemo(() => {
    if (!shown) return null;
    const { now: _now, ...look } = shown;
    const plays = [look.grownFrom, look.litFrom, look.crackedFrom, look.openedFrom].some(
      (changed) => changed !== undefined,
    );
    // Hidden, its change waits for the page to come on screen (`PlanetRoom` holds it).
    return { ...look, plays, growKey: visit.plays, waiting: !focused };
  }, [shown, visit.plays, focused]);
}

/** A plan's planet as `PlanObject` draws it (`usePlanPlanet`). */
export type PlanPlanet = NonNullable<ReturnType<typeof usePlanPlanet>>;
