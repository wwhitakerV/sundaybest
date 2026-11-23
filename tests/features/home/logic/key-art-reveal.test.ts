import { REVEAL_AHEAD, revealTo } from "@/features/home/logic/key-art-reveal";

const path = [
  { x: 0, y: 0 },
  { x: 10, y: 0 },
  { x: 10, y: 20 },
];

describe("revealTo", () => {
  it("shows the paint down to just past the fingertip as it goes", () => {
    expect(revealTo(path, 0.75, 200)).toBe(10 + REVEAL_AHEAD);
  });

  it("never runs back up as the stroke turns", () => {
    const zig = [
      { x: 0, y: 0 },
      { x: 0, y: 30 },
      { x: 0, y: 10 },
    ];
    expect(revealTo(zig, 1 - 1e-9, 200)).toBeCloseTo(30 + REVEAL_AHEAD);
  });

  it("shows all of it once the stroke's done", () => {
    expect(revealTo(path, 1, 200)).toBe(200);
  });
});
