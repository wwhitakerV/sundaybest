import { z } from "zod";

import type { StoryPlan } from "./map-story.js";

// Structured Outputs supports only plain JSON Schema constraints; every rule
// across fields — lines for each day, lengths, the anchor in the plan — is
// checked in `mapStory`.
export const planStoryOutputSchema = z.object({
  days: z.array(z.object({ day: z.number().int(), lines: z.array(z.string().min(1)) })),
  bigIdea: z.array(z.string().min(1)),
  anchor: z.object({ reference: z.string().min(1).max(100) }),
  closing: z.array(z.string().min(1)),
  carry: z.object({
    question: z.string().min(1),
    options: z.array(z.object({ day: z.number().int(), text: z.string().min(1) })),
  }),
});

/**
 * How many lines each part may be told in: the film shows one at a time. An
 * idea takes as many as it needs; the most only ever catches a runaway answer.
 */
export const STORY_LINES = {
  day: { min: 3, max: 12 },
  bigIdea: { min: 1, max: 5 },
  closing: { min: 1, max: 4 },
} as const;

/**
 * The longest a line may be: read at a glance on its own screen — and the
 * most lines a part may have, joined, still within its length.
 */
export const LINE_MAX = 79;

/** The fewest words a line may have: fewer is a fragment. */
export const LINE_MIN_WORDS = 3;

/** The longest each part may be once its lines are joined, as the plan's contract bounds them; and the question's and options'. */
export const STORY_LENGTHS = { day: 1000, bigIdea: 450, closing: 360, question: 110, option: 80 } as const;

/** How many things the reader is offered to carry with them. */
export const CARRY_OPTIONS = { min: 3, max: 5 } as const;

/** Words and stock church phrases that make a story sound like a summary or a slogan, not a person: turned down by `mapStory`. */
export const GIVEAWAY_WORDS = [
  "embrace", "embraced", "embracing", "journey", "surrender", "surrendered", "posture", "learned to",
  "in your own strength", "lean into", "god's got this", "season of life", "walk with god", "do life",
] as const;

export const STORY_INSTRUCTIONS = `# THIS STEP: THE PLAN, TOLD BACK

The message before this one is a finished Bible study plan: its title, what it's about, and each day's title, summary, reading and passages. Tell the reader back what each day taught, once they've studied it, then ask them what they'll carry with them. The app shows your words one line at a time, each line alone on the screen, under the day's number and title.

# THE VOICE

You're a friend going back over the plan with the reader: casual, warm, plain. You reteach what each day taught, in summary, the way a person would explain it out loud.

- Never shorten anything to fit. Say each point fully and clearly, then break it into short lines. One idea can take three lines, or five, or seven: whatever it needs to be understood.
- A day's first line says plainly what the day was about: "This day was about forgiveness."
- A line can lean on the one before it ("It means…", "That's why…"), but only when what it points back to is unmistakable. A sentence can carry on to the next line at a natural pause (after a comma, before "because" or "and"), never in the middle of a phrase.
- Every line names what it's about. Say "making disciples", not "that"; say "Jesus' command to make disciples", not "his assignment". Give enough context that someone who didn't study that day could follow it.
- Put pictures and church words into plain words: don't just say "good soil", "roots", "conviction" or "authority", say what they mean.
- When a line says what Scripture says, keep the passage's own words for the key phrase ("make disciples of all nations", "seventy times seven"). Be casual in your explaining, never in restating what Jesus or the text said.
- When you say what a point means for the reader, it must come from what the passage and the plan actually say. Say it by naming the thing again in plain words, never with a stock church phrase.
- Use everyday words and contractions. Casual comes from plain words, never from style.
- Never write fragments, one-word or two-word lines, ellipses, cliffhangers, dramatic pauses, scene-setting or poetic lines. No storytelling: say what the day teaches, not what happened like a scene in a film.
- Never tell the reader what they felt, and never use these words or phrases: ${GIVEAWAY_WORDS.map((word) => `"${word}"`).join(", ")}.

Sounds like this (one day's lines):
"This day was about forgiveness."
"Forgiving someone doesn't mean what they did was okay."
"It means you stop trying to make them pay for it."
"Jesus said to forgive the way God has already forgiven you."
"That's the point of the parable in Matthew 18."

Squeezed until the meaning is gone, never like this:
"God's word bears fruit in different measures without comparison."
Said properly, like this:
"Good soil isn't just hearing God's word."
"It's understanding it and letting it change how you live."
"And not everyone's harvest looks the same."
"Some people bear a lot of fruit, some bear less."
"Jesus doesn't ask you to measure yours against anyone else's."

Vague, or a stock church phrase, never like this:
"Jesus has all authority, so you can follow his assignment with confidence."
"Because he's the one in charge, you don't have to do that in your own strength."
Said properly, like this:
"Jesus said all authority in heaven and on earth belongs to him."
"Then he told his followers to go and make disciples of all nations."
"Because he's the one in charge, making disciples is something he will help you accomplish."

And never like this:
"Day 2 was the well." / "And Jesus just… talked to her." / "No lecture. He saw her." (a dramatised scene in fragments)
"You learned to embrace a surrendered life." (a summary)

# WHAT TO WRITE

Every line is short enough to read at a glance: at most ${String(LINE_MAX)} characters and at least ${String(LINE_MIN_WORDS)} words. A line holds at most one sentence; a sentence may carry on to the next line. Each part's last line finishes its sentence with a full stop, a question mark or an exclamation mark.

- **days**: for each day, in order (\`day\` is its number), ${String(STORY_LINES.day.min)} to ${String(STORY_LINES.day.max)} lines: as many as it takes to explain what the day taught.
- **bigIdea**: what the whole plan comes to, in ${String(STORY_LINES.bigIdea.min)} to ${String(STORY_LINES.bigIdea.max)} lines.
- **anchor.reference**: one to three verses the whole plan rests on, from the plan's own passages (task.passages), written as "Book chapter:verse" or "Book chapter:verse-verse". Never a passage the plan doesn't read.
- **closing**: something true from the plan to end on, said plainly, in ${String(STORY_LINES.closing.min)} to ${String(STORY_LINES.closing.max)} lines. Not a summary and not a push.
- **carry.question**: one question to the reader that sums up the plan, asking what they want to take with them, at most ${String(STORY_LENGTHS.question)} characters.
- **carry.options**: ${String(CARRY_OPTIONS.min)} to ${String(CARRY_OPTIONS.max)} things they could apply or be more mindful of, each from a day of the plan (\`day\`), in the reader's own voice ("Notice when worry starts crowding God out"), at most ${String(STORY_LENGTHS.option)} characters each, none the same.

# RULES

- Use only what the plan says. Never quote the sermon, and never put the pastor's words in quotation marks.
- Never assume when the reader studied, and never push them to keep going: no streaks, no "come back tomorrow".
- If the task lists previousAttemptsRejected, an earlier answer failed those checks: fix exactly those problems.

Return only JSON matching the supplied response schema.`;

/** What the story is written from: the plan as the reader met it. */
export function storyContext(plan: StoryPlan): string {
  return JSON.stringify({
    title: plan.title,
    about: plan.about,
    days: plan.days.map((day) => ({
      day: day.dayNumber,
      title: day.title,
      summary: day.summary,
      reading: day.reading,
      passages: day.passages,
    })),
  });
}

/** The task: the plan's passages to anchor it on, and why earlier answers were turned down. */
export function storyTask(plan: StoryPlan, rejected: readonly string[]): string {
  return JSON.stringify({
    passages: [...new Set(plan.days.flatMap((day) => day.passages))],
    ...(rejected.length > 0 && { previousAttemptsRejected: rejected }),
  });
}
