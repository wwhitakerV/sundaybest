import { z } from "zod";

import { getAppDatabase } from "./database/app-database";

/** The most recent searches New Plan keeps (ADR 0061). */
const MOST = 5;

const termsSchema = z.array(z.string().min(1).max(120)).max(MOST);
const rowSchema = z.object({ terms: z.string() });

/** This reader's recent sermon searches on this phone, newest first; none when it can't read them. */
export async function getRecentSearches(userId: string): Promise<string[]> {
  const db = await getAppDatabase();
  const [row] = await db.query("SELECT terms FROM recent_sermon_searches WHERE user_id = ?", [
    userId,
  ]);
  const parsed = rowSchema.safeParse(row);
  if (!parsed.success) return [];
  try {
    const terms = termsSchema.safeParse(JSON.parse(parsed.data.terms));
    return terms.success ? terms.data : [];
  } catch {
    return [];
  }
}

/** Keeps this reader's recent sermon searches on the phone, in place of the last. */
export async function keepRecentSearches(
  userId: string,
  terms: readonly string[],
  at: string,
): Promise<void> {
  const kept = termsSchema.parse(terms);
  const db = await getAppDatabase();
  await db.execute(
    "INSERT OR REPLACE INTO recent_sermon_searches (user_id, terms, updated_at) VALUES (?, ?, ?)",
    [userId, JSON.stringify(kept), at],
  );
}
