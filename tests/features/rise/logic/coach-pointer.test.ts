import type * as RiseBalloons from "@/entities/rise/logic/rise-balloons";
import type * as RiseGhost from "@/entities/rise/logic/rise-ghost";
import type * as RisePen from "@/entities/rise/logic/rise-pen";

// The entity's index loads its board, which Jest can't: the pointer needs only its logic.
jest.mock("@/entities/rise", () => ({
  ...jest.requireActual<typeof RiseBalloons>("@/entities/rise/logic/rise-balloons"),
  ...jest.requireActual<typeof RiseGhost>("@/entities/rise/logic/rise-ghost"),
  ...jest.requireActual<typeof RisePen>("@/entities/rise/logic/rise-pen"),
}));

import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";
import { advanceRise, startRise } from "@/entities/rise/logic/rise-step";
import {
  COACH_MARK,
  coachPaintAt,
  coachPointer,
  POINTER,
} from "@/features/rise/logic/coach-pointer";

function frozen(width: number, height: number) {
  const stage = riseStage(width, height);
  const game = newRiseGame(stage, [
    { question: "Which is a fruit?", answers: ["Apple", "Brick"], right: 0 },
  ]);
  const at = coachPaintAt(stage, game.pairs[0]!.riseMs);
  startRise(game);
  while (game.time < at) advanceRise(game, Math.min(16, at - game.time));
  return game;
}

describe.each([
  [375, 560],
  [393, 640],
  [430, 720],
])("on a %ix%i board", (width, height) => {
  const game = frozen(width, height);
  const { stage } = game;
  const [apple, brick] = [game.balloons[0]!, game.balloons[1]!];
  const halfH = stage.balloonH / 2;
  const pointer = coachPointer(game, 0);

  it("freezes the pair whole on the board, under the question, with room beneath it", () => {
    for (const balloon of [apple, brick]) {
      expect(balloon.y - halfH).toBeGreaterThanOrEqual(stage.lineY + POINTER.questionRoom - 12);
      expect(balloon.y + halfH + POINTER.stickerRoom).toBeLessThanOrEqual(stage.height);
    }
  });

  it("draws a mark on the wrong answer, with the game's own paint, for the ghost finger", () => {
    const halfW = stage.balloonW / 2;
    expect(pointer.wrong).toBe(1);
    expect(pointer.paint.length).toBeGreaterThan(0);
    expect(pointer.path.length).toBeGreaterThanOrEqual(20);
    for (const point of pointer.path) {
      expect(Math.abs(point.x - brick.x)).toBeLessThan(halfW);
      expect(Math.abs(point.y - brick.y)).toBeLessThan(halfH);
    }
  });

  it("puts the sticker under the wrong answer, on the board", () => {
    expect(Math.abs(pointer.sticker.centerX - brick.x)).toBeLessThan(stage.balloonW / 2);
    expect(pointer.sticker.centerX + POINTER.stickerHalf).toBeLessThanOrEqual(stage.width);
    expect(pointer.sticker.top).toBeGreaterThan(brick.y + halfH);
    expect(pointer.sticker.top + POINTER.stickerRoom).toBeLessThanOrEqual(stage.height + 1);
  });
});

describe("COACH_MARK", () => {
  const xs = COACH_MARK.points.filter((_, i) => i % 2 === 0);
  const ys = COACH_MARK.points.filter((_, i) => i % 2 === 1);

  it("is a hand's quick mark, curved, not a few straight lines", () => {
    expect(xs.length).toBeGreaterThanOrEqual(12);
  });

  it("marks the balloon without covering it: well inside its sides, and through only its middle", () => {
    expect(Math.max(...xs.map(Math.abs))).toBeLessThan(0.6);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.65);
  });
});

describe("pointing at the right answer, for a wrong pick on purpose", () => {
  it("marks the right answer's balloon instead", () => {
    const game = frozen(393, 640);
    expect(coachPointer(game, 0, "right").wrong).toBe(0);
  });
});
