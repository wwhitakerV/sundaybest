import { burstBalloon, stepDamage } from "@/entities/rise/logic/rise-damage";
import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";

function board() {
  return newRiseGame(riseStage(393, 640), [
    { question: "a", answers: ["A", "B"], right: 0 },
    { question: "b", answers: ["C", "D"], right: 0 },
  ]);
}

/** Where a burst's big blot landed: its first splat. */
function blotAt(index: number) {
  const game = board();
  const b = game.balloons[index]!;
  b.x = 280;
  b.y = 240;
  burstBalloon(game, index);
  return { x: game.splats[0]!, y: game.splats[1]!, r: game.splats[2]!, stage: game.stage };
}

describe("a burst's blot", () => {
  it("lands somewhere of its own each time, even from the same place", () => {
    const first = blotAt(1);
    const second = blotAt(3);
    expect(first.x === second.x && first.y === second.y).toBe(false);
  });

  it("stays near where the balloon burst, so it still reads as its own", () => {
    for (const index of [1, 3]) {
      const blot = blotAt(index);
      expect(Math.abs(blot.x - 280)).toBeLessThan(blot.stage.balloonW * 0.4);
      expect(Math.abs(blot.y - 240)).toBeLessThan(blot.stage.balloonH * 0.35);
    }
  });
});

describe("keeping text clear", () => {
  it("lets big drops never land in a kept-clear area, though small specks may", () => {
    const game = board();
    game.stage.keepClear = [0, 0, 393, 640];
    game.time = 0;
    game.drops = [
      { x: 100, y: 100, vx: 0, vy: 0, r: 6, landAt: 0 },
      { x: 120, y: 100, vx: 0, vy: 0, r: 1.2, landAt: 0 },
    ];
    stepDamage(game, 16);
    const radii = [];
    for (let i = 2; i < game.splats.length; i += 5) radii.push(game.splats[i]!);
    expect(radii).toContain(1.2);
    expect(radii.some((r) => r >= 6)).toBe(false);
  });
});
