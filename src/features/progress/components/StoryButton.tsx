import { StyleSheet, View } from "react-native";
import { Play } from "lucide-react-native";

import { CompactButton } from "@/ui/atoms/CompactButton";
import type { PlanetPlace } from "../hooks/planet-place";

export type StoryButtonProps = {
  /** Where its room sits under the planet (`ExploreFoot`), on Progress. */
  place: PlanetPlace;
  /** Opens the plan's film, out of its planet, as a tap on the planet does. */
  onExplore: () => void;
};

/**
 * "Your story" — plain words in ink led by Play (it's something to watch), no
 * fill — drawn over the planet in its room's place under it, so a planet
 * broken open, its pieces spread, never covers it. Centred on that room,
 * tapped at 44 however small it's drawn.
 */
export function StoryButton({ place, onExplore }: StoryButtonProps) {
  return (
    <View
      testID="progress-story-layer"
      pointerEvents="box-none"
      style={[
        styles.layer,
        { top: place.y, left: place.x, width: place.width, height: place.height },
      ]}
    >
      <CompactButton
        testID="progress-plan-explore"
        label="Your story"
        icon={Play}
        typeset
        tone="plain"
        onPress={onExplore}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Its room, over everything: the button centred on it, over-reaching it evenly.
  layer: { position: "absolute", alignItems: "center", justifyContent: "center" },
});
