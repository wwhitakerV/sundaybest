import { ghostStroke, riseTimeAt, timeMark, type RiseGame } from "@/entities/rise";

type Point = { x: number; y: number };

/**
 * Where the coach points, in points: the question's room under the line (two
 * lines of it), the air between it and the pair, and the sticker's room under
 * the wrong answer, its gap and its half-width.
 */
export const POINTER = {
  questionRoom: 96,
  air: 8,
  stickerRoom: 76,
  stickerGap: 6,
  stickerHalf: 100,
};

/**
 * The mark the ghost finger draws, in the balloon's shares: a quick, loose
 * Z across its middle, as a hand dashes one off — enough to read as a mark,
 * never covering the balloon, its answer still showing.
 */
const MARK_CORNERS = [-0.52, -0.24, 0.46, -0.12, -0.42, 0.12, 0.44, 0.28];
/** How many times the corners are rounded off (Chaikin): curved, as a hand moves. */
const MARK_ROUNDING = 2;

/** A stroke's corners rounded off once: each line cut a quarter in from either end, its ends kept. */
function roundOnce(points: readonly number[]): number[] {
  const out = [points[0]!, points[1]!];
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax, ay, bx, by] = [points[i]!, points[i + 1]!, points[i + 2]!, points[i + 3]!];
    out.push(
      ax * 0.75 + bx * 0.25,
      ay * 0.75 + by * 0.25,
      ax * 0.25 + bx * 0.75,
      ay * 0.25 + by * 0.75,
    );
  }
  out.push(points.at(-2)!, points.at(-1)!);
  return out;
}

/** The coach's mark, curved and timed as the game's pen draws (`timeMark`). */
export const COACH_MARK = timeMark(
  [
    Array.from({ length: MARK_ROUNDING }).reduce<number[]>(
      (points) => roundOnce(points),
      MARK_CORNERS,
    ),
  ],
  0,
).strokes[0]!;

export type CoachPointer = {
  /** The balloon it points at, on the board: the wrong answer — or the right one, for a wrong pick on purpose. */
  wrong: number;
  /** The ghost mark: the game's own paint for it (`ghostStroke`), how much is down at each step, and the pen's path. */
  paint: number[];
  dabs: number[];
  path: Point[];
  /** Where the "draw any mark on the wrong one" sticker sits: centred under the wrong answer. */
  sticker: { centerX: number; top: number };
};

/**
 * When the coach stops the first pair: wholly on the board, just under the
 * question, so the question reads above it and the sticker fits under it.
 */
export function coachPaintAt(stage: RiseGame["stage"], riseMs: number): number {
  const halfH = stage.balloonH / 2;
  const underQuestion = stage.lineY + POINTER.questionRoom + POINTER.air + halfH;
  const stickerFits = stage.height - POINTER.stickerRoom - halfH;
  return riseTimeAt(stage, riseMs, Math.min(underQuestion, stickerFits));
}

/**
 * Where the coach points on the frozen board, for pair `index`: the mark it
 * shows on its `target` — the wrong answer, or the right one when it asks
 * for a wrong pick on purpose — painted by the game's own brush, as a real
 * one would be (`ghostStroke`) — and the sticker's place under it. Read
 * once, on the UI thread, as it freezes.
 */
export function coachPointer(
  game: RiseGame,
  index: number,
  target: "wrong" | "right" = "wrong",
): CoachPointer {
  "worklet";
  const { stage } = game;
  const pair = game.pairs[index]!;
  const wrongSide = pair.right === 0 ? 1 : 0;
  const wrongIndex = index * 2 + (target === "wrong" ? wrongSide : pair.right);
  const wrong = game.balloons[wrongIndex]!;
  const halfH = (stage.balloonH * wrong.scale) / 2;
  const ghost = ghostStroke(game, wrongIndex, COACH_MARK);
  const centerX = Math.min(
    stage.width - POINTER.stickerHalf,
    Math.max(POINTER.stickerHalf, wrong.x),
  );
  const top = Math.min(wrong.y + halfH + POINTER.stickerGap, stage.height - POINTER.stickerRoom);
  return { wrong: wrongIndex, ...ghost, sticker: { centerX, top } };
}
