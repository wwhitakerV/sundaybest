import type { ApiPlanStory } from "@/core/api/contracts/plan-story";

/**
 * A plan told as a story, for "What you covered": what each day taught, the
 * plan's big idea, its anchor passage (reference and text), and closing words
 * for when it's finished — each a short screen to a line, joined with "\n"
 * (older stories are paragraphs, parted by `storyLines`). Written
 * once the plan is ready (the API's story step); a plan without one is told
 * with a sample in development builds (`data/sample-story.ts`).
 */
export type PlanStory = ApiPlanStory;
