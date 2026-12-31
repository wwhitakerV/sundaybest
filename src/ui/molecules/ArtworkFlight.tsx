import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";

import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";

export type ArtworkFlightProps = {
  thumbnailUrl: string | null;
  /** Where it is, how big, how round, and whether it's showing — from what moves it. */
  style?: StyleProp<AnimatedStyle<ViewStyle>>;
  testID: string;
};

/**
 * Artwork in flight: a copy that floats over everything and travels from
 * one picture to another while both of those hide — Home's study artwork up
 * into its plan bar, New Plan's thumbnail into its sermon's page. It sits
 * exactly on one or the other at each end, so the hand-off can't be seen.
 * Never takes taps.
 */
export function ArtworkFlight({ thumbnailUrl, style, testID }: ArtworkFlightProps) {
  return (
    <Animated.View testID={testID} pointerEvents="none" style={[styles.flight, style]}>
      <VideoThumbnail uri={thumbnailUrl} style={styles.fill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flight: { position: "absolute", overflow: "hidden" },
  // Filling the flight's box, which is 16:9 at every point of the way.
  fill: { width: "100%", height: "100%" },
});
