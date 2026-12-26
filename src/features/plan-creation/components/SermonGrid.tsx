import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import type { SermonSearchResult } from "../data/search-sermons";
import { SermonThumbnailCard } from "./SermonThumbnailCard";

export type SermonGridProps = {
  sermons: readonly SermonSearchResult[];
  onOpen: (sermon: SermonSearchResult) => void;
  /** Each card's is `${testID}-${id}`. */
  testID: string;
};

/** Sermon thumbnails two across, down the page: the rest of the gallery, so all of it can be seen. */
export function SermonGrid({ sermons, onOpen, testID }: SermonGridProps) {
  return (
    <View testID={testID} style={styles.grid}>
      {sermons.map((sermon) => (
        <SermonThumbnailCard
          key={sermon.id}
          testID={`${testID}-${sermon.id}`}
          sermon={sermon}
          onPress={() => onOpen(sermon)}
          style={styles.cell}
        />
      ))}
    </View>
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
