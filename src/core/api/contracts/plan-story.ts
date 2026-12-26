import { z } from "zod";

/** The question "What you covered" ends on, and what the reader may carry from the plan. */
const planCarrySchema = z.object({
  question: z.string().min(1).max(200),
  options: z
    .array(
      z.object({
        id: z.string().min(1).max(10),
        day: z.number().int().min(1).max(7),
        text: z.string().min(1).max(120),
      }),
    )
    .min(1)
    .max(5),
});

/**
 * A plan told back for "What you covered": what each day taught, its big
 * idea, an anchor passage, its closing words, and the question it ends on. A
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
  /** The question the film ends on, and what the reader may carry; absent from stories written before it. */
  carry: planCarrySchema.optional(),
});

export type ApiPlanStory = z.infer<typeof planStorySchema>;
