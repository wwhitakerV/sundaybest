import { StyleSheet } from "react-native";

import { MonoLabel } from "@/ui/typography/MonoLabel";

/** More dots than the widest row holds, set at the middle of the type: cut at its room, never stretched. */
const DOTS = "· ".repeat(80);

export type DotLeaderProps = {
  testID?: string;
};

/**
 * A printed list's leader: a row of dots in the tracked label's type, run
 * from an item across to its detail opposite, as an order of service or a
 * table of contents sets them. It takes the room between the two, cut where
 * the room ends; its dots sit at the middle of the words beside it.
 * Never read aloud.
 */
export function DotLeader({ testID }: DotLeaderProps) {
  return (
    <MonoLabel
      testID={testID}
      variant="labelTracked"
      tone="textMuted"
      numberOfLines={1}
      ellipsizeMode="clip"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={styles.leader}
    >
      {DOTS}
    </MonoLabel>
  );
}

const styles = StyleSheet.create({
  leader: { flex: 1 },
});
