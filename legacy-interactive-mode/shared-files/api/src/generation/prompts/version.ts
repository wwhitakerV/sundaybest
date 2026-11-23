import { INTERACTIVE_WRITER } from "../interactive-writer.js";

/** Recorded with every plan, so content can be traced to the prompts that wrote it. Bump both together. */
export const GENERATOR_VERSION = "sundaybest-openai-47";
/**
 * The prompts' version: a plan written by older prompts is never reused for a new one. Plans the masterplan
 * writer writes carry their own, so the two writers never reuse each other's plans.
 */
export const PROMPT_VERSION = `sundaybest-staged-47${INTERACTIVE_WRITER === "masterplan" ? "-masterplan" : ""}`;
/** The title step's version: a sermon titled by another is titled again on its next plan. */
export const TITLE_VERSION = "sundaybest-title-1";
