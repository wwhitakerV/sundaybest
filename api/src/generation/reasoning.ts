/** How hard the model thinks before it writes: OpenAI's `reasoning_effort`. */
export type ReasoningEffort = "none" | "low" | "medium" | "high";

/**
 * Each step's reasoning, by its schema: finding the title only copies words, so
 * it needs none; every other step thinks at the model's default.
 */
const REASONING: Record<string, ReasoningEffort> = {
  sundaybest_title: "none",
};

/** The step's reasoning, or the model's default for a step not listed. */
export function reasoningFor(schemaName: string): ReasoningEffort {
  return REASONING[schemaName] ?? "medium";
}
