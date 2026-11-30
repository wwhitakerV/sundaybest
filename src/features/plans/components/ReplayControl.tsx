import { useContext } from "react";
import { Pressable, StyleSheet } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { radius, space, useTheme } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";

type Props = {
  onReplay: () => void;
  /** At the top right (the default), or centred, clear of a close button there. */
  placement?: "right" | "centre";
  testID: string;
};

/**
 * Development builds only: a small control at a finish page's top that
 * plays its whole opening again from the start — to watch it on a phone as
 * often as it takes.
 */
export function ReplayControl({ onReplay, placement = "right", testID }: Props) {
  const { colors } = useTheme();
  const top = useContext(SafeAreaInsetsContext)?.top ?? 0;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel="Replay the opening"
      hitSlop={space[8]}
      onPress={onReplay}
      style={[
        styles.chip,
        placement === "centre" ? styles.centre : styles.right,
        { top: top + space[4], backgroundColor: colors.background, borderColor: colors.text },
      ]}
    >
      <MonoLabel tone="text">REPLAY</MonoLabel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: "absolute",
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radius[10],
    borderWidth: StyleSheet.hairlineWidth,
  },
  right: { right: space[8] },
  centre: { alignSelf: "center" },
});
