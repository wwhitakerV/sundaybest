import { useContext } from "react";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { space } from "@/theme";
import { getFootAboveTabBar } from "@/ui/organisms/frame-edges";

/** The last row ends this far above the tab bar. */
const TAB_BAR_GAP = space[24];
/** The list's own gap after its last row, already counted. */
const LIST_GAP = space[24];

/**
 * The room at the foot of a Progress list, so its last row ends clear of the
 * floating tab bar on every iPhone — as Plans' does.
 */
export function useListFoot(): number {
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  return getFootAboveTabBar(insetBottom, TAB_BAR_GAP) - LIST_GAP;
}
