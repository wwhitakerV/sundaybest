import { useRef } from "react";
import { Pressable, StyleSheet, type View, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";

import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { useTheme } from "@/theme";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";
import { measureOnScreen, type ScreenPlace } from "@/ui/measure-on-screen";
import { formatDuration } from "@/utils/time/formatDuration";
import type { SermonSearchResult } from "../data/search-sermons";
import { thumbnailReveal } from "./thumbnail-reveal";

/** A shelf card's width: wide enough for its art to read, with the next card peeking in. */
export const SHELF_CARD_WIDTH = 240;

/** How a gallery's cards open, come in and hide, handed down from New Plan to each card. */
export type GalleryCards = {
  /** Opens a sermon's page, zooming from where its card sits (none, unmeasured). */
  onOpen: (sermon: SermonSearchResult, place: ScreenPlace | null) => void;
  /** Each card's turn to fill its slot, by id (`revealOrder`). */
  order: ReadonlyMap<string, number>;
  still: boolean;
  /** The card whose copy is flying, hidden till it's home. */
  hiddenId: string | null;
};

export type SermonThumbnailCardProps = {
  sermon: SermonSearchResult;
  /** Opens its page, told where it sits on the screen to zoom from (none if it couldn't be measured). */
  onOpen: (place: ScreenPlace | null) => void;
  /** Its turn to fill its slot as the gallery comes in; none, simply there. */
  revealAt: number | null;
  /** With motion reduced: it fades in without settling. */
  still: boolean;
  /** Its copy's flying to or from its page: its slot shows empty until it's home. */
  hidden: boolean;
  /** Its width in a shelf, or its place in the grid. */
  style: ViewStyle;
  testID: string;
};

/**
 * A sermon in New Plan's gallery: its thumbnail alone, with its length, in a
 * grey slot it fills in its turn. A press opens its page, the thumbnail
 * growing into it.
 */
export function SermonThumbnailCard({
  sermon,
  onOpen,
  revealAt,
  still,
  hidden,
  style,
  testID,
}: SermonThumbnailCardProps) {
  const theme = useTheme();
  const card = useRef<View>(null);
  const { title, church, thumbnailUrl, durationSeconds } = sermon.sermon;

  return (
    <Pressable
      ref={card}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}${church ? `, ${church}` : ""}`}
      onPress={() => measureOnScreen(card.current, onOpen)}
      style={[style, styles.slot, { backgroundColor: theme.colors.skeleton }]}
    >
      <Animated.View
        testID={`${testID}-art`}
        style={[revealAt !== null && thumbnailReveal(revealAt, still), hidden && styles.hidden]}
      >
        <VideoThumbnail
          uri={thumbnailUrl}
          {...(durationSeconds !== null && { duration: formatDuration(durationSeconds) })}
          style={styles.thumbnail}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The grey slot it fills: the gallery's opening shape, left behind.
  slot: { borderRadius: FEATURE_ARTWORK_RADIUS },
  thumbnail: { borderRadius: FEATURE_ARTWORK_RADIUS },
  hidden: { opacity: 0 },
});
