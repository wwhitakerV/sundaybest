import { FACULTIES, type ApiPlanDetail, type Faculty } from "@/core/api/contracts";
import type { BoardStation } from "@/features/formation";
import { formatShortDate } from "@/utils/dates/formatShortDate";
import { facultyBlocks } from "./faculty-blocks";
import { FACULTY_NAMES } from "./faculty-names";

type PlanDay = ApiPlanDetail["days"][number];

/** When a locked day opens: its date once the plan's dated, else after the day before. */
function opensLine(day: PlanDay): string {
  return day.progress.scheduledOn
    ? `Opens ${formatShortDate(day.progress.scheduledOn)}`
    : `Opens after Day ${day.dayNumber - 1}`;
}

/** A number as two figures: `01`. */
const twoFigures = (n: number) => String(n).padStart(2, "0");

/**
 * The way into a faculty: Open again once finished; Continue on the next to
 * do of a day under way; otherwise Start; none while its day is locked.
 */
function actionOf(
  faculty: Faculty,
  day: PlanDay,
  order: readonly Faculty[],
): BoardStation["action"] {
  if (day.progress.status === "locked") return null;
  const finished = day.progress.finishedFaculties;
  if (finished.includes(faculty)) return "Open again";
  const next = order.find((candidate) => !finished.includes(candidate));
  return faculty === next && finished.length > 0 ? "Continue" : "Start";
}

/** One day's stations: its own (its number and title), then its six faculties, each its question. */
function dayStations(day: PlanDay, totalDays: number, isCurrent: boolean): BoardStation[] {
  const locked = day.progress.status === "locked";
  const entries = day.journey?.faculties ?? [];
  const order = entries.map((entry) => entry.faculty);
  const head = {
    dayNumber: day.dayNumber,
    dayLabel: `Day ${twoFigures(day.dayNumber)} / ${twoFigures(totalDays)}`,
    dayTitle: day.reading.title,
    focus: day.focus,
    locked,
    opens: locked ? opensLine(day) : null,
    dayDone:
      day.progress.status === "completed" ||
      (order.length > 0 && order.every((faculty) => day.progress.finishedFaculties.includes(faculty))),
  };
  const next = order.find((faculty) => !day.progress.finishedFaculties.includes(faculty));
  const nowIn =
    isCurrent && !locked && next
      ? {
          name: FACULTY_NAMES[next],
          steps: order.map((faculty) => ({
            name: FACULTY_NAMES[faculty],
            state:
              faculty === next
                ? ("now" as const)
                : day.progress.finishedFaculties.includes(faculty)
                  ? ("done" as const)
                  : ("ahead" as const),
          })),
        }
      : null;
  const own: BoardStation = {
    ...head,
    key: day.id,
    object: -1,
    label: `Day ${day.dayNumber}`,
    title: day.reading.title,
    body: locked ? opensLine(day) : null,
    stage: null,
    count: null,
    next: entries[0] ? `Next — ${FACULTY_NAMES[entries[0].faculty]}` : null,
    finished: false,
    heroLabel: head.dayLabel,
    step: null,
    action: null,
    facultyNow: nowIn,
    blocks: [],
  };
  const faculties = entries.map(
    (entry, i): BoardStation => ({
      ...head,
      key: `${day.id}-${entry.faculty}`,
      object: FACULTIES.indexOf(entry.faculty),
      label: FACULTY_NAMES[entry.faculty],
      title: entry.question,
      body: null,
      stage: `${twoFigures(i + 1)} — ${FACULTY_NAMES[entry.faculty]}`,
      count: `${i + 1} of ${entries.length}`,
      next: entries[i + 1]
        ? `Next — ${FACULTY_NAMES[entries[i + 1]!.faculty]}`
        : day.dayNumber < totalDays
          ? `Next — Day ${day.dayNumber + 1}`
          : null,
      finished: day.progress.finishedFaculties.includes(entry.faculty),
      heroLabel: `Day ${twoFigures(day.dayNumber)} · ${FACULTY_NAMES[entry.faculty]}`,
      step: `Step ${i + 1} of ${entries.length}`,
      action: actionOf(entry.faculty, day, order),
      facultyNow: null,
      blocks: facultyBlocks(entry),
    }),
  );
  return [own, ...faculties];
}

/** Whether a day has been begun at all, in either view. */
function isUnderWay({ progress }: PlanDay): boolean {
  return (
    progress.startedAt !== null ||
    progress.status === "completed" ||
    progress.finishedFaculties.length > 0 ||
    progress.completedSteps.length > 0
  );
}

/**
 * A plan's board, top to bottom: every day stacked in order, each its own
 * station and then its six faculties — a day not open yet locked, saying
 * when it opens. Once any day's been begun, the plan's current day says
 * which faculty the reader's on in it.
 */
export function boardStations(plan: Pick<ApiPlanDetail, "days" | "progress">): BoardStation[] {
  const days = [...plan.days].sort((a, b) => a.dayNumber - b.dayNumber);
  const current = days.some(isUnderWay) ? (plan.progress.currentDayNumber ?? 1) : null;
  return days.flatMap((day) => dayStations(day, days.length, day.dayNumber === current));
}

/**
 * Where the board opens: the first faculty not finished of the day the
 * plan's on (day 1 for a plan not started) — its last once all are — or its
 * top once the plan's finished.
 */
export function boardLanding(
  plan: Pick<ApiPlanDetail, "status" | "progress" | "days">,
  stations: readonly BoardStation[],
): number {
  if (plan.status === "completed") return 0;
  const number = plan.progress.currentDayNumber ?? 1;
  const day = plan.days.find((candidate) => candidate.dayNumber === number);
  const own = day ? stations.findIndex((station) => station.key === day.id) : -1;
  if (own < 0) return 0;
  const faculties = stations.slice(own + 1).filter((station) => station.dayNumber === day?.dayNumber);
  const waiting = faculties.findIndex((station) => !station.finished);
  return Math.min(stations.length - 1, own + 1 + (waiting < 0 ? faculties.length - 1 : waiting));
}

/** A day of the board as the plan's text version lists it: its own station, then its faculties, each with its place on the track (`at`). */
export type BoardOutlineDay = {
  day: BoardStation;
  faculties: { station: BoardStation; at: number }[];
};

/** The board read as text: each day's own station, then its faculties, keeping where each sits on the track. */
export function boardOutline(stations: readonly BoardStation[]): BoardOutlineDay[] {
  const days: BoardOutlineDay[] = [];
  stations.forEach((station, at) => {
    if (station.object < 0) days.push({ day: station, faculties: [] });
    else days.at(-1)?.faculties.push({ station, at });
  });
  return days;
}

type FacultyEntry = NonNullable<PlanDay["journey"]>["faculties"][number];

/** A faculty opened from the board: what it asks, and where it sits. */
export type OpenFaculty = {
  key: string;
  /** Its object (`IDEAL_OBJECTS` index): its sculpture, set on its board side. */
  object: number;
  /** Its name (`See`) and stage (`01 — See`). */
  name: string;
  stage: string;
  entry: FacultyEntry;
  finished: boolean;
};

/** The faculty a station carries — its day's entry, its stage — or none for a day's own station. */
export function facultyAt(plan: Pick<ApiPlanDetail, "days">, station: BoardStation): OpenFaculty | null {
  if (station.object < 0 || station.stage === null) return null;
  const faculty = FACULTIES[station.object];
  const day = plan.days.find((candidate) => candidate.dayNumber === station.dayNumber);
  const entry = day?.journey?.faculties.find((candidate) => candidate.faculty === faculty);
  if (!entry) return null;
  return {
    key: station.key,
    object: station.object,
    name: station.label,
    stage: station.stage,
    entry,
    finished: station.finished,
  };
}
