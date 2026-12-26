/** Recorded with every plan, so content can be traced to the prompts that wrote it. Bump both together. */
export const GENERATOR_VERSION = "sundaybest-openai-50";
/** The prompts' version: a plan written by older prompts is never reused for a new one. */
export const PROMPT_VERSION = "sundaybest-staged-50";
/** The title step's version: a sermon titled by another is titled again on its next plan. */
export const TITLE_VERSION = "sundaybest-title-1";
/** The story step's version ("What you covered"): kept with each story, to tell which prompt wrote it. */
export const STORY_VERSION = "sundaybest-story-4";
/** The faith check's version (ADR 0060): a sermon judged by another is judged again on its next plan. */
export const FAITH_VERSION = "sundaybest-faith-1";
