import { z } from "zod";

import { getAppDatabase } from "./database/app-database";

const carryRowSchema = z.object({ picks: z.string() });
const picksSchema = z.array(z.string().min(1).max(120)).max(5);

/** Stored picks, read back as JSON — still unknown until parsed. Nothing when it isn't JSON. */
function readPicks(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * What this reader said they'd carry from a plan, in the words they picked;
 * null when they haven't said, or when what's kept can't be read.
 */
export async function getPlanCarry(userId: string, planId: string): Promise<string[] | null> {
  const db = await getAppDatabase();
  const rows = await db.query("SELECT picks FROM plan_carries WHERE user_id = ? AND plan_id = ?", [
    userId,
    planId,
  ]);
  const row = carryRowSchema.safeParse(rows[0]);
  if (!row.success) return null;
  const picks = picksSchema.safeParse(readPicks(row.data.picks));
  return picks.success ? picks.data : null;
}

/** Keeps what the reader picked to carry from a plan, at `at` — the latest replacing the last. Picks it couldn't read back are never kept. */
export async function keepPlanCarry(
  userId: string,
  planId: string,
  picks: readonly string[],
  at: string,
): Promise<void> {
  const kept = picksSchema.parse(picks);
  const db = await getAppDatabase();
  await db.execute(
    "INSERT OR REPLACE INTO plan_carries (user_id, plan_id, picks, kept_at) VALUES (?, ?, ?, ?)",
    [userId, planId, JSON.stringify(kept), at],
  );
}

/** Forgets what the reader picked for a plan: when it's reset. */
export async function deletePlanCarry(userId: string, planId: string): Promise<void> {
  const db = await getAppDatabase();
  await db.execute("DELETE FROM plan_carries WHERE user_id = ? AND plan_id = ?", [userId, planId]);
}
