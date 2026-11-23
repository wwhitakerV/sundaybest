import type * as RiseBalloons from "@/entities/rise/logic/rise-balloons";

// The entity's index loads its board, which Jest can't: the pointer needs only the rise's timing.
jest.mock("@/entities/rise", () =>
  jest.requireActual<typeof RiseBalloons>("@/entities/rise/logic/rise-balloons"),
);

import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";
import { advanceRise, startRise } from "@/entities/rise/logic/rise-step";
import { coachPaintAt, coachPointer, POINTER } from "@/features/rise/logic/coach-pointer";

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

  it("scribbles over the wrong answer, top to bottom, across it", () => {
    const xs = pointer.scribble.map((p) => p.x);
    const ys = pointer.scribble.map((p) => p.y);
    const halfW = stage.balloonW / 2;
    expect(pointer.scribble.length).toBeGreaterThanOrEqual(20);
    expect(Math.min(...xs)).toBeLessThan(brick.x - halfW * 0.25);
    expect(Math.max(...xs)).toBeGreaterThan(brick.x + halfW * 0.25);
    expect(Math.min(...xs)).toBeGreaterThan(brick.x - halfW);
    expect(Math.max(...xs)).toBeLessThan(brick.x + halfW);
    expect(Math.min(...ys)).toBeGreaterThan(brick.y - halfH);
    expect(Math.max(...ys)).toBeLessThan(brick.y + halfH);
    expect(ys.at(-1)!).toBeGreaterThan(ys[0]!);
  });

  it("puts the sticker under the wrong answer, on the board", () => {
    expect(Math.abs(pointer.sticker.centerX - brick.x)).toBeLessThan(stage.balloonW / 2);
    expect(pointer.sticker.centerX + POINTER.stickerHalf).toBeLessThanOrEqual(stage.width);
    expect(pointer.sticker.top).toBeGreaterThan(brick.y + halfH);
    expect(pointer.sticker.top + POINTER.stickerRoom).toBeLessThanOrEqual(stage.height + 1);
  });
});
