import { openEntrance } from "@/features/progress/logic/open-entrance";
import { motion } from "@/theme";

const { enterFrom } = motion.planObject;

describe("openEntrance", () => {
  it("shows nothing before it starts", () => {
    expect(openEntrance(0, false).opacity).toBe(0);
  });

  it("starts its pieces a little larger than they rest", () => {
    expect(openEntrance(0, false).scale).toBe(enterFrom);
  });

  it("ends whole and at its own size", () => {
    expect(openEntrance(1, false)).toEqual({ opacity: 1, scale: 1 });
  });

  it("eases its pieces in as it fades in", () => {
    const half = openEntrance(0.5, false);
    expect(half.opacity).toBe(0.5);
    expect(half.scale).toBeCloseTo(1 + (enterFrom - 1) / 2);
  });

  it("only fades under Reduce Motion", () => {
    expect(openEntrance(0, true).scale).toBe(1);
  });
});
