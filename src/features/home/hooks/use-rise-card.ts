import { useMemo } from "react";
import { useWindowDimensions } from "react-native";

import { logger } from "@/core/monitoring/logger";
import {
  newRiseGame,
  readRiseRun,
  replayRise,
  riseKeyArt,
  riseQuestions,
  riseStage,
  runPace,
  type RiseGame,
} from "@/entities/rise";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { riseCallouts } from "../logic/rise-callouts";

/** The art's height, as a share of the card's width: room for the callouts, the card still whole on an SE. */
const ART_SHARE = 0.78;
/** Extra sky over the board, on top of that: room for the art's top to breathe — the board's own sky, taller. */
const SKY_ROOM = 72;

/**
 * What the card's art shows: RISE's key art — its board painted and bare,
 * the question, the stroke for the fingertip, and its callouts — or today's
 * board as it was left.
 */
export type RiseCardArt =
  | {
      kind: "key";
      game: RiseGame;
      bare: RiseGame;
      question: string;
      path: { x: number; y: number }[];
      callouts: ReturnType<typeof riseCallouts>;
    }
  | { kind: "today"; game: RiseGame };

/** Made once, on the JS thread — and if it can't be, said so, and the card shows its words alone. */
function attempt<T>(what: string, make: () => T): T | null {
  try {
    return make();
  } catch (error) {
    logger.error(`RISE card: ${what} couldn't be made`, { message: String(error) });
    return null;
  }
}

/** Today's board as it was left, replayed at the pace it was played at — or none. */
function playedBoard(width: number, height: number, day: number, detail: string | null) {
  const run = readRiseRun(detail);
  if (!run) return null;
  return attempt("today's board", () => {
    const specs = riseQuestions(day).map(({ question, answers, right }) => ({
      question,
      answers,
      right,
    }));
    const game = newRiseGame(riseStage(width, height, SKY_ROOM), specs, runPace(run));
    return replayRise(game, run.questions);
  });
}

/**
 * Home's game card's art: RISE's key art — the moment before the line, from
 * the game itself (`riseKeyArt`), with its rules stuck on it (`riseCallouts`)
 * — or, once today's played, today's board as it was left. Still: nothing
 * runs while it shows.
 */
export function useRiseCard({ day, detail }: { day: number; detail: string | null }) {
  const { width: windowWidth } = useWindowDimensions();
  const width = windowWidth - PAGE_INSET * 2;
  const height = Math.round(width * ART_SHARE) + SKY_ROOM;
  const keyArt = useMemo(
    () =>
      attempt("the key art", (): RiseCardArt => {
        const art = riseKeyArt(width, height, SKY_ROOM);
        return {
          kind: "key",
          game: art.game,
          bare: art.bare,
          question: art.question,
          path: art.path,
          callouts: riseCallouts(art.game, art.pair, SKY_ROOM),
        };
      }),
    [width, height],
  );
  const today = useMemo(
    () => playedBoard(width, height, day, detail),
    [width, height, day, detail],
  );
  const art: RiseCardArt | null = today ? { kind: "today", game: today } : keyArt;
  return { width, height, art };
}
