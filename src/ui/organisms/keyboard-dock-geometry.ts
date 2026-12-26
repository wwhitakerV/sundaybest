import { controlHeight, space } from "@/theme";
import { FLOATING_NAV_BAR, getFloatingNavBarBottom } from "./floatingNavBar";
import { getFootAboveTabBar } from "./frame-edges";

const { capsuleHeight, sideMargin } = FLOATING_NAV_BAR;
/** On the keys, from them and from the screen's sides, as every search there is. */
const ON_KEYS_GAP = space[8];
/** It changes shape over the first of its rise, so it's settled well before the keys are. */
const SHAPE_OVER = 120;
/** Above it, before the page's last line: the tint's own reach over a pill. */
const ROOM_ABOVE = space[16];

/**
 * The dock's shape with the keys covering `lift` of the screen: resting
 * `restBottom` up as the tab bar's pill is, then, as the keys reach it,
 * rising on them and settling slimmer and wider. `rise` is how far up it's
 * carried, `outset` how far past the pill's sides it reaches, `onKeys` 0–1.
 */
export function getKeyboardDock(lift: number, restBottom: number) {
  "worklet";
  const rise = Math.max(lift + ON_KEYS_GAP - restBottom, 0);
  const onKeys = Math.min(rise / SHAPE_OVER, 1);
  return {
    rise,
    onKeys,
    outset: (sideMargin - ON_KEYS_GAP) * onKeys,
    height: capsuleHeight - (capsuleHeight - controlHeight.field) * onKeys,
  };
}

/** The room at the foot of a page's content, past the frame's own, so it ends clear of the dock and the keys. */
export function getKeyboardDockRoom(insetBottom: number, keyboard: number): number {
  const { rise } = getKeyboardDock(keyboard, getFloatingNavBarBottom(insetBottom));
  return getFootAboveTabBar(insetBottom, ROOM_ABOVE) + rise;
}
