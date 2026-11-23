import { Pressable, StyleSheet } from "react-native";

import { controlHeight, radius, useTheme } from "@/theme";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";

/**
 * 16:9, a little shorter than a header button, so the artwork sits in the
 * header rather than over it; tapped at the full target all the same.
 */
const THUMB_HEIGHT = 40;
const THUMB = { height: THUMB_HEIGHT, width: (THUMB_HEIGHT * 16) / 9 };
const HIT_SLOP = (controlHeight.hitTarget - THUMB_HEIGHT) / 2;

export type SermonHeaderThumbProps = {
  thumbnailUrl: string | null;
  /** Opens About this plan: the sermon, what the plan's about, and what you can do with it. */
  onPress: () => void;
  testID: string;
};

/**
 * The sermon's artwork in Plan Detail's header, at its right, as a show's
 * artwork names its page: a little shorter than a header button, its corners soft, its
 * edge the header buttons' hairline. Tapped, it opens About this plan.
 * Nothing changes as it's pressed.
 */
export function SermonHeaderThumb({ thumbnailUrl, onPress, testID }: SermonHeaderThumbProps) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel="About this plan"
      onPress={onPress}
      hitSlop={HIT_SLOP}
      style={[styles.thumb, { borderColor: theme.colors.hairline }]}
    >
      <VideoThumbnail uri={thumbnailUrl} style={styles.image} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  thumb: {
    width: THUMB.width,
    height: THUMB.height,
    borderRadius: radius[12],
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  image: { width: "100%", height: "100%" },
});
