import { reliefStrength } from "@/features/progress/logic/relief-strength";

describe("reliefStrength", () => {
  it("draws a plan of the usual 350 marks at full strength", () => {
    expect(reliefStrength(350)).toBe(1);
  });

  it("never draws fewer marks stronger: they overlap less, so need no room", () => {
    expect(reliefStrength(100)).toBe(1);
  });

  it("draws more marks lower, as many times as there are more of them", () => {
    expect(reliefStrength(700)).toBeCloseTo(0.5, 9);
  });
});
