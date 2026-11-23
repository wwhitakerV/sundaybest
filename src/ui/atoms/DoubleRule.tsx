import { StyleSheet, View } from "react-native";

import { useTheme } from "@/theme";

/** The heavy rule, as a printed page opens a feature. */
const HEAVY = 2;
/**
 * The fine rule under it, and the gap between: the welcome's button's own inner rule (0.6pt,
 * 3pt in), so the two read as one family.
 */
const FINE = 0.6;
const GAP = 3;

export type DoubleRuleProps = {
  /** Its colour: ink by default, or one of its screen's own (a game's sky, a tad deeper). */
  color?: string;
  testID?: string;
};

/**
 * A heavy rule over a fine one, the full width, in ink (or `color`): a newspaper's
 * feature head. It opens what's under it; a page's own rule closes it.
 */
export function DoubleRule({ color, testID }: DoubleRuleProps) {
  const theme = useTheme();
  const ink = { backgroundColor: color ?? theme.colors.text };
  return (
    <View testID={testID} style={styles.rules}>
      <View style={[styles.heavy, ink]} />
      <View style={[styles.fine, ink]} />
    </View>
  );
}

const styles = StyleSheet.create({
  rules: { gap: GAP },
  heavy: { height: HEAVY },
  fine: { height: FINE },
});
