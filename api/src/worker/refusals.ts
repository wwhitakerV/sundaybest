import { and, eq, gt, isNotNull, min } from "drizzle-orm";

import type { Database } from "../db/client.js";
import { planGenerations } from "../db/schema.js";
import { NoScriptureError } from "../generation/scripture-evidence.js";
import { AppError } from "../http/errors.js";

/**
 * Christian sermons only (ADR 0060). A device that keeps trying videos that
 * aren't is warned, then its plan-making pauses. A strike is a different
 * video refused in the last week, so retrying one never adds to them.
 */
const STRIKE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
/** Strikes from which a refusal warns that plan-making will pause. */
const WARN_AT = 2;
/** Strikes that pause plan-making, until the oldest of them is a week old. */
const PAUSE_AT = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

export type Refusal = "notChristian" | "noScripture";

/** A video that is clearly not Christian preaching: it fails the same way every time. */
export class NotChristianError extends AppError {
  constructor() {
    super("SERMON_UNSUPPORTED", "The video is not Christian preaching", { permanent: true });
    // AppError pins its own prototype; restore this one so `instanceof` can tell the cases apart.
    Object.setPrototypeOf(this, NotChristianError.prototype);
  }
}

/** Plan-making is paused on this device until `until`. */
export class PlanMakingPausedError extends AppError {
  readonly until: Date;

  constructor(until: Date) {
    super("FORBIDDEN", "Plan-making is paused on this device", { permanent: true });
    this.until = until;
    Object.setPrototypeOf(this, PlanMakingPausedError.prototype);
  }
}

/**
 * Whether a failure counts as a strike, and why. A video that names no Bible
 * chapter at all is something else entirely; a thin sermon that just misses
 * the Scripture bar isn't held against anyone.
 */
export function refusalOf(cause: unknown): Refusal | null {
  if (cause instanceof NotChristianError) return "notChristian";
  if (cause instanceof NoScriptureError && cause.namesNoChapter) return "noScripture";
  return null;
}

type Reader = Pick<Database, "select">;

/** A device's strikes this week, and until when its plan-making is paused (null when it isn't). */
export async function strikesFor(db: Reader, userId: string, now: Date): Promise<{ count: number; pausedUntil: Date | null }> {
  const rows = await db
    .select({ sermonId: planGenerations.sermonId, first: min(planGenerations.refusedAt) })
    .from(planGenerations)
    .where(and(
      eq(planGenerations.userId, userId),
      isNotNull(planGenerations.refusedFor),
      gt(planGenerations.refusedAt, new Date(now.getTime() - STRIKE_WINDOW_MS)),
    ))
    .groupBy(planGenerations.sermonId);
  // Each sermon dated by its first refusal this week, so trying it again never moves its strike.
  const latest = rows.flatMap((row) => (row.first ? [new Date(row.first).getTime()] : [])).sort((a, b) => b - a);
  // Paused until the strike that makes it PAUSE_AT is a week old: then fewer remain.
  const pausing = latest[PAUSE_AT - 1];
  return { count: latest.length, pausedUntil: pausing === undefined ? null : new Date(pausing + STRIKE_WINDOW_MS) };
}

const NOT_CHRISTIAN =
  "SundayBest makes Bible studies from Christian sermons. This video doesn’t look like one, so we can’t build a plan from it.";
const NO_SCRIPTURE =
  "This video doesn’t teach from the Bible enough to build a study. SundayBest builds plans from sermons that preach from Scripture.";
const WARNING = "Trying more videos that aren’t Christian sermons will pause plan-making on this device.";

/** What the reader is told for a refused video, warned once strikes are adding up. */
export function refusalMessage(cause: NotChristianError | NoScriptureError, strikes: number): string {
  const reason = cause instanceof NotChristianError ? NOT_CHRISTIAN : NO_SCRIPTURE;
  return strikes >= WARN_AT && refusalOf(cause) ? `${reason} ${WARNING}` : reason;
}

/** What the reader is told while plan-making is paused, and when it'll start again. */
export function pausedMessage(until: Date, now: Date): string {
  const days = Math.max(1, Math.ceil((until.getTime() - now.getTime()) / DAY_MS));
  return `Plan-making is paused on this device because several videos tried this week weren’t Christian sermons. You can make plans again in ${days === 1 ? "1 day" : `${days} days`}.`;
}
