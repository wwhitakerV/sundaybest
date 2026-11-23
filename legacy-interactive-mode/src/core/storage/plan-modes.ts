import { z } from "zod";

import { getAppDatabase } from "./database/app-database";

/** How a plan is studied: its interactive board, or the Reader. */
export const planModeSchema = z.enum(["reader", "interactive"]);
export type PlanMode = z.infer<typeof planModeSchema>;

const modeRowSchema = z.object({ plan_id: z.string().min(1), mode: planModeSchema });

/** The mode this reader picked for each plan on this phone, by plan. A row not understood is left out. */
export async function getPlanModes(userId: string): Promise<Record<string, PlanMode>> {
  const db = await getAppDatabase();
  const rows = await db.query("SELECT plan_id, mode FROM plan_modes WHERE user_id = ?", [userId]);
  return Object.fromEntries(
    rows.flatMap((row) => {
      const parsed = modeRowSchema.safeParse(row);
      return parsed.success ? [[parsed.data.plan_id, parsed.data.mode] as const] : [];
    }),
  );
}

/** Keeps this reader's pick of mode for the plan — the latest replacing the last. */
export async function setPlanMode(userId: string, planId: string, mode: PlanMode): Promise<void> {
  const db = await getAppDatabase();
  await db.execute(
    "INSERT OR REPLACE INTO plan_modes (user_id, plan_id, mode, updated_at) VALUES (?, ?, ?, ?)",
    [userId, planId, mode, new Date().toISOString()],
  );
}
