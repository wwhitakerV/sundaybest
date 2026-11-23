import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme";

const THICKNESS = 1;

export type DividerProps = {
  testID?: string;
  /** Room around the line, from the list it separates. */
  style?: StyleProp<ViewStyle>;
  /** Kept in its place, drawn in nothing: the list keeps its rhythm without the line. */
  hidden?: boolean;
  /** A step darker (`frameRule`): a rule that closes a framed feature (Home's study). */
  framing?: boolean;
};

/** A thin rule between the rows of a list, or a page's sections, in the theme's divider colour. */
export function Divider({ testID, style, hidden = false, framing = false }: DividerProps) {
  const theme = useTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.line,
        !hidden && { backgroundColor: framing ? theme.colors.frameRule : theme.colors.divider },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: { height: THICKNESS },
});
