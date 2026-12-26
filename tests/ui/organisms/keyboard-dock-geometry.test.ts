import { getKeyboardDock, getKeyboardDockRoom } from "@/ui/organisms/keyboard-dock-geometry";
import {
  FLOATING_NAV_BAR,
  getFloatingNavBarBottom,
  getFloatingNavBarTintHeight,
} from "@/ui/organisms/floatingNavBar";
import { controlHeight } from "@/theme";

const REST = getFloatingNavBarBottom(34);

describe("getKeyboardDock", () => {
  it("rests as the tab bar's pill: its place, its height, its sides", () => {
    expect(getKeyboardDock(0, REST)).toEqual({
      rise: 0,
      outset: 0,
      height: FLOATING_NAV_BAR.capsuleHeight,
      onKeys: 0,
    });
  });

  it("sits 8pt over the keys and in from the sides, as slim as every search there", () => {
    const dock = getKeyboardDock(346, REST);

    expect(REST + dock.rise).toBe(346 + 8);
    expect(FLOATING_NAV_BAR.sideMargin - dock.outset).toBe(8);
    expect(dock).toMatchObject({ height: controlHeight.field, onKeys: 1 });
  });

  it("waits for the keys to reach it, then changes shape evenly as it rises", () => {
    expect(getKeyboardDock(REST - 8, REST)).toMatchObject({ rise: 0, onKeys: 0 });

    const part = getKeyboardDock(80, REST);
    expect(part.onKeys).toBeGreaterThan(0);
    expect(part.onKeys).toBeLessThan(1);
    expect(part.height).toBeLessThan(FLOATING_NAV_BAR.capsuleHeight);
    expect(part.height).toBeGreaterThan(controlHeight.field);
  });
});

describe("getKeyboardDockRoom", () => {
  // The frame already keeps the safe area and the edge's fade (16).
  it("ends a page where the tab bar's tint starts, at rest", () => {
    expect(getKeyboardDockRoom(34, 0) + 34 + 16).toBe(getFloatingNavBarTintHeight(REST));
  });

  it("rises with the keyboard", () => {
    expect(getKeyboardDockRoom(34, 346) - getKeyboardDockRoom(34, 0)).toBe(346 + 8 - REST);
  });
});
