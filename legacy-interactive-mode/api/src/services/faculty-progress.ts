import { and, eq } from "drizzle-orm";

import type { Database } from "../db/client.js";
import { planDayProgress, planFacultyProgress } from "../db/schema.js";
import { FACULTIES, type Faculty } from "../generation/journey.js";
import { AppError } from "../http/errors.js";
import { requireStudyAccess } from "./study-access.js";

/** Faculties in the board's order, each once. */
export function sortFaculties(faculties: readonly Faculty[]): Faculty[] {
  return FACULTIES.filter((faculty) => faculties.includes(faculty));
}

/** The faculties of a day a reader's enrollment has finished, in the board's order. */
export async function finishedFacultiesOf(db: Database, enrollmentId: string, planDayId: string): Promise<Faculty[]> {
  const rows = await db
    .select({ faculty: planFacultyProgress.faculty })
    .from(planFacultyProgress)
    .where(and(eq(planFacultyProgress.enrollmentId, enrollmentId), eq(planFacultyProgress.planDayId, planDayId)));
  return sortFaculties(rows.map((row) => row.faculty));
}

/**
 * A faculty of an interactive day read through to Done: recorded once on the
 * reader's day, which is then under way. Only a day open to the reader
 * (`requireStudyAccess`) and made with faculties; its Reader steps are never
 * touched.
 */
export async function finishFaculty(
  db: Database,
  input: { userId: string; planId: string; dayNumber: number; faculty: Faculty; timezone: string },
) {
  const { userId, planId, dayNumber, faculty, timezone } = input;
  const access = await requireStudyAccess({ db, userId, planId, dayNumber, timezone });
  if (access.day.journey === null) throw new AppError("VALIDATION_FAILED", "This day has no faculties");
  const finished = await finishedFacultiesOf(db, access.enrollment.id, access.day.id);
  const now = new Date();
  if (finished.includes(faculty)) return { finishedFaculties: finished, updatedAt: now.toISOString() };

  await db.transaction(async (tx) => {
    await tx
      .insert(planFacultyProgress)
      .values({ enrollmentId: access.enrollment.id, planDayId: access.day.id, faculty, finishedAt: now })
      .onConflictDoNothing();
    if (!access.progress.startedAt) {
      await tx.update(planDayProgress).set({ startedAt: now }).where(eq(planDayProgress.id, access.progress.id));
    }
  });
  // Read back after the write: another faculty finished at the same moment is in it too.
  return { finishedFaculties: await finishedFacultiesOf(db, access.enrollment.id, access.day.id), updatedAt: now.toISOString() };
}
