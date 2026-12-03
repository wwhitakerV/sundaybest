import { InputAccessoryView, Keyboard, StyleSheet, View } from "react-native";

import { space, useTheme } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";

export type KeyboardDoneProps = {
  /** Its field's `inputAccessoryViewID`: the bar rides that field's keyboard, and no other. */
  nativeID: string;
};

/**
 * A small Done on top of a field's keyboard, at its right: the keyboard can
 * always be put away, and the way on it covered in the dock comes back. Each
 * field draws its own beside it — one bar for the whole app can't follow
 * fields that arrive later — so it rides that field's keyboard alone.
 */
export function KeyboardDone({ nativeID }: KeyboardDoneProps) {
  const theme = useTheme();
  return (
    <InputAccessoryView nativeID={nativeID}>
      <View style={[styles.bar, { backgroundColor: theme.colors.background }]}>
        <CompactButton
          testID={`${nativeID}-done`}
          label="Done"
          tone="soft"
          onPress={() => Keyboard.dismiss()}
        />
      </View>
    </InputAccessoryView>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    // In line with the page's own inset.
    paddingHorizontal: space[24],
    paddingVertical: space[8],
  },
});
