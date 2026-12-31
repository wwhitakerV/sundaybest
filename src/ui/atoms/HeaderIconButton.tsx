import { Pressable, StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import type { LucideIcon } from "lucide-react-native";

import { controlHeight, useTheme } from "@/theme";
import { headerButtonEntrance } from "../header-entrance/header-button-entrance";
import { useHeaderEntrance } from "../header-entrance/header-entrance";
import { useHeaderSide } from "../header-entrance/header-side";

const SIZE = controlHeight.headerButton;
const RADIUS = 25;
const DEFAULT_ICON_SIZE = 23;

export type HeaderIconButtonProps = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  /** Overrides the default 23pt icon size — used by the smaller `Type` icon. */
  size?: number;
  /**
   * Floating over a colour of the content's own rather than the page: `dark`
   * over a dark colour (a dark fill, a light icon), `light` over a light one.
   * No border.
   */
  overlay?: "light" | "dark";
  /** Floating over the keyboard, beside a `raised` search: a card's edge, lifted by a soft shadow. */
  raised?: boolean;
  /**
   * Over a colour of its screen's own (a game's sky): the fill left clear so
   * the colour shows through, and its edge drawn in `edge`, a colour that
   * fits that screen — still the app's round, edged button.
   */
  clear?: { edge: string };
  /**
   * Just its icon, in the colour's own ink (`chromeIcon`): no fill and no
   * edge, over a colour that changes under it (a film's scenes). Its tap
   * area is still the button's.
   */
  bare?: boolean;
  testID?: string;
};

/**
 * The circular icon button every header uses: back, close, more, text
 * controls, search. White fill, a hairline edge, centered icon — one place
 * for that chrome so every header stays visually consistent. Two side by side
 * share one pill instead (`HeaderButtonPill`).
 *
 * Arrives with its screen: a quick fade, a few points' slide in from its own
 * side of the header, and a small spring up to full size
 * (`headerButtonEntrance`). Its screen decides when (`useHeaderEntrance`):
 * each time the app arrives at it, except switching between tab roots.
 */
export function HeaderIconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  size = DEFAULT_ICON_SIZE,
  overlay,
  raised = false,
  clear,
  bare = false,
  testID,
}: HeaderIconButtonProps) {
  const theme = useTheme();
  const side = useHeaderSide();
  const { arrivals, animate, waiting = false } = useHeaderEntrance();

  return (
    // A new key is a new view: it comes in afresh, with its entrance or without — and once its
    // page has slid up, out of sight until then, so the entrance is seen.
    <Animated.View
      key={`${String(arrivals)}${waiting ? "-waiting" : ""}`}
      {...(testID !== undefined && { testID: `${testID}-entrance` })}
      {...(animate && !waiting && { entering: headerButtonEntrance(side) })}
      style={waiting && styles.waiting}
    >
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={[
          styles.button,
          {
            backgroundColor:
              clear || bare
                ? "transparent"
                : overlay === "dark"
                  ? theme.colors.overlayButtonDark
                  : overlay === "light"
                    ? theme.colors.overlayButtonLight
                    : theme.colors.background,
            borderColor: bare
              ? "transparent"
              : clear
                ? clear.edge
                : raised
                  ? theme.colors.containerBorder
                  : !overlay
                    ? theme.colors.hairline
                    : "transparent",
          },
          raised && { shadowColor: theme.colors.shadow, ...theme.elevation.floating },
        ]}
      >
        <Icon
          size={size}
          color={
            overlay === "dark"
              ? theme.colors.inkOnDark
              : overlay === "light"
                ? theme.colors.inkOnLight
                : theme.colors.chromeIcon
          }
          strokeWidth={theme.icon.strokeWidth}
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  waiting: { opacity: 0 },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: RADIUS,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
