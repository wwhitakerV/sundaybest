import { edgeFade } from "@/theme";
import type { FadeStop } from "@/ui/atoms/BottomFade";
import { clampUnit } from "@/utils/motion/clampUnit";
import { getFloatingNavBarBottom, getFloatingNavBarTintHeight } from "./floatingNavBar";
import { EDGE_FADE } from "./frame-edges";

/** How finely its quick part is drawn: a stop every few points, so the curve reads as one. */
const STEP = 4;

/**
 * The fade behind every bar at a screen's foot — the tab bar, the dock, New
 * Plan's search — nearly solid beneath the pill, thinning quickly behind it,
 * then easing out a little above it.
 *
 * Its curve is two laid over each other: one the bar's own height, one a
 * short edge at the safe area. They used to be two fades, the bar's and the
 * page's, on every page but Home. Now it's this one everywhere, and a page
 * under a bar draws none (`ScrollFrame`).
 *
 * `lift` carries it up behind something raised above the bar (the plan being
 * made), solid beneath. `stops` run 0–1 down its height.
 */
export function getBarFade(insetBottom: number, lift = 0): { height: number; stops: FadeStop[] } {
  const capsuleBottom = getFloatingNavBarBottom(insetBottom);
  const reach = getFloatingNavBarTintHeight(capsuleBottom);
  const edge = insetBottom + EDGE_FADE;
  const height = reach + lift;

  /** How opaque it is this far up from the foot, at rest. */
  const opacityAt = (up: number) => {
    const behindBar = edgeFade.peak * clampUnit((reach - up) / (reach - capsuleBottom));
    const atEdge = edgeFade.peak * clampUnit((edge - up) / EDGE_FADE);
    return 1 - (1 - behindBar) * (1 - atEdge);
  };
  const bends = [reach, capsuleBottom, 0];
  for (let up = edge; up >= insetBottom; up -= STEP) bends.push(up);

  const stops = [...new Set(bends)]
    .sort((a, b) => b - a)
    .map((up) => ({ at: 1 - (up + lift) / height, opacity: opacityAt(up) }));
  return { height, stops: lift > 0 ? [...stops, { at: 1, opacity: opacityAt(0) }] : stops };
}
