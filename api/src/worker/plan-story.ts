import { and, asc, desc, eq, ilike, inArray, isNotNull, isNull } from "drizzle-orm";

import type { Database } from "../db/client.js";
import {
  planDays,
  planDayScriptures,
  plans,
  scriptureReferences,
  sermonSources,
  sermonTranscriptSegments,
} from "../db/schema.js";
import { planAboutSchema } from "../contracts/plans.js";
import type { StageEvent } from "../generation/pipeline.js";
import { readingParagraphText } from "../generation/reading.js";
import { sermonWords, type SermonWords } from "../generation/sermon-quotes.js";
import type { StoryPlan } from "../generation/story/map-story.js";
import type { PlanStoryRecord } from "../generation/story/write-story.js";
import { formatTranscript, normalizeTranscript } from "../generation/transcript.js";
import type { PlanGenerationProvider } from "../providers/plan-generation-provider.js";

/** A finished plan, as its story is written from it, and what its sermon said (to keep its words out). */
interface StoryMaterial {
  plan: StoryPlan;
  sermon: SermonWords;
}

/**
 * A finished plan, loaded for its story: its title and About this plan, and
 * each day's title, summary, Read and passages, in order; with its sermon's
 * words, so the story never quotes them. Null when the plan has no days, or
 * its sermon no transcript to keep the story's words apart from.
 */
async function loadStoryMaterial(db: Database, planId: string): Promise<StoryMaterial | null> {
  const [row] = await db
    .select({ plan: plans, sermon: sermonSources })
    .from(plans)
    .innerJoin(sermonSources, eq(sermonSources.id, plans.sermonId))
    .where(eq(plans.id, planId))
    .limit(1);
  if (!row) return null;
  const days = await db
    .select({ day: planDays, reference: scriptureReferences.canonicalReference })
    .from(planDays)
    .innerJoin(scriptureReferences, eq(scriptureReferences.id, planDays.scriptureReferenceId))
    .where(eq(planDays.planId, planId))
    .orderBy(asc(planDays.dayNumber));
  if (days.length === 0) return null;
  const alongside = await db
    .select({
      dayId: planDayScriptures.planDayId,
      position: planDayScriptures.position,
      reference: scriptureReferences.canonicalReference,
    })
    .from(planDayScriptures)
    .innerJoin(scriptureReferences, eq(scriptureReferences.id, planDayScriptures.scriptureReferenceId))
    .where(inArray(planDayScriptures.planDayId, days.map(({ day }) => day.id)))
    .orderBy(asc(planDayScriptures.position));
  const segments = await db
    .select()
    .from(sermonTranscriptSegments)
    .where(eq(sermonTranscriptSegments.sermonId, row.sermon.id))
    .orderBy(asc(sermonTranscriptSegments.sequence));
  // Without the sermon's words there's nothing to check the story against: no story then.
  if (segments.length === 0) return null;
  const transcriptSegments = normalizeTranscript(segments);
  const about = planAboutSchema.safeParse(row.plan.about);

  const plan: StoryPlan = {
    title: row.plan.title,
    about: about.success
      ? { overview: about.data.overview, keyTakeaways: about.data.keyTakeaways }
      : null,
    days: days.map(({ day, reference }) => ({
      dayNumber: day.dayNumber,
      title: day.readingTitle,
      summary: day.summary,
      reading: day.readingParagraphs.map(readingParagraphText).join("\n\n"),
      passages: [
        reference,
        ...alongside.filter(({ dayId }) => dayId === day.id).map((entry) => entry.reference),
      ],
    })),
  };
  const sermon = sermonWords(
    {
      sermon: {
        externalId: row.sermon.externalId,
        canonicalUrl: row.sermon.canonicalUrl,
        title: row.sermon.title,
        church: row.sermon.churchOrChannel,
      },
      transcript: formatTranscript(transcriptSegments),
      transcriptSegments,
      lengthDays: row.plan.lengthDays,
      quickCheckEnabled: row.plan.quickCheckEnabled,
    },
    row.plan.speakerName,
  );
  return { plan, sermon };
}

/**
 * Writes a plan's story and keeps it (`plans.story`), or keeps nothing when it
 * couldn't be written. `save: false` writes it without keeping it, to read
 * first. Never throws: a story never fails a plan.
 */
export async function writeStoryFor(
  db: Database,
  generator: PlanGenerationProvider,
  planId: string,
  options: { save?: boolean; report?: (event: StageEvent) => void | Promise<void> } = {},
): Promise<PlanStoryRecord | null> {
  const { save = true, report } = options;
  if (!generator.writeStory) return null;
  try {
    const material = await loadStoryMaterial(db, planId);
    if (!material) return null;
    const story = await generator.writeStory(material.plan, material.sermon, report);
    if (story && save) {
      await db.update(plans).set({ story, updatedAt: new Date() }).where(eq(plans.id, planId));
    }
    return story;
  } catch (cause) {
    // Said, never thrown: a story never fails a plan, but a broken path shouldn't go unseen.
    await said(report, cause);
    return null;
  }
}

/** A failure on the story's way, told as a rejected story call (the attempt log), without its content. */
async function said(report: ((event: StageEvent) => void | Promise<void>) | undefined, cause: unknown) {
  const error = cause instanceof Error ? cause.message : "Unknown failure";
  await Promise.resolve(report?.({ stage: "story", kind: "story", outcome: "rejected", error, usage: null })).catch(
    () => undefined,
  );
}

/** A copied plan's story, kept as its source's (already checked when it was found). Never throws. */
export async function copyStoryTo(
  db: Database,
  planId: string,
  story: unknown,
  report?: (event: StageEvent) => void | Promise<void>,
): Promise<void> {
  try {
    await db.update(plans).set({ story, updatedAt: new Date() }).where(eq(plans.id, planId));
  } catch (cause) {
    await said(report, cause);
  }
}

/** A plan as the story command lists it. */
export interface StoryTarget {
  id: string;
  title: string;
}

/** A name as a pattern that matches it anywhere in a title, its own % and _ taken literally. */
const containing = (name: string) => `%${name.replace(/[\\%_]/g, (sign) => `\\${sign}`)}%`;

/**
 * The ready plans to write stories for: each one named (`names`, matched
 * anywhere in its title, any case) — stopping, with why, when a name matches
 * none or more than one — or, with `missing`, the most recent ready plans
 * without a story, `limit` of them.
 */
export async function findPlansForStory(
  db: Database,
  options: { names?: readonly string[]; missing?: boolean; limit?: number },
): Promise<StoryTarget[]> {
  const { names = [], missing = false, limit = 50 } = options;
  const found: StoryTarget[] = [];
  for (const name of names) {
    const matches = await db
      .select({ id: plans.id, title: plans.title })
      .from(plans)
      .where(and(ilike(plans.title, containing(name)), isNotNull(plans.readyAt)))
      .orderBy(desc(plans.readyAt));
    if (matches.length === 0) throw new Error(`No plan is named like "${name}"`);
    if (matches.length > 1) {
      const list = matches.map((plan) => `${plan.title} (${plan.id})`).join("; ");
      throw new Error(`"${name}" matches ${String(matches.length)} plans: ${list}. Use more of its title, or --id.`);
    }
    found.push(...matches);
  }
  if (missing) {
    found.push(
      ...(await db
        .select({ id: plans.id, title: plans.title })
        .from(plans)
        .where(and(isNull(plans.story), isNotNull(plans.readyAt)))
        .orderBy(desc(plans.readyAt))
        .limit(limit)),
    );
  }
  return found;
}
