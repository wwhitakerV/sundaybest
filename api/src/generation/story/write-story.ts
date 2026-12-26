import type { BibleProvider } from "../../providers/bible-provider.js";
import type { GenerationUsage } from "../../providers/plan-generation-provider.js";
import { STORY_VERSION } from "../prompts/version.js";
import { reasoningFor } from "../reasoning.js";
import type { SermonWords } from "../sermon-quotes.js";
import { parseResponse, type StageCaller, type StageEvent } from "../step-runner.js";
import { mapStory, type StoryCarry, type StoryPlan } from "./map-story.js";
import { withoutStrayQuotes } from "./stray-quotes.js";
import { planStoryOutputSchema, STORY_INSTRUCTIONS, storyContext, storyTask } from "./prompt.js";

/** Tries before a plan is left with no story: the film then tells what the plan holds instead. */
const STORY_ATTEMPTS = 3;
/** A story's limits: room to think at high reasoning and still write a long story (at 3,000 tokens it spent them all thinking). */
const LIMITS = { maxTokens: 12_000, timeoutMs: 180_000 };

/** A plan's story as it's kept: its lines, its big idea, its anchor and its words, its close, its question. */
export interface PlanStoryRecord {
  version: string;
  days: { day: number; line: string }[];
  bigIdea: string;
  anchor: { reference: string; text: string };
  closing: string;
  /** The question at the film's end, and the things offered to carry, each with an id the reader's picks keep. */
  carry: StoryCarry;
}

/**
 * A finished plan's story, for "What you covered": one model call, asked again
 * — told why — when its answer fails `mapStory`'s checks. The anchor's words
 * are the Bible's (BSB), filled in here, never written by the model. Null
 * after three failures, and never a thrown error: a story never fails a plan.
 */
export async function writePlanStory(
  call: StageCaller,
  bible: BibleProvider,
  plan: StoryPlan,
  sermon: SermonWords,
  report?: (event: StageEvent) => void | Promise<void>,
): Promise<PlanStoryRecord | null> {
  const rejected: string[] = [];
  for (let attempt = 1; attempt <= STORY_ATTEMPTS; attempt++) {
    const started = Date.now();
    let usage: GenerationUsage | null = null;
    try {
      const response = await call({
        stage: "story", kind: "story", cacheKey: "plan-story", instructions: STORY_INSTRUCTIONS,
        context: storyContext(plan), task: storyTask(plan, rejected),
        schema: planStoryOutputSchema, schemaName: "sundaybest_story", reasoningEffort: reasoningFor("sundaybest_story"), ...LIMITS,
      });
      usage = { model: response.model, finishReason: response.finishReason, ...response.usage, durationMs: Date.now() - started };
      const draft = mapStory(parseResponse(response, "story"), plan, sermon);
      // The anchor's words: the Bible's. A failure here isn't the model's to fix, so it's never asked again.
      const text = await anchorText(bible, draft.anchorReference);
      if (!text) {
        await report?.({ stage: "story", kind: "story", outcome: "rejected", error: `No words found for ${draft.anchorReference}`, usage });
        return null;
      }
      await report?.({ stage: "story", kind: "story", outcome: "accepted", error: null, usage });
      return {
        version: STORY_VERSION,
        days: draft.days,
        bigIdea: draft.bigIdea,
        anchor: { reference: draft.anchorReference, text },
        closing: draft.closing,
        carry: draft.carry,
      };
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unknown failure";
      rejected.push(message);
      await report?.({ stage: "story", kind: "story", outcome: "rejected", error: message, usage });
    }
  }
  return null;
}

/** A passage's words in the BSB, joined, without stray quote marks; null when there are none or it can't be read. */
async function anchorText(bible: BibleProvider, reference: string): Promise<string | null> {
  try {
    const passage = await bible.getPassage({ reference, translation: "BSB" });
    const text = withoutStrayQuotes(passage.verses.map((verse) => verse.text.trim()).join(" "));
    return text.length > 0 ? text : null;
  } catch {
    return null;
  }
}
