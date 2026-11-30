import {
  SEAMS_FROM,
  crackTurn,
  shellCracked,
  shellOpened,
} from "@/entities/sculpture/logic/sculpture-cracks";

const plan = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;

describe("crackTurn", () => {
  it("is the same for a plan every time", () => {
    expect(crackTurn(plan(1), 1)).toEqual(crackTurn(plan(1), 1));
  });

  it("starts the cracks somewhere round the ball, not past a whole turn", () => {
    const { around } = crackTurn(plan(1), 1);
    expect(around).toBeGreaterThanOrEqual(0);
    expect(around).toBeLessThan(1);
  });

  it("turns each plan's cracks its own way: round, mirrored and upside down", () => {
    const turns = Array.from({ length: 40 }, (_, index) => crackTurn(plan(index), 1));
    expect(new Set(turns.map((turn) => turn.around.toFixed(6))).size).toBe(40);
    expect(new Set(turns.map((turn) => turn.mirror))).toEqual(new Set([1, -1]));
    expect(new Set(turns.map((turn) => turn.flip))).toEqual(new Set([1, -1]));
  });
});

describe("shellOpened", () => {
  it("stays whole through the whole plan, its last day too", () => {
    expect(shellOpened(0.5)).toBe(0);
    expect(shellOpened(6.5 / 7)).toBe(0);
    expect(shellOpened(34 / 35)).toBe(0);
  });

  it("breaks open only once the plan's last step is done", () => {
    expect(shellOpened(1)).toBe(1);
    expect(shellOpened(1)).toBe(1);
    expect(shellOpened(0.8)).toBe(0);
  });

  it("never opens further than whole", () => {
    expect(shellOpened(1.4)).toBe(1);
  });
});

describe("shellCracked", () => {
  it("has no cracks before anything's done", () => {
    expect(shellCracked(0, 7)).toBe(0);
  });

  it("cracks right away: the first step shows plainly more than its share", () => {
    expect(shellCracked(1 / 35, 7)).toBeGreaterThan(3 / 35);
  });

  it("has every crack of the art open by the last day, its breaking seams still to come", () => {
    expect(shellCracked(6 / 7, 7)).toBeCloseTo(SEAMS_FROM, 9);
  });

  it("opens the breaking seams across the last day, as the shell breaks apart", () => {
    expect(shellCracked(6.5 / 7, 7)).toBeGreaterThan(SEAMS_FROM);
    expect(shellCracked(1, 7)).toBe(1);
  });

  it("cracks a one-day plan across its steps", () => {
    expect(shellCracked(0.5, 1)).toBeGreaterThan(0);
    expect(shellCracked(1, 1)).toBe(1);
  });

  it("only ever cracks further as more is done", () => {
    let before = 0;
    for (let done = 0; done <= 1; done += 0.01) {
      const now = shellCracked(done, 5);
      expect(now).toBeGreaterThanOrEqual(before);
      before = now;
    }
  });
});
