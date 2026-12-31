import type { RefObject } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";

import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { space } from "@/theme";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import type { SermonPreview as Sermon } from "../data/search-sermons";
import { describeSermonFolio } from "../logic/sermon-folio";

export type SermonPreviewProps = {
  sermon: Sermon;
  /** Its artwork, for a thumbnail's zoom to measure, and hidden while the zoom's copy stands in for it. */
  artRef?: RefObject<View | null>;
  artStyle?: StyleProp<AnimatedStyle<ViewStyle>>;
  testID: string;
};

/**
 * The sermon opened, set as Plans sets the plan it leads with — what it's
 * about to become: its artwork across the page, its church and length in
 * tracked capitals, and its title whole, in the serif.
 */
export function SermonPreview({ sermon, artRef, artStyle, testID }: SermonPreviewProps) {
  const folio = describeSermonFolio(sermon);

  return (
    <View testID={testID} style={styles.sermon}>
      <Animated.View ref={artRef} style={artStyle}>
        <VideoThumbnail uri={sermon.thumbnailUrl} style={styles.artwork} />
      </Animated.View>
      <View style={styles.words}>
        {folio !== "" && (
          <MonoLabel variant="labelTracked" tone="textSupporting" testID={`${testID}-folio`}>
            {folio}
          </MonoLabel>
        )}
        <SerifTitle variant="issue" accessibilityRole="header" testID={`${testID}-title`}>
          {sermon.title}
        </SerifTitle>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sermon: { gap: space[16] },
  artwork: { width: "100%", borderRadius: FEATURE_ARTWORK_RADIUS },
  words: { gap: space[8] },
});
