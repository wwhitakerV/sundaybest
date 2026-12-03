import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { SFProTitle } from "@/ui/typography/SFProTitle";
import { formatReference } from "@/utils/text/formatReference";
import { TranslationPill } from "./TranslationPill";

export type PassageHeadingProps = {
  /** "Ephesians 2:8-10". */
  reference: string;
  /** "NIV". */
  translation: string;
  /** On the soft grey (Text size's preview): the pill's edge firmer, so it holds against it. */
  onSurface?: boolean;
  /** Opens Bible translation, to change it — in the stack the reader's in. None: only a label. */
  onChangeTranslation?: () => void;
  testID?: string;
};

/**
 * A passage's heading: its reference, and its translation in a pill on the
 * right — the app's soft fill and a card's edge — that opens Bible
 * translation, so the reader can change it from wherever they're reading.
 */
export function PassageHeading({
  reference,
  translation,
  onSurface = false,
  onChangeTranslation,
  testID,
}: PassageHeadingProps) {
  return (
    <View testID={testID} style={styles.row}>
      <SFProTitle style={styles.reference}>{formatReference(reference)}</SFProTitle>
      <TranslationPill
        translation={translation}
        onSurface={onSurface}
        {...(onChangeTranslation && { onPress: onChangeTranslation })}
        {...(testID && { testID: `${testID}-translation` })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space[12],
  },
  reference: { flexShrink: 1 },
});
