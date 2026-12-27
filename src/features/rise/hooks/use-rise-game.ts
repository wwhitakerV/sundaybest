import { useEffect, useMemo, useRef, useState } from "react";
import { useSharedValue } from "react-native-reanimated";

import { env } from "@/core/config/env";
import { logger } from "@/core/monitoring/logger";
import { tapFeedback } from "@/core/haptics/haptics";
import { useGameResults } from "@/core/storage/game-result-queries";
import { useSeenMoment } from "@/core/storage/moment-seen-queries";
import {
  RISE_PRACTICE,
  formatRiseDay,
  makeRiseRun,
  readRiseRun,
  scoreOf,
  spareMs,
  type RiseRun,
  newRiseGame,
  riseDayNumber,
  riseQuestions,
  riseStage,
  startRise,
  type RiseGame,
} from "@/entities/rise";
import { practiceOutcome } from "../logic/coach";
import { describeRise } from "../logic/describe-rise";
import { dayBoard, practiceBoard } from "../logic/rise-boards";
import { useCoach } from "./use-coach";
import { usePaintGesture } from "./use-paint-gesture";
import { usePracticeEntry } from "./use-practice-entry";
import { useRiseLoop } from "./use-rise-loop";
import { useRiseReactions, type BoardMarks } from "./use-rise-reactions";
import { useRiseShare } from "./use-rise-share";

type Size = { width: number; height: number };

/**
 * The board failed on the UI thread: said, not thrown. An error thrown there
 * can't be caught by React, and aborts the app — so each way in catches its
 * own, stops the board, and reports where and what.
 */
function reportBoardError(where: string, message: string) {
  logger.error("RISE: the board failed", { where, message });
}

/**
 * Today's RISE, played: the same six for everyone, today being the UTC day.
 * The first times, and from Home's "How to play", it opens straight into the coached
 * practice round, its own game (`useCoach`), then today's six. Each balloon
 * is crossed out by painting across it, on the UI thread. Over, the run is
 * kept on the phone, once a day, and the screen tells how it went and what
 * it taught. A day already played is played again from its marks, to the
 * board it left.
 */
export function useRiseGame() {
  const [day] = useState(() => riseDayNumber(Date.now()));
  const questions = useMemo(() => riseQuestions(day), [day]);
  const { results, record, forget } = useGameResults("rise");
  const practice = useSeenMoment("rise-practice");
  const played = results?.find((result) => result.daily === day) ?? null;
  const [size, setSize] = useState<Size | null>(null);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState<RiseRun | null>(null);
  const [pairIndex, setPairIndex] = useState(-1);
  const [round, setRound] = useState(0);
  const game = useSharedValue<RiseGame>(newRiseGame(riseStage(1, 1), []));
  const built = useRef<string | null>(null);
  const dayDone = played !== null || finished !== null;
  const coach = useCoach(
    game,
    size ? riseStage(size.width, size.height) : null,
    dayDone,
    reportBoardError,
  );
  const practising = coach.active;
  const run = finished ?? (played ? readRiseRun(played.detail) : null);
  // The practice plays whether or not today's six have been: from How to play, it always follows.
  const phase =
    size === null || results === undefined
      ? "loading"
      : practising
        ? "play"
        : dayDone
          ? "over"
          : started
            ? "play"
            : "ready";
  const keyOf = (at: Size, practiceRound: boolean) =>
    `${at.width}x${at.height}:${day}:${round}:${practiceRound ? "practice" : "day"}`;

  // The board's built for its size, once a day's results are known: today's six, or today's run
  // replayed — or the practice round. Checked each render; built only when what it's built from changes.
  useEffect(() => {
    if (size === null || results === undefined) return;
    const key = keyOf(size, practising);
    if (built.current === key) return;
    built.current = key;
    game.set(practising ? practiceBoard(size) : dayBoard(size, questions, played));
  });

  useRiseLoop(
    game,
    phase === "play" || phase === "over",
    coach.frozen,
    coach.holdAt,
    reportBoardError,
  );

  /** A new board, set going at once: built and started here, never by an effect. */
  function begin(practiceRound: boolean) {
    if (size === null) return;
    tapFeedback();
    built.current = keyOf(size, practiceRound);
    const board = practiceRound ? practiceBoard(size) : dayBoard(size, questions, null);
    startRise(board);
    game.set(board);
    setPairIndex(-1);
    setStarted(true);
    if (practiceRound) coach.begin();
    else coach.end();
  }

  function onOver(marks: BoardMarks) {
    if (practising) {
      coach.over(practiceOutcome(marks[2]?.marked, RISE_PRACTICE.at(2)?.right ?? 0));
      practice.markSeen();
      return;
    }
    const done = makeRiseRun(questions, marks);
    setFinished(done);
    record({
      daily: day,
      saved: scoreOf(done),
      survivedMs: spareMs(done),
      detail: JSON.stringify(done),
    });
  }
  useRiseReactions(game, setPairIndex, onOver, reportBoardError);
  const paint = usePaintGesture(game, phase === "play", reportBoardError);
  // Arriving to learn it: straight into the practice round, as soon as the board can.
  const entry = usePracticeEntry(practice.seen, results?.length, phase !== "loading", () =>
    begin(true),
  );

  const asked = pairIndex < 0 ? null : (practising ? RISE_PRACTICE : questions).at(pairIndex);
  const result = run ? describeRise(run, questions, day) : null;
  const sharing = useRiseShare(game, result);

  return {
    day: formatRiseDay(day),
    game,
    reportBoardError,
    paint,
    phase,
    stage: size ? riseStage(size.width, size.height) : null,
    onLayout: (next: Size) => setSize(next),
    /** The question rising now, and where it is in the day — or the practice. */
    question: phase === "play" ? (asked?.question ?? null) : null,
    progress: practising
      ? pairIndex < 0
        ? "PRACTICE"
        : `PRACTICE ${pairIndex + 1} OF ${RISE_PRACTICE.length}`
      : asked
        ? `${pairIndex + 1} OF ${questions.length}`
        : null,
    result,
    start: () => begin(false),
    /** The coach over the practice round: its words, where it points, and its buttons. */
    coach: practising
      ? {
          step: coach.step,
          copy: coach.copy,
          pointer: coach.pointer,
          onContinue: () => {
            tapFeedback();
            coach.onContinue();
          },
          // Into today's six — or, played already, back to how today went.
          onPlayDay: () => {
            if (!dayDone) return begin(false);
            tapFeedback();
            coach.end();
          },
        }
      : null,
    /** Whether it opens into the practice round, and whether that's known yet. */
    entry,
    /** Share: the sheet of posters, and sending one on. */
    sharing,
    /** Development builds only: forgets today's run, and sets today's six up again. */
    restart:
      __DEV__ && env.variant === "development"
        ? async () => {
            await forget(day);
            coach.end();
            setStarted(false);
            setFinished(null);
            setPairIndex(-1);
            setRound((current) => current + 1);
          }
        : null,
  };
}
