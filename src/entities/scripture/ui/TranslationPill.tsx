import { Pressable, StyleSheet, View } from "react-native";

import { controlHeight, pillHitSlop, radius, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";

export type TranslationPillProps = {
  /** "NIV". */
  translation: string;
  /** On the soft grey (Text size's preview): its edge firmer, so it holds against it. */
  onSurface?: boolean;
  /** Opens Bible translation, to change it — in the stack the reader's in. None: only a label. */
  onPress?: () => void;
  testID?: string;
};

/**
 * The Bible translation in use, in a pill — the app's soft fill and a card's
 * edge — that opens Bible translation, so the reader can change it from
 * wherever they're reading: beside a passage's heading, or in a page's header.
 */
export function TranslationPill({
  translation,
  onSurface = false,
  onPress,
  testID,
}: TranslationPillProps) {
  const theme = useTheme();
  const pillStyle = [
    styles.pill,
    {
      backgroundColor: theme.colors.surface,
      borderColor: onSurface ? theme.colors.edgeOnSurface : theme.colors.containerBorder,
      borderRadius: radius.pill,
    },
  ];
  const label = (
    <SFProBody variant="label" tone="textSupporting">
      {translation}
    </SFProBody>
  );
  return onPress ? (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Bible translation: ${translation}`}
      accessibilityHint="Opens Bible translation, to change it"
      hitSlop={pillHitSlop}
      onPress={onPress}
      style={pillStyle}
    >
      {label}
    </Pressable>
  ) : (
    <View testID={testID} style={pillStyle}>
      {label}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: controlHeight.pill,
    borderWidth: 1,
    paddingHorizontal: space[14],
    justifyContent: "center",
  },
});
