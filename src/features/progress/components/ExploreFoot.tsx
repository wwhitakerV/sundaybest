import { StyleSheet, View } from "react-native";
import { Play } from "lucide-react-native";

import { space } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { SFProBody } from "@/ui/typography/SFProBody";

export type ExploreFootProps = {
  /** Opens the plan's film, out of its planet, as a tap on the planet does. */
  onExplore: () => void;
};

/**
 * Progress's plan's foot: the way into "What you covered" — "Your story",
 * plain words in ink led by Play (it's something to watch), no fill: it
 * captions the planet over it, which opens the film too. Centred under the
 * planet, tapped at 44 however small it's drawn. The foot keeps the room one line of text
 * takes (unseen, so it grows with the reader's text size as the line it
 * replaced did), 2pt into the air under the planet's room, and the button
 * floats centred on it: it takes none of the page's room, reaching as far
 * above and below as it's taller, and is tapped there too.
 */
export function ExploreFoot({ onExplore }: ExploreFootProps) {
  return (
    <View testID="progress-plan-explore-foot" style={styles.foot}>
      <SFProBody
        testID="progress-plan-explore-room"
        variant="rowDetail"
        style={styles.room}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        Ag
      </SFProBody>
      <View testID="progress-plan-explore-holder" style={styles.holder} pointerEvents="box-none">
        <CompactButton
          testID="progress-plan-explore"
          label="Your story"
          icon={Play}
          typeset
          tone="plain"
          onPress={onExplore}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Up into the room's air under the planet.
  foot: { marginTop: -space[2] },
  room: { opacity: 0 },
  // As tall as the line's room, across the page: the button centred on it, over-reaching it evenly.
  holder: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
