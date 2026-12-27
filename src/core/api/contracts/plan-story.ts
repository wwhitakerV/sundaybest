import { z } from "zod";

/**
 * A plan told back for "What you covered": what each day taught, its big
 * idea, an anchor passage, and its closing words. A
 * day's `line`, `bigIdea` and `closing` hold one short screen's words to a
 * line, joined with "\n" (a sentence may carry on to the next); stories
 * written before that are paragraphs, parted at their sentences by the film.
 */
export const planStorySchema = z.object({
  days: z
    .array(z.object({ day: z.number().int().min(1).max(7), line: z.string().min(1).max(1000) }))
    .min(1)
    .max(7),
  bigIdea: z.string().min(1).max(450),
  anchor: z.object({ reference: z.string().min(1).max(100), text: z.string().min(1).max(2000) }),
  closing: z.string().min(1).max(360),
  // Stories written before 2026-12-26 also hold the question the film used to end on: dropped here.
});

export type ApiPlanStory = z.infer<typeof planStorySchema>;
