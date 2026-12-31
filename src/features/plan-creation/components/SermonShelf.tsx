import { ScrollView, StyleSheet } from "react-native";

import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { space } from "@/theme";
import { Bone } from "@/ui/atoms/Bone";
import { Skeleton } from "@/ui/molecules/Skeleton";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import type { SermonSearchResult } from "../data/search-sermons";
import { type GalleryCards, SermonThumbnailCard, SHELF_CARD_WIDTH } from "./SermonThumbnailCard";

/** A shelf card's art: 16:9 across the card's width. */
const ART_HEIGHT = (SHELF_CARD_WIDTH * 9) / 16;

export type SermonShelfProps = {
  sermons: readonly SermonSearchResult[];
  cards: GalleryCards;
  /** Each card's is `${testID}-${id}`. */
  testID: string;
};

/**
 * A shelf of sermon thumbnails swiped across, running to the screen's edges,
 * the page's inset kept at each end so the first and last line up with the page.
 */
export function SermonShelf({ sermons, cards, testID }: SermonShelfProps) {
  return (
    <ScrollView
      testID={testID}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleed}
      contentContainerStyle={styles.row}
    >
      {sermons.map((sermon) => (
        <SermonThumbnailCard
          key={sermon.id}
          testID={`${testID}-${sermon.id}`}
          sermon={sermon}
          onOpen={(place) => cards.onOpen(sermon, place)}
          revealAt={cards.order.get(sermon.id) ?? null}
          still={cards.still}
          hidden={cards.hiddenId === sermon.id}
          style={styles.card}
        />
      ))}
    </ScrollView>
  );
}

/** The gallery on its way: a shelf's thumbnails, breathing. */
export function SermonShelfSkeleton({ testID, count = 2 }: { testID: string; count?: number }) {
  return (
    <Skeleton testID={testID} style={styles.skeleton}>
      {Array.from({ length: count }, (_, index) => (
        <Bone
          key={index}
          width={SHELF_CARD_WIDTH}
          height={ART_HEIGHT}
          radius={FEATURE_ARTWORK_RADIUS}
        />
      ))}
    </Skeleton>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -PAGE_INSET },
  row: { gap: space[16], paddingHorizontal: PAGE_INSET },
  card: { width: SHELF_CARD_WIDTH },
  skeleton: { flexDirection: "row", gap: space[16], overflow: "hidden", marginRight: -PAGE_INSET },
});
