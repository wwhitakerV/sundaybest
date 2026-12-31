import { useRef } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { PlanetPlace } from "../hooks/planet-place";
import { measureOnScreen } from "@/ui/measure-on-screen";

export type ExploreFootProps = {
  /** Told where it sits on the screen, once laid out: Your story is drawn there, over the planet (`StoryButton`). */
  onPlace: (place: PlanetPlace) => void;
};

/**
 * Progress's plan's foot: the room "Your story" takes under the planet — one
 * line of text (unseen, so it grows with the reader's text size), 2pt into
 * the air under the planet's room. The button itself is drawn over the
 * planet at this place (`StoryButton`): a planet broken open reaches past
 * its room, and would cover it here.
 */
export function ExploreFoot({ onPlace }: ExploreFootProps) {
  const foot = useRef<View>(null);
  return (
    <View
      ref={foot}
      testID="progress-plan-explore-foot"
      style={styles.foot}
      onLayout={() => measureOnScreen(foot.current, onPlace)}
    >
      <SFProBody
        testID="progress-plan-explore-room"
        variant="rowDetail"
        style={styles.room}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        Ag
      </SFProBody>
    </View>
  );
}

const styles = StyleSheet.create({
  // Up into the room's air under the planet.
  foot: { marginTop: -space[2] },
  room: { opacity: 0 },
});
