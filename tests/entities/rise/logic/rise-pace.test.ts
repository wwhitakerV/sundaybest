import { RISE, riseMsOf } from "@/entities/rise/logic/rise-rules";
import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";
import { keptMs } from "@/entities/rise/logic/rise-step";
import { sixPairs } from "@tests/factories/rise";

const stage = riseStage(390, 390);

describe("RISE's pace", () => {
  it("rises the first four pairs in five seconds and the last two faster", () => {
    expect(RISE.pace).toEqual([5000, 5000, 5000, 5000, 4500, 4000]);
  });

  it("takes the last pace for any pair past the pace's end", () => {
    expect(riseMsOf(RISE.pace, 9)).toBe(4000);
  });
});

describe("newRiseGame", () => {
  it("gives each pair its rise from the pace", () => {
    const game = newRiseGame(stage, sixPairs());
    expect(game.pairs.map((pair) => pair.riseMs)).toEqual([5000, 5000, 5000, 5000, 4500, 4000]);
  });

  it("starts each pair as the one before reaches the line", () => {
    const game = newRiseGame(stage, sixPairs());
    expect(game.pairs.map((pair) => pair.start)).toEqual([0, 5000, 10000, 15000, 20000, 24500]);
  });

  it("rises a run of the old pace as it was played: five seconds each", () => {
    const game = newRiseGame(stage, sixPairs(), RISE.legacyPace);
    expect(game.pairs.map((pair) => pair.start)).toEqual([0, 5000, 10000, 15000, 20000, 25000]);
  });
});

describe("keptMs", () => {
  it("keeps what was left of a shorter rise", () => {
    expect(keptMs(1000, 4000)).toBe(3000);
  });

  it("keeps it to the tenth", () => {
    expect(keptMs(1049, 5000)).toBe(4000);
  });
});
