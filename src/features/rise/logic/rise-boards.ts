import {
  newRiseGame,
  readRiseRun,
  replayRise,
  riseStage,
  runPace,
  RISE_PRACTICE,
  RISE_PRACTICE_PACE,
  type RiseGame,
  type RiseQuestion,
} from "@/entities/rise";

type Size = { width: number; height: number };

/**
 * Today's board for a stage `size`: today's six, ready — or, once played,
 * the kept run replayed at the pace it was played at, to the board it left.
 */
export function dayBoard(
  size: Size,
  questions: RiseQuestion[],
  played: { detail?: string | null } | null,
): RiseGame {
  const stage = riseStage(size.width, size.height);
  const specs = questions.map(({ question, answers, right }) => ({ question, answers, right }));
  if (!played) return newRiseGame(stage, specs);
  const kept = readRiseRun(played.detail);
  return replayRise(
    newRiseGame(stage, specs, kept ? runPace(kept) : undefined),
    kept?.questions ?? [],
  );
}

/** The coached practice round's board: its two pairs, at the game's opening pace. */
export function practiceBoard(size: Size): RiseGame {
  return newRiseGame(riseStage(size.width, size.height), [...RISE_PRACTICE], RISE_PRACTICE_PACE);
}
