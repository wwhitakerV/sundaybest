import { formatShortDate } from "@/utils/dates/formatShortDate";
import { firstSentence } from "@/utils/text/firstSentence";
import type { DayStepKey } from "./day-rail";
import { STUDY_STEPS, findNextStep, type StudyStepKey } from "./study-steps";

/**
 * Plan Detail's day shown: what it's called over its title, and its one
 * way on. Pure, from the plan's own day.
 */

/** A plan day as these need it: where it stands, and its dates. */
type ShownDay = {
  dayNumber: number;
  status: string;
  scheduledOn: string | null;
  completedAt: string | null;
  completedSteps: readonly StudyStepKey[];
  /** Its Quick Check's status, when it has one ("notStarted", "inProgress", "completed"). */
  quickCheckStatus: string | null;
};

/**
 * When a locked day opens, as words: its date while that's still ahead
 * ("Nov 21"); once its date has come, it waits on the day before
 * ("after Day 1") — as Progress says it.
 */
export function describeOpens(
  day: Pick<ShownDay, "dayNumber" | "scheduledOn">,
  todayDate: string,
): string | null {
  if (!day.scheduledOn) return null;
  if (day.scheduledOn <= todayDate && day.dayNumber > 1) return `after Day ${day.dayNumber - 1}`;
  return formatShortDate(day.scheduledOn);
}

/** The header's title for the day shown: the day, then its state — the accent part set in red. */
export type HeaderTitle = { title: string; accent: string | null };

/**
 * Plan Detail's header title, short enough to always fit between Back and
 * the header's buttons: "Day 1 · Today" (Today in the accent), "Day 1 ·
 * Done", "Day 2 · Locked", or just "Day 1". The details — when it finished,
 * when it opens — live in the meta line and Continue.
 */
export function describeHeaderTitle(day: ShownDay, { today }: { today: boolean }): HeaderTitle {
  const name = `Day ${day.dayNumber}`;
  if (today) return { title: `${name} · `, accent: "Today" };
  if (day.status === "completed") return { title: `${name} · Done`, accent: null };
  if (day.status === "locked") return { title: `${name} · Locked`, accent: null };
  return { title: name, accent: null };
}

/** The page's one way on, for the day shown: its words, whether it waits, and the step it opens. */
export type ContinueLook = { label: string; waiting: boolean; opens: DayStepKey | null };

/**
 * The day shown's way on: "Start Day 1" for a plan not started; "Review
 * Day 3" for a finished day, from its start; "Continue · Reflect" naming the
 * step waiting — its Quick Check once its steps are done; or, not open yet,
 * a wait that says when it opens.
 */
export function describeContinue(
  day: ShownDay,
  { planReady, todayDate }: { planReady: boolean; todayDate: string },
): ContinueLook {
  if (day.status === "locked") {
    const opens = describeOpens(day, todayDate);
    return { label: opens ? `Opens ${opens}` : "Not open yet", waiting: true, opens: null };
  }
  if (planReady) return { label: `Start Day ${day.dayNumber}`, waiting: false, opens: "read" };
  const review = { label: `Review Day ${day.dayNumber}`, waiting: false, opens: "read" } as const;
  if (day.status === "completed") return review;
  const next = findNextStep(day.completedSteps);
  const step = STUDY_STEPS.find(({ key }) => key === next);
  if (step) return { label: `Continue · ${step.label}`, waiting: false, opens: step.key };
  if (day.quickCheckStatus !== null && day.quickCheckStatus !== "completed") {
    return { label: "Continue · Quick Check", waiting: false, opens: "quickCheck" };
  }
  return review;
}

/** A taste of a day's reading: its first section heading, or — with none — its first sentence. */
export function getReadingTaste(
  paragraphs: readonly { heading: string | null; content: string }[],
): string {
  const heading = paragraphs.find((paragraph) => paragraph.heading)?.heading;
  return heading ?? firstSentence(paragraphs[0]?.content ?? "");
}

/**
 * The day shown in plain facts, in tracked capitals: how long it takes —
 * "11 MIN" — and "· FINISHED NOV 3" once done. Its stages and passages are
 * on the order under it.
 */
export function describeDayMeta({
  minutes,
  finishedAt = null,
}: {
  minutes: number;
  finishedAt?: string | null;
}): string {
  const facts = [
    `${minutes} min`,
    ...(finishedAt ? [`Finished ${formatShortDate(finishedAt)}`] : []),
  ];
  return facts.join(" · ").toUpperCase();
}

/** How the day's stages are set to fit the screen: roomy, regular, or compact. */
export type StageFit = "roomy" | "regular" | "compact";

/**
 * Each stage's height at a fit: its label, its line, and the room round them.
 * Compact is its content alone (the label's row, kept at the paint's 26pt
 * for every stage, 8pt, a 22pt line), never less, so the fit never counts a
 * stage shorter than it draws.
 */
export function getStageHeight(fit: StageFit): number {
  switch (fit) {
    case "roomy":
      return 76;
    case "regular":
      return 64;
    case "compact":
      return 56;
  }
}
/** The most extra room a stage takes when the screen has more than it needs. */
const MOST_EXTRA = 24;

/** Each stage's content as drawn at a fit — label, gap, line — for the fits it's been drawn at. */
export type StageMeasures = ReadonlyMap<StageFit, readonly number[]>;

/**
 * The room a fit's stages take: its height each, and more for any whose line
 * wrapped there (measured at that fit, in `measured`), so a long prayer title
 * on a narrow phone never pushes the last stage off.
 */
function stagesHeight(fit: StageFit, count: number, measured: StageMeasures): number {
  const height = getStageHeight(fit);
  const wrapped = (measured.get(fit) ?? []).reduce(
    (sum, drawn) => sum + Math.max(0, drawn - height),
    0,
  );
  return height * count + wrapped;
}

/**
 * The roomiest fit whose `count` stages fill no more than `room` points;
 * whatever's left shared evenly between them as extra room, up to a cap; and
 * whether even compact can't fit (larger text sizes), so the stages scroll.
 * A fit measured to wrap stays counted that way, so the fit never flips back.
 */
function chooseStageFit(
  room: number,
  count: number,
  measured: StageMeasures,
): { fit: StageFit; extra: number; scrolls: boolean } {
  const fits: readonly StageFit[] = ["roomy", "regular", "compact"];
  const fit =
    fits.find((candidate) => stagesHeight(candidate, count, measured) <= room) ?? "compact";
  const left = room - stagesHeight(fit, count, measured);
  return {
    fit,
    extra: count > 0 && left > 0 ? Math.min(MOST_EXTRA, left / count) : 0,
    scrolls: left < 0,
  };
}

/**
 * The stages' fit, settled so it never flips: the fit is chosen from the room
 * the page leaves beside the day block at full size (`fullBlock`, measured
 * with its art and full title) — so compact's smaller block can't talk it
 * back up — while the spare room and whether the stages must scroll come from
 * the block as it is now (`block`). Nothing until the page is measured.
 */
export function settleStageFit(input: {
  page: number;
  fullBlock: number;
  block: number;
  count: number;
  gap: number;
  measured?: StageMeasures;
}): { fit: StageFit; extra: number; scrolls: boolean } {
  const { page, fullBlock, block, count, gap, measured = new Map() } = input;
  if (page <= 0 || fullBlock <= 0) return { fit: "roomy", extra: 0, scrolls: false };
  const { fit } = chooseStageFit(page - fullBlock - gap, count, measured);
  const left = page - (block || fullBlock) - gap - stagesHeight(fit, count, measured);
  return {
    fit,
    extra: count > 0 && left > 0 ? Math.min(MOST_EXTRA, left / count) : 0,
    scrolls: left < 0,
  };
}
