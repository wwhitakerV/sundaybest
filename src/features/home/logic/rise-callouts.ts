import type { RiseGame } from "@/entities/rise";

/** How far above the line the rise callout sits, and below the wrong answer the paint one. */
const ABOVE_LINE = 8;
const UNDER_BALLOON = 6;
/** Room kept for the paint callout at the art's foot: its arrow, two lines, and a little air. */
const FOOT_ROOM = 70;

type Side = "left" | "right";

/**
 * Where the key art's callouts go, from the board it's drawn on, for pair
 * `index`: "Let the correct one rise" centred on the correct answer, in the
 * sky just above the line (`bottom`, from the art's foot); "Paint over the
 * wrong one" centred under the wrong answer, never off the art (`top`); and
 * the question high in the sky, on the side away from the rise callout.
 * Pure: the card lays them out.
 */
export function riseCallouts(
  game: RiseGame,
  index: number,
): {
  rise: { centerX: number; bottom: number };
  paint: { centerX: number; top: number };
  question: { side: Side };
} {
  const { stage } = game;
  const pair = game.pairs[index];
  const rightSide = pair?.right ?? 0;
  const right = game.balloons[index * 2 + rightSide];
  const wrong = game.balloons[index * 2 + (rightSide === 0 ? 1 : 0)];
  const rightX = right?.x ?? stage.width / 4;
  const wrongBottom = (wrong?.y ?? stage.lineY) + (stage.balloonH * (wrong?.scale ?? 1)) / 2;
  return {
    rise: { centerX: rightX, bottom: stage.height - stage.lineY + ABOVE_LINE },
    paint: {
      centerX: wrong?.x ?? (stage.width * 3) / 4,
      top: Math.min(wrongBottom + UNDER_BALLOON, stage.height - FOOT_ROOM),
    },
    question: { side: rightX < stage.width / 2 ? "right" : "left" },
  };
}
