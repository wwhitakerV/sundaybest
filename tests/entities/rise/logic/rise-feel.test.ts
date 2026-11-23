import { FEEL, gainLift, savedCount, skyNow, skyStrength } from "@/entities/rise/logic/rise-feel";
import { MODE } from "@/entities/rise/logic/rise-rules";
import { newRiseGame, riseStage } from "@/entities/rise/logic/rise-setup";

describe("gainLift", () => {
  it("starts small, on the balloon", () => {
    expect(gainLift(0).rise).toBeCloseTo(0);
    expect(gainLift(0).scale).toBeCloseTo(FEEL.gainFromScale);
  });

  it("springs past where it settles, as it rises", () => {
    const peak = Math.max(...Array.from({ length: 50 }, (_, i) => gainLift(i / 50).rise));
    expect(peak).toBeGreaterThan(1);
  });

  it("pops to past full size, then settles", () => {
    const scales = Array.from({ length: 50 }, (_, i) => gainLift(i / 50).scale);
    expect(Math.max(...scales)).toBeGreaterThan(1);
    expect(gainLift(0.5).scale).toBe(1);
  });

  it("ends where it settles, at full size", () => {
    expect(gainLift(1).rise).toBeCloseTo(1);
    expect(gainLift(1).scale).toBe(1);
  });
});

describe("skyStrength", () => {
  it("is faint before anything's saved", () => {
    expect(skyStrength(0)).toBeCloseTo(FEEL.skyBase);
  });

  it("deepens with each balloon saved", () => {
    expect(skyStrength(3)).toBeGreaterThan(skyStrength(2));
  });

  it("is whole with all six saved, and never more", () => {
    expect(skyStrength(6)).toBeCloseTo(1);
    expect(skyStrength(9)).toBe(1);
  });
});

describe("skyNow", () => {
  it("is the sky's strength for the balloons saved on the board so far", () => {
    const game = newRiseGame(riseStage(375, 600), [
      { question: "Which is a fruit?", answers: ["Apple", "Brick"], right: 0 },
      { question: "Which is frozen water?", answers: ["Ice", "Steam"], right: 0 },
    ]);
    expect(skyNow(game)).toBeCloseTo(skyStrength(0));
    game.balloons[0]!.mode = MODE.free;
    game.balloons[2]!.mode = MODE.free;
    expect(skyNow(game)).toBeCloseTo(skyStrength(2));
  });
});

describe("savedCount", () => {
  it("counts the balloons saved into the sky so far — what the sky's darkness steps by", () => {
    const game = newRiseGame(riseStage(375, 600), [
      { question: "Which is a fruit?", answers: ["Apple", "Brick"], right: 0 },
      { question: "Which is frozen water?", answers: ["Ice", "Steam"], right: 0 },
    ]);
    expect(savedCount(game)).toBe(0);
    game.balloons[0]!.mode = MODE.free;
    game.balloons[2]!.mode = MODE.free;
    expect(savedCount(game)).toBe(2);
  });
});
