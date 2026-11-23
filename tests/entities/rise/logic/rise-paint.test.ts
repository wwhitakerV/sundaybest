import { beginStroke, endStroke, moveStroke } from "@/entities/rise/logic/rise-paint";
import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";
import { advanceRise, startRise } from "@/entities/rise/logic/rise-step";

function risingGame() {
  const game = newRiseGame(riseStage(375, 600), [
    { question: "Which is a fruit?", answers: ["Apple", "Brick"], right: 0 },
  ]);
  startRise(game);
  advanceRise(game, 16);
  for (let t = 0; t < 2000; t += 16) advanceRise(game, 16);
  return game;
}

describe("a stroke too short to mark", () => {
  it("is counted when a tap lands on a balloon and lifts", () => {
    const game = risingGame();
    const brick = game.balloons[1]!;
    beginStroke(game, brick.x, brick.y);
    endStroke(game);
    expect(game.events.touches).toBe(1);
    expect(game.events.shortStrokes).toBe(1);
    expect(game.events.marks).toBe(0);
  });

  it("isn't counted for a stroke that marks", () => {
    const game = risingGame();
    const brick = game.balloons[1]!;
    const { x, y } = brick;
    beginStroke(game, x - 30, y);
    for (let dx = -25; dx <= 30; dx += 5) moveStroke(game, x + dx, y);
    endStroke(game);
    expect(game.events.marks).toBe(1);
    expect(game.events.shortStrokes).toBe(0);
  });
});
