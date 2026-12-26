/** How hard the model thinks before it writes: OpenAI's `reasoning_effort`. */
export type ReasoningEffort = "none" | "low" | "medium" | "high";

/**
 * Each step's reasoning, by its schema: finding the title only copies words, so
 * it needs none; the faith check thinks a little; the film's story thinks hard;
 * every other step thinks at the model's default.
 */
const REASONING: Record<string, ReasoningEffort> = {
  sundaybest_title: "none",
  // Telling a sermon from something else is a quick judgement, not a written piece.
  sundaybest_faith: "low",
  // The film's story is told, not summarized: it's given room to think how.
  sundaybest_story: "high",
};

/** The step's reasoning, or the model's default for a step not listed. */
export function reasoningFor(schemaName: string): ReasoningEffort {
  return REASONING[schemaName] ?? "medium";
}
