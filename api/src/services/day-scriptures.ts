import { asc, eq } from "drizzle-orm";

import type { Database } from "../db/client.js";
import { planDayScriptures, scriptureReferences } from "../db/schema.js";

type ScriptureRow = typeof scriptureReferences.$inferSelect;

/** The other passages a day reads beside its own, in order (ADR 0052); none for a day written before them. */
export async function loadAlongside(db: Database, planDayId: string): Promise<ScriptureRow[]> {
  const rows = await db
    .select({ scripture: scriptureReferences })
    .from(planDayScriptures)
    .innerJoin(scriptureReferences, eq(scriptureReferences.id, planDayScriptures.scriptureReferenceId))
    .where(eq(planDayScriptures.planDayId, planDayId))
    .orderBy(asc(planDayScriptures.position));
  return rows.map((row) => row.scripture);
}

/** A passage as the API names it. */
export function scriptureReferenceForApi(row: ScriptureRow) {
  return {
    id: row.id,
    reference: row.canonicalReference,
    book: row.book,
    chapter: row.chapter,
    verseStart: row.verseStart,
    verseEnd: row.verseEnd,
  };
}
