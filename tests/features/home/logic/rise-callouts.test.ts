import { riseKeyArt } from "@/entities/rise/logic/rise-key-art";
import { RISE_TUTORIAL_PAIR, TUTORIAL_WRONG_SIDE } from "@/entities/rise/logic/rise-tutorial";
import { riseCallouts } from "@/features/home/logic/rise-callouts";

describe("riseCallouts", () => {
  const width = 343;
  const height = Math.round(width * 0.78);
  const { game, pair } = riseKeyArt(width, height);
  const callouts = riseCallouts(game, pair);
  const right = game.balloons[pair * 2 + RISE_TUTORIAL_PAIR.right]!;
  const wrong = game.balloons[pair * 2 + TUTORIAL_WRONG_SIDE]!;

  it("centres the rise callout on the correct answer, in the sky just above the line", () => {
    expect(callouts.rise.centerX).toBe(right.x);
    expect(callouts.rise.bottom).toBe(height - game.stage.lineY + 8);
  });

  it("centres the paint callout on the wrong answer, just under it", () => {
    expect(callouts.paint.centerX).toBe(wrong.x);
    expect(callouts.paint.top).toBeGreaterThan(wrong.y + game.stage.balloonH / 2);
  });

  it("keeps the paint callout on the art", () => {
    expect(callouts.paint.top).toBeLessThanOrEqual(height - 70);
  });

  it("asks the question in the sky on the side away from the rise callout", () => {
    expect(callouts.question.side).toBe(right.x < width / 2 ? "right" : "left");
  });

  it("asks it at the art's top with no extra sky", () => {
    expect(callouts.question.top).toBe(0);
  });

  it("asks it down in the extra sky, its top open, the saved resting below the room", () => {
    const roomy = riseKeyArt(width, height + 72, 72);
    expect(riseCallouts(roomy.game, roomy.pair, 72).question.top).toBe(24);
  });
});
