import { z } from "zod";

import { getAppDatabase } from "./database/app-database";

const seenRowSchema = z.object({ plan_id: z.string().min(1), snapshot: z.string() });

/** One stored look, read back as JSON — still unknown: its reader parses it. Nothing when it isn't JSON. */
function readSnapshot(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * How this reader last saw each plan's planet on this phone, by plan — as
 * stored, unparsed: the plan object's own shape is its feature's to check. A
 * row not understood is left out.
 */
export async function getPlanetsSeen(userId: string): Promise<Record<string, unknown>> {
  const db = await getAppDatabase();
  const rows = await db.query("SELECT plan_id, snapshot FROM planets_seen WHERE user_id = ?", [
    userId,
  ]);
  return Object.fromEntries(
    rows.flatMap((row) => {
      const parsed = seenRowSchema.safeParse(row);
      if (!parsed.success) return [];
      const snapshot = readSnapshot(parsed.data.snapshot);
      return snapshot === undefined ? [] : [[parsed.data.plan_id, snapshot] as const];
    }),
  );
}

/** Records how this reader saw the plan's planet, at `at` — the latest replacing the last. */
export async function markPlanetSeen(
  userId: string,
  planId: string,
  snapshot: unknown,
  at: string,
): Promise<void> {
  const db = await getAppDatabase();
  await db.execute(
    "INSERT OR REPLACE INTO planets_seen (user_id, plan_id, snapshot, seen_at) VALUES (?, ?, ?, ?)",
    [userId, planId, JSON.stringify(snapshot), at],
  );
}
