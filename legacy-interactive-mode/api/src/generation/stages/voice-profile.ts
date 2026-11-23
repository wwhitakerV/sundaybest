import { z } from "zod";

import { AppError } from "../../http/errors.js";
import { blockNumbers } from "../blocks.js";
import { quoteProblem, type SermonWords } from "../sermon-quotes.js";
import { containsExcerpt, type TranscriptSegment } from "../transcript.js";

// Structured Outputs supports only plain JSON Schema constraints; the rest is checked in `mapVoiceProfile`.
const evidence = z.array(z.string().min(1).max(20)).max(6);
const ruled = z.object({ rule: z.string().min(1).max(400), evidenceBlocks: evidence });
const register = z.object({ rule: z.string().min(1).max(400), evidenceBlocks: evidence, model: z.string().max(240) });
export const REGISTERS = ["asks", "explains", "warns", "comforts", "commands"] as const;

/** How one preacher talks, as rules a writer can follow: the voice every stage of every day is written in. */
export const voiceProfileOutputSchema = z.object({
  summary: z.string().min(1).max(1200),
  sentences: ruled,
  address: ruled,
  moves: z.array(z.object({ name: z.string().min(1).max(80), steps: z.array(z.string().min(1).max(160)).max(6), evidenceBlocks: evidence })).max(8),
  registers: z.object({ asks: register, explains: register, warns: register, comforts: register, commands: register }),
  emphasis: z.array(z.object({ conviction: z.string().min(1).max(300), evidenceBlocks: evidence })).max(8),
  vocabulary: z.array(z.object({ text: z.string().min(1).max(40), block: z.string().min(1).max(20) })).max(24),
  speechToText: z.array(z.object({ spoken: z.string().min(1).max(200), write: z.string().min(1).max(200) })).max(10),
  replacements: z.array(z.object({ insteadOf: z.string().min(1).max(120), write: z.string().min(1).max(160), evidenceBlock: z.string().min(1).max(20) })).max(12),
});
export type VoiceProfileOutput = z.infer<typeof voiceProfileOutputSchema>;

/** A checked profile, as kept for every plan of the sermon. */
export const voiceProfileSchema = voiceProfileOutputSchema.extend({ notes: z.array(z.string()).default([]) });
export type VoiceProfile = z.infer<typeof voiceProfileSchema>;

/** The fewest of each a profile needs to teach a writer anything. */
const FEWEST = { moves: 3, replacements: 3 } as const;
const MOST_VOCABULARY_WORDS = 3;

/**
 * A voice profile, checked against the sermon it describes: every rule points
 * at blocks the sermon has, every vocabulary item is words the preacher says
 * in its block, and no model sentence copies him. What fails is written again,
 * told why; on the last attempt it's dropped, noted, and the rest is kept.
 */
export function mapVoiceProfile(raw: unknown, blocks: readonly TranscriptSegment[], sermon: SermonWords, attempt: { last: boolean }): VoiceProfile {
  const parsed = voiceProfileOutputSchema.safeParse(raw);
  if (!parsed.success) throw new AppError("INTERNAL", "The voice profile came back in the wrong shape");
  const profile = parsed.data;
  const notes: string[] = [];
  const refuse = (problem: string, kept: string) => {
    if (!attempt.last) throw new AppError("INTERNAL", `The voice profile's ${problem}`);
    notes.push(`The voice profile's ${problem}; ${kept}.`);
  };
  const blockOf = (written: string) => blockNumbers(written).find((number) => number >= 1 && number <= blocks.length) ?? null;
  const real = (written: readonly string[], label: string) => written.filter((block) => {
    if (blockOf(block) !== null) return true;
    refuse(`${label} points at ${block}, which the sermon doesn't have`, "that block is dropped");
    return false;
  });

  const sentences = { ...profile.sentences, evidenceBlocks: real(profile.sentences.evidenceBlocks, "sentences rule") };
  const address = { ...profile.address, evidenceBlocks: real(profile.address.evidenceBlocks, "address rule") };
  const moves = profile.moves.map((move) => ({ ...move, evidenceBlocks: real(move.evidenceBlocks, `move "${move.name}"`) }));
  const emphasis = profile.emphasis.map((item) => ({ ...item, evidenceBlocks: real(item.evidenceBlocks, "emphasis") }));
  const registers = Object.fromEntries(REGISTERS.map((name) => {
    const written = profile.registers[name];
    const copied = written.model.trim() ? quoteProblem(written.model, sermon) : null;
    if (copied) refuse(`${name} model sentence copies the sermon (${copied})`, "it's left out");
    return [name, { ...written, evidenceBlocks: real(written.evidenceBlocks, `${name} register`), model: copied ? "" : written.model.trim() }];
  })) as VoiceProfileOutput["registers"];
  const vocabulary = profile.vocabulary.filter((item) => {
    const words = item.text.trim().split(/\s+/).length;
    const block = blockOf(item.block);
    const problem = words > MOST_VOCABULARY_WORDS ? `vocabulary "${item.text}" runs over three words`
      : block === null || !containsExcerpt(blocks[block - 1]!.text, item.text) ? `vocabulary "${item.text}" isn't in ${item.block}`
      : null;
    if (problem) refuse(problem, "it's dropped");
    return problem === null;
  });
  if (moves.length < FEWEST.moves) refuse(`needs at least ${FEWEST.moves} moves`, "it's kept with fewer");
  if (profile.replacements.length < FEWEST.replacements) refuse(`needs at least ${FEWEST.replacements} replacements`, "it's kept with fewer");

  return { ...profile, sentences, address, moves, registers, emphasis, vocabulary, notes };
}
