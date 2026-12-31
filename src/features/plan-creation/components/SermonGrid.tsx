import { StyleSheet, View } from "react-native";

import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { space } from "@/theme";
import { Bone } from "@/ui/atoms/Bone";
import { Skeleton } from "@/ui/molecules/Skeleton";
import type { SermonSearchResult } from "../data/search-sermons";
import { type GalleryCards, SermonThumbnailCard } from "./SermonThumbnailCard";

export type SermonGridProps = {
  sermons: readonly SermonSearchResult[];
  cards: GalleryCards;
  /** Each card's is `${testID}-${id}`. */
  testID: string;
};

/** Sermon thumbnails two across, down the page: the rest of the gallery, so all of it can be seen. */
export function SermonGrid({ sermons, cards, testID }: SermonGridProps) {
  return (
    <View testID={testID} style={styles.grid}>
      {sermons.map((sermon) => (
        <SermonThumbnailCard
          key={sermon.id}
          testID={`${testID}-${sermon.id}`}
          sermon={sermon}
          onOpen={(place) => cards.onOpen(sermon, place)}
          revealAt={cards.order.get(sermon.id) ?? null}
          still={cards.still}
          hidden={cards.hiddenId === sermon.id}
          style={styles.cell}
        />
      ))}
    </View>
  );
}

/** The grid on its way: `count` cells in its own places, breathing. */
export function SermonGridSkeleton({ testID, count }: { testID: string; count: number }) {
  return (
    <Skeleton testID={testID} style={styles.grid}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.cell}>
          <Bone aspectRatio={16 / 9} radius={FEATURE_ARTWORK_RADIUS} />
        </View>
      ))}
    </Skeleton>
  );
}

/** A cell's share of the row: two across, what's left between them their gap. */
const CELL_WIDTH = "48%";

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: space[12],
  },
  cell: { width: CELL_WIDTH },
});
