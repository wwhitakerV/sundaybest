import { eq } from "drizzle-orm";
import { z } from "zod";

import type { Database } from "../db/client.js";
import { sermonSources } from "../db/schema.js";
import type { FaithVerdict } from "../generation/faith/prompt.js";
import { FAITH_VERSION } from "../generation/prompts/version.js";
import type { GenerationHooks, PlanGenerationProvider } from "../providers/plan-generation-provider.js";

type Sermon = typeof sermonSources.$inferSelect;

/** A verdict read back from the database is parsed: only a sure one counts as kept. */
const keptVerdictSchema = z.enum(["christian", "notChristian"]);

/**
 * Whether a sermon is Christian preaching (ADR 0060): judged once by the faith
 * check and kept on the sermon, so the next plan from it asks nothing. An
 * unsure verdict isn't kept — its next plan asks again — and a provider that
 * can't judge lets every sermon through. Never throws.
 */
export async function sermonFaith(
  db: Database,
  generator: PlanGenerationProvider,
  sermon: Sermon,
  transcript: string,
  report?: GenerationHooks["report"],
): Promise<FaithVerdict> {
  const kept = keptVerdictSchema.safeParse(sermon.faithVerdict);
  if (kept.success && sermon.faithVersion === FAITH_VERSION) return kept.data;
  if (!generator.judgeFaith) return "unsure";
  try {
    const verdict = await generator.judgeFaith({ title: sermon.title, church: sermon.churchOrChannel }, transcript, report);
    if (verdict !== "unsure") {
      await db.update(sermonSources)
        .set({ faithVerdict: verdict, faithVersion: FAITH_VERSION, updatedAt: new Date() })
        .where(eq(sermonSources.id, sermon.id));
    }
    return verdict;
  } catch {
    return "unsure";
  }
}
