import type { GenerationUsage } from "../../providers/plan-generation-provider.js";
import { reasoningFor } from "../reasoning.js";
import { parseResponse, type StageCaller, type StageEvent } from "../step-runner.js";
import { FAITH_INSTRUCTIONS, faithOutputSchema, type FaithVerdict } from "./prompt.js";
import { sampleTranscript } from "./sample-transcript.js";

/** A verdict is a small answer: a stuck call is cut off well before a plan step's would be. */
const LIMITS = { maxTokens: 2_000, timeoutMs: 30_000 };

/**
 * Whether a video is Christian preaching, by one small model call over its
 * title, channel and a sample of its transcript. Never throws, and anything
 * that goes wrong is `unsure`: a failed check never turns a sermon away.
 */
/** Records a call, never letting a failed record change what the check answers. */
async function quietly(report: ((event: StageEvent) => void | Promise<void>) | undefined, event: StageEvent) {
  try {
    await report?.(event);
  } catch {
    // The verdict stands; the attempt log is best-effort.
  }
}

export async function judgeFaith(
  call: StageCaller,
  video: { title: string; church: string | null },
  transcript: string,
  report?: (event: StageEvent) => void | Promise<void>,
): Promise<FaithVerdict> {
  const started = Date.now();
  let usage: GenerationUsage | null = null;
  let verdict: FaithVerdict;
  try {
    const response = await call({
      stage: "faith", kind: "faith", cacheKey: "sermon-faith", instructions: FAITH_INSTRUCTIONS,
      context: JSON.stringify({ videoTitle: video.title, channel: video.church, transcriptSample: sampleTranscript(transcript) }),
      task: JSON.stringify({ task: "Is this Christian preaching or teaching?" }),
      schema: faithOutputSchema, schemaName: "sundaybest_faith", reasoningEffort: reasoningFor("sundaybest_faith"), ...LIMITS,
    });
    usage = { model: response.model, finishReason: response.finishReason, ...response.usage, durationMs: Date.now() - started };
    verdict = faithOutputSchema.parse(parseResponse(response, "faith")).verdict;
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Unknown failure";
    await quietly(report, { stage: "faith", kind: "faith", outcome: "rejected", error: message, usage });
    return "unsure";
  }
  // Logged once, outside the call's own failure: a record that fails never changes the verdict.
  await quietly(report, { stage: "faith", kind: "faith", outcome: "accepted", error: null, usage });
  return verdict;
}
