import { washReach } from "@/features/progress/logic/wash-reach";

describe("washReach", () => {
  it("reaches the corners from the middle of the screen: half its diagonal", () => {
    expect(washReach({ x: 150, y: 200 }, { width: 300, height: 400 })).toBe(250);
  });

  it("reaches the furthest corner from a point off the middle", () => {
    expect(washReach({ x: 0, y: 0 }, { width: 300, height: 400 })).toBe(500);
  });
});
