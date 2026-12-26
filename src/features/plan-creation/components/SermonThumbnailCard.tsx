import { Pressable, StyleSheet, type ViewStyle } from "react-native";

import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";
import { formatDuration } from "@/utils/time/formatDuration";
import type { SermonSearchResult } from "../data/search-sermons";

/** A shelf card's width: wide enough for its art to read, with the next card peeking in. */
export const SHELF_CARD_WIDTH = 240;

export type SermonThumbnailCardProps = {
  sermon: SermonSearchResult;
  onPress: () => void;
  /** Its width in a shelf, or its place in the grid. */
  style: ViewStyle;
  testID: string;
};

/**
 * A sermon in New Plan's gallery: its thumbnail alone, with its length. A
 * press opens its page, which says what it is.
 */
export function SermonThumbnailCard({ sermon, onPress, style, testID }: SermonThumbnailCardProps) {
  const { title, church, thumbnailUrl, durationSeconds } = sermon.sermon;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}${church ? `, ${church}` : ""}`}
      onPress={onPress}
      style={style}
    >
      <VideoThumbnail
        uri={thumbnailUrl}
        {...(durationSeconds !== null && { duration: formatDuration(durationSeconds) })}
        style={styles.thumbnail}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  thumbnail: { borderRadius: FEATURE_ARTWORK_RADIUS },
});
