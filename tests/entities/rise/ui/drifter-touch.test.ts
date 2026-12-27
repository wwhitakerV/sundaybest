import {
  drifterEntry,
  drifterGame,
  holdDrifter,
  stepDrifter,
  touchesDrifter,
} from "@/entities/rise/ui/drifter";

const ENTRY = drifterEntry(() => 0.5);
const page = () => drifterGame(390, 500, "Paris", "+2.9s", ENTRY);

/** The page's balloon after `ms` of drifting, a frame at a time. */
function drifted(ms: number, rose = true) {
  const game = page();
  for (let at = 16; at <= ms; at += 16) stepDrifter(game, rose, at, 16);
  return game;
}

describe("touchesDrifter", () => {
  it.each([0, 500, 1500])("takes a finger on the balloon's middle, %sms in", (ms) => {
    const game = drifted(ms);
    const b = game.balloons[0]!;

    expect(touchesDrifter(game, b.x, b.y)).toBe(true);
  });

  it("lets a touch far from it go on to the page", () => {
    const game = drifted(500);
    const b = game.balloons[0]!;

    expect(touchesDrifter(game, b.x + 200, b.y - 300)).toBe(false);
  });

  it("is held where it was taken", () => {
    const game = drifted(500);
    const b = game.balloons[0]!;
    holdDrifter(game, b.x, b.y);

    expect(b.held).toBe(true);
  });
});
