import type { FilmScene } from "./film";
import { sceneAt } from "./film-timeline";

/** The film laid out for tapping through: each scene's start and when it's all written (from its start), on the film's clock, and whether a tap moves on from it. */
type Steps = {
  starts: readonly number[];
  written: readonly number[];
  tappable: readonly boolean[];
};

/**
 * Where the film's clock goes for a tap, `time` into it: forward to the
 * next scene's very start, so it always plays as it comes, even one seen
 * before; back to where the scene before is all written — no wash, no
 * typing, to be read again — its hold then running from there. Null when there's nowhere to go: back from the first
 * scene, or on one that leaves its taps to its own buttons. Worklet.
 */
export function filmStep(time: number, toward: "back" | "forward", steps: Steps): number | null {
  "worklet";
  const { starts, written, tappable } = steps;
  const scene = sceneAt(time, starts);
  if (!(tappable.at(scene) ?? false)) return null;
  const to = toward === "forward" ? scene + 1 : scene - 1;
  if (to < 0 || to >= starts.length) return null;
  const start = starts.at(to) ?? 0;
  return toward === "forward" ? start : start + (written.at(to) ?? 0);
}

/** Whether a tap moves the film on from `scene`: never from the question or the end card, whose buttons take their taps. */
export function tapsMoveOn(scene: FilmScene): boolean {
  return scene.kind !== "carry" && scene.kind !== "end";
}
