/** How hard the model thinks before it writes: OpenAI's `reasoning_effort`. */
export type ReasoningEffort = "none" | "low" | "medium" | "high";

/**
 * Each step's reasoning, by its schema: finding the title only copies words, so
 * it needs none; the interactive day plans six connected stages, so it thinks
 * hardest; every other step thinks at the model's default.
 */
const REASONING: Record<string, ReasoningEffort> = {
  sundaybest_title: "none",
  sundaybest_faculties: "high",
  sundaybest_voice: "high",
  sundaybest_masterplan: "high",
  sundaybest_repair: "high",
};

/** The step's reasoning, or the model's default for a step not listed. */
export function reasoningFor(schemaName: string): ReasoningEffort {
  // A stage writer works only in the preacher's words, so it plans every sentence before it writes.
  if (schemaName.startsWith("sundaybest_stage_")) return "high";
  return REASONING[schemaName] ?? "medium";
}
