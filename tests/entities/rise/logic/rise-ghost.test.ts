import { ghostStroke } from "@/entities/rise/logic/rise-ghost";
import { timeMark } from "@/entities/rise/logic/rise-pen";
import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";
import { advanceRise, startRise } from "@/entities/rise/logic/rise-step";

const MARK = timeMark([[-0.5, -0.1, 0.3, -0.3, -0.2, 0.1, 0.45, -0.05, 0.0, 0.3]], 0).strokes[0]!;

function frozen() {
  const game = newRiseGame(riseStage(393, 640), [
    { question: "Which is a fruit?", answers: ["Apple", "Brick"], right: 0 },
  ]);
  startRise(game);
  while (game.time < 2800) advanceRise(game, 16);
  return game;
}

describe("ghostStroke", () => {
  it("paints the mark with the game's own brush, without touching the game", () => {
    const game = frozen();
    const before = JSON.stringify(game);
    const ghost = ghostStroke(game, 1, MARK);
    expect(JSON.stringify(game)).toBe(before);
    expect(ghost.paint.length).toBeGreaterThan(4 * 8);
    expect(ghost.paint.length % 4).toBe(0);
  });

  it("says how much of the paint is down at each step of the pen, never less than before", () => {
    const ghost = ghostStroke(frozen(), 1, MARK);
    expect(ghost.dabs).toHaveLength(ghost.path.length);
    for (let i = 1; i < ghost.dabs.length; i += 1) {
      expect(ghost.dabs[i]!).toBeGreaterThanOrEqual(ghost.dabs[i - 1]!);
    }
    expect(ghost.dabs.at(-1)! * 4).toBe(ghost.paint.length);
  });

  it("traces the pen on the balloon, on screen", () => {
    const game = frozen();
    const brick = game.balloons[1]!;
    const ghost = ghostStroke(game, 1, MARK);
    for (const point of ghost.path) {
      expect(Math.abs(point.x - brick.x)).toBeLessThan(game.stage.balloonW / 2);
      expect(Math.abs(point.y - brick.y)).toBeLessThan(game.stage.balloonH / 2);
    }
  });
});
