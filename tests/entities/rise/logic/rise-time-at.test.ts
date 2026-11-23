import { riseTimeAt } from "@/entities/rise/logic/rise-balloons";
import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";
import { advanceRise, startRise } from "@/entities/rise/logic/rise-step";

describe("riseTimeAt", () => {
  it("is when a rising pair's balloons are centred at a height, give or take their bob", () => {
    const stage = riseStage(393, 640);
    const game = newRiseGame(stage, [
      { question: "Which is a fruit?", answers: ["Apple", "Brick"], right: 0 },
    ]);
    const y = 400;
    const at = riseTimeAt(stage, game.pairs[0]!.riseMs, y);
    startRise(game);
    while (game.time < at) advanceRise(game, Math.min(16, at - game.time));
    expect(Math.abs(game.balloons[0]!.y - y)).toBeLessThan(12);
    expect(Math.abs(game.balloons[1]!.y - y)).toBeLessThan(12);
  });

  it("is the end of the rise at the line, and earlier lower down", () => {
    const stage = riseStage(393, 640);
    expect(riseTimeAt(stage, 5000, stage.lineY + stage.balloonH / 2)).toBeCloseTo(5000);
    expect(riseTimeAt(stage, 5000, 500)).toBeLessThan(riseTimeAt(stage, 5000, 400));
  });
});
