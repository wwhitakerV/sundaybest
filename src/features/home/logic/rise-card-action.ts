/** What Home's game card does: teach the game, play today's six, or show today's result. */
export type RiseCardAction = {
  kind: "how-to-play" | "play" | "result";
  label: string;
  /** Whether "How to play" stays as a quiet link under the button, once it's been learned. */
  howToLink: boolean;
};

/**
 * The card's one button: "How to play" until the practice round's done —
 * and while the phone hasn't said — then "Play today's six", and "See your
 * result" once today's played. Once learned, How to play stays a link.
 */
export function riseCardAction({
  practiceDone,
  played,
}: {
  practiceDone: boolean | null;
  played: boolean;
}): RiseCardAction {
  if (played) return { kind: "result", label: "See your result", howToLink: true };
  if (practiceDone !== true) return { kind: "how-to-play", label: "How to play", howToLink: false };
  return { kind: "play", label: "Play today's six", howToLink: true };
}
