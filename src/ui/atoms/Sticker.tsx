import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import type { LucideIcon } from "lucide-react-native";

import { radius, space, useTheme } from "@/theme";
import { SFProLabel } from "@/ui/typography/SFProLabel";

/** A sticker's edge, its icon, and the icon's stroke: heavy, like the words. */
const EDGE = 2;
const ICON_SIZE = 16;
const ICON_STROKE = 3;

export type StickerProps = {
  label: string;
  /** An arrow or mark before the words, in their colour. */
  icon?: LucideIcon;
  /** `paper`: white with an ink edge. `accent`: the accent, its words white. */
  tone?: "paper" | "accent";
  /** How far it's turned, in degrees: stuck on by hand, never quite straight. */
  tilt?: number;
  /** The icon over the words, all centred — an arrow pointing out of its middle — not before them. */
  stacked?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * A callout stuck on a picture: heavy capitals on a white or accent label,
 * an icon before them, turned a few degrees — loud, a little rough, read at
 * a glance. Decoration: it says what the picture shows, so VoiceOver can
 * read it as text.
 */
export function Sticker({
  label,
  icon: Icon,
  tone = "paper",
  tilt = 0,
  stacked = false,
  style,
  testID,
}: StickerProps) {
  const { colors } = useTheme();
  const accent = tone === "accent";
  const ink = accent ? colors.onAccent : colors.text;
  return (
    <View
      testID={testID}
      pointerEvents="none"
      style={[
        styles.sticker,
        stacked && styles.stacked,
        {
          backgroundColor: accent ? colors.accent : colors.background,
          borderColor: accent ? colors.accent : colors.text,
          transform: [{ rotate: `${tilt}deg` }],
        },
        style,
      ]}
    >
      {Icon && <Icon size={ICON_SIZE} color={ink} strokeWidth={ICON_STROKE} />}
      <SFProLabel
        variant="sticker"
        tone={accent ? "onAccent" : "text"}
        style={stacked && styles.centred}
      >
        {label}
      </SFProLabel>
    </View>
  );
}

const styles = StyleSheet.create({
  sticker: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: space[4],
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radius[10],
    borderWidth: EDGE,
  },
  stacked: { flexDirection: "column", gap: space[2], paddingVertical: space[6] },
  centred: { textAlign: "center" },
});
