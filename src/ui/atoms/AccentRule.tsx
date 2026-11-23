import { StyleSheet, View } from "react-native";

import { radius, useTheme } from "@/theme";

/** Short and heavy, as a magazine marks a section. */
const RULE = { width: 28, height: 3 } as const;

export type AccentRuleProps = {
  testID?: string | undefined;
};

/** The short accent rule that opens a section, as a magazine marks a new one. */
export function AccentRule({ testID }: AccentRuleProps) {
  const theme = useTheme();
  return <View testID={testID} style={[styles.rule, { backgroundColor: theme.colors.accent }]} />;
}

const styles = StyleSheet.create({
  rule: { width: RULE.width, height: RULE.height, borderRadius: radius.pill },
});
