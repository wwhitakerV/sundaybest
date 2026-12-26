import { Pressable, StyleSheet } from "react-native";
import { ClipboardPaste } from "lucide-react-native";

import { controlHeight, iconSize, radius, space, useTheme } from "@/theme";
import { SFProLabel } from "@/ui/typography/SFProLabel";

/** From the field's edge to Paste, all round: as the tab bar's pill sits in its capsule. */
export const PASTE_INSET = space[6];
/** The field's own 1pt edge, above and below. */
const FIELD_EDGES = 2;
/** Its least height, in the field at its slimmest; it grows with the field. */
const PASTE_HEIGHT = controlHeight.field - FIELD_EDGES - PASTE_INSET * 2;

export type FieldPasteButtonProps = {
  /** Fills the field from the clipboard. */
  onPress: () => void;
  testID: string;
};

/**
 * New Plan's Paste, sitting inside its field's end: the tab bar's soft grey
 * pill, quieter than the field it's in, tapped at 44 however slim the field.
 */
export function FieldPasteButton({ onPress, testID }: FieldPasteButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel="Paste link"
      // A 44pt tap, though the pill is drawn smaller to sit inside the field.
      hitSlop={(controlHeight.hitTarget - PASTE_HEIGHT) / 2}
      onPress={onPress}
      style={[styles.paste, { backgroundColor: theme.colors.segmentBackground }]}
    >
      <ClipboardPaste
        size={iconSize.fieldAction}
        color={theme.colors.text}
        strokeWidth={theme.icon.strokeWidth}
      />
      <SFProLabel tone="text">Paste</SFProLabel>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  paste: {
    alignSelf: "stretch",
    minHeight: PASTE_HEIGHT,
    marginVertical: PASTE_INSET,
    borderRadius: radius.pill,
    flexDirection: "row",
    alignItems: "center",
    gap: space[6],
    paddingHorizontal: space[16],
  },
});
