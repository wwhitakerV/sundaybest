import { MODE, OUTCOME } from "@/entities/rise/logic/rise-rules";
import { riseKeyArt } from "@/entities/rise/logic/rise-key-art";
import { RISE_TUTORIAL_PAIR, TUTORIAL_WRONG_SIDE } from "@/entities/rise/logic/rise-tutorial";

describe("riseKeyArt", () => {
  const art = riseKeyArt(343, 268);
  const { game, bare, pair } = art;
  const { lineY, balloonH } = game.stage;
  const key = game.pairs[pair]!;
  const right = game.balloons[pair * 2 + key.right]!;
  const wrong = game.balloons[pair * 2 + TUTORIAL_WRONG_SIDE]!;

  it("is the walkthrough's pair, asked, after two already played", () => {
    expect(pair).toBe(2);
    expect(art.question).toBe(RISE_TUTORIAL_PAIR.question);
  });

  it("catches the pair just under the line: the moment before it reaches it", () => {
    expect(right.y).toBeGreaterThan(lineY);
    expect(right.y - lineY).toBeLessThan(balloonH * 1.2);
    expect(right.mode).toBe(MODE.rising);
  });

  it("has the wrong one painted over and marked", () => {
    expect(wrong.paint.length).toBeGreaterThan(0);
    expect(key.marked).toBe(TUTORIAL_WRONG_SIDE);
  });

  it("shows what's at stake: a missed pair's black mess, and a saved one in the sky", () => {
    expect(game.pairs[0]!.outcome).toBe(OUTCOME.missed);
    expect(game.splats.length).toBeGreaterThan(0);
    expect(game.pairs[1]!.outcome).toBe(OUTCOME.right);
    const saved = game.balloons[2 + game.pairs[1]!.right]!;
    expect(saved.y).toBeLessThan(lineY);
  });

  it("has a bare twin: the same moment, the paint not yet on", () => {
    const bareWrong = bare.balloons[pair * 2 + TUTORIAL_WRONG_SIDE]!;
    expect(bareWrong.paint).toHaveLength(0);
    expect(bareWrong.x).toBeCloseTo(wrong.x);
    expect(bareWrong.y).toBeCloseTo(wrong.y);
    expect(bare.splats).toEqual(game.splats);
  });

  it("draws the stroke across the wrong one, the fingertip at its end", () => {
    const half = game.stage.balloonW / 2;
    for (const point of [art.stroke.from, art.stroke.to]) {
      expect(Math.abs(point.x - wrong.x)).toBeLessThan(half);
    }
    expect(art.finger).toEqual(art.stroke.to);
  });

  it("traces the stroke for the fingertip to follow, end to end, top to bottom", () => {
    expect(art.path.length).toBeGreaterThan(10);
    expect(art.path[0]).toEqual(art.stroke.from);
    expect(art.path.at(-1)).toEqual(art.stroke.to);
    expect(art.path.at(-1)!.y).toBeGreaterThan(art.path[0]!.y);
  });
});
