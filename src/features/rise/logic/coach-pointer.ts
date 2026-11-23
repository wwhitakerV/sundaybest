import { riseTimeAt, type RiseGame } from "@/entities/rise";

type Point = { x: number; y: number };

/**
 * Where the coach points, in points: the question's room under the line (two
 * lines of it), the air between it and the pair, the sticker's room under the
 * wrong answer and its half-width, and the scribble — its sweeps across the
 * balloon, how far across and down it reaches (shares of the balloon), and
 * the points along each sweep, for the ghost finger to follow smoothly.
 */
export const POINTER = {
  questionRoom: 96,
  air: 8,
  stickerRoom: 76,
  stickerGap: 6,
  stickerHalf: 100,
  sweeps: 5,
  reach: 0.55,
  from: -0.45,
  to: 0.35,
  perSweep: 8,
};

export type CoachPointer = {
  /** The ghost paint's scribble over the wrong answer, top to bottom. */
  scribble: Point[];
  /** Where the "paint over the wrong one" sticker sits: centred under the wrong answer. */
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
 * Where the coach points on the frozen board, for pair `index`: a scribble
 * over its wrong answer — sweeping across it, side to side, top to bottom,
 * as a hand paints over something — and the sticker's place under it. Read
 * once, on the UI thread, as it freezes.
 */
export function coachPointer(game: RiseGame, index: number): CoachPointer {
  "worklet";
  const { stage } = game;
  const pair = game.pairs[index]!;
  const wrong = game.balloons[index * 2 + (pair.right === 0 ? 1 : 0)]!;
  const halfW = (stage.balloonW * wrong.scale) / 2;
  const halfH = (stage.balloonH * wrong.scale) / 2;
  const corners: Point[] = [];
  for (let i = 0; i <= POINTER.sweeps; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const down = POINTER.from + ((POINTER.to - POINTER.from) * i) / POINTER.sweeps;
    corners.push({ x: wrong.x + side * halfW * POINTER.reach, y: wrong.y + down * halfH });
  }
  const scribble: Point[] = [corners[0]!];
  for (let i = 1; i < corners.length; i += 1) {
    const a = corners[i - 1]!;
    const b = corners[i]!;
    for (let k = 1; k <= POINTER.perSweep; k += 1) {
      const t = k / POINTER.perSweep;
      scribble.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  const centerX = Math.min(
    stage.width - POINTER.stickerHalf,
    Math.max(POINTER.stickerHalf, wrong.x),
  );
  const top = Math.min(wrong.y + halfH + POINTER.stickerGap, stage.height - POINTER.stickerRoom);
  return { scribble, sticker: { centerX, top } };
}
