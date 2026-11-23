import { SURGE, surgeStep, surgeTicks } from "@/entities/rise/logic/rise-surge";
import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";
import { startRise } from "@/entities/rise/logic/rise-step";
import { sixPairs } from "@tests/factories/rise";

/** A game of six, started, at `time`. */
function gameAt(time: number) {
  const game = newRiseGame(riseStage(390, 390), sixPairs());
  startRise(game);
  game.time = time;
  return game;
}

describe("surgeTicks", () => {
  it("starts its window 1.5 seconds before the line", () => {
    expect(surgeTicks(5000)[0]!.at).toBe(5000 - SURGE.windowMs);
  });

  it("ticks only before the line", () => {
    expect(surgeTicks(5000).every((tick) => tick.at < 5000)).toBe(true);
  });

  it("ticks closer and closer together, from 140ms apart", () => {
    const at = surgeTicks(5000).map((tick) => tick.at);
    const gaps = at.slice(1).map((time, index) => time - at[index]!);
    expect(gaps[0]).toBe(SURGE.firstGapMs);
    expect(gaps.every((gap, index) => index === 0 || gap <= gaps[index - 1]!)).toBe(true);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(SURGE.lastGapMs);
  });

  it("grows from light to full strength", () => {
    const levels = surgeTicks(5000).map((tick) => tick.level);
    expect(levels[0]).toBeCloseTo(SURGE.firstLevel);
    expect(levels.every((level, index) => index === 0 || level >= levels[index - 1]!)).toBe(true);
    expect(Math.max(...levels)).toBeLessThanOrEqual(1);
    expect(levels.at(-1)).toBeGreaterThan(0.9);
  });

  it("moves its window with a shorter rise", () => {
    expect(surgeTicks(4000)[0]!.at).toBe(2500);
  });
});

describe("surgeStep", () => {
  it("is still before the window", () => {
    expect(surgeStep(gameAt(3000))).toBeNull();
  });

  it("is on the first tick as the window opens", () => {
    expect(surgeStep(gameAt(3500))).toEqual({ pair: 0, tick: 0, level: SURGE.firstLevel });
  });

  it("stops dead at the line", () => {
    expect(surgeStep(gameAt(5000))?.pair).not.toBe(0);
  });

  it("surges in the last pair's own, shorter window", () => {
    // The last pair starts at 24500 and rises in 4000: its window opens at 27000.
    expect(surgeStep(gameAt(26900))).toBeNull();
    expect(surgeStep(gameAt(27000))).toMatchObject({ pair: 5, tick: 0 });
  });

  it("is still before the game has started", () => {
    const game = newRiseGame(riseStage(390, 390), sixPairs());
    game.time = 3500;
    expect(surgeStep(game)).toBeNull();
  });
});
