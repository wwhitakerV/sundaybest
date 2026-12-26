import { Pressable, StyleSheet, View } from "react-native";

import { radius, space } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";
import { Marked } from "@/ui/typography/Marked";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { splitMatches } from "@/utils/search/splitMatches";
import type { SermonSearchResult as SermonSearchResultData } from "../data/search-sermons";
import { describeSermonFolio } from "../logic/sermon-folio";

/** The artwork, small: enough to know the sermon by, leaving the title room. */
const THUMBNAIL_WIDTH = 116;

export type SermonSearchResultProps = {
  result: SermonSearchResultData;
  /** The words searched, marked where they appear. */
  query: string;
  /** The last found: no rule after it. */
  last: boolean;
  onPress: () => void;
  testID: string;
};

/**
 * One sermon a search found, as a library lists one: its artwork, its church
 * and length in tracked capitals, its title up to two lines — the words
 * searched in ink, the rest grey — and a rule before the next. A press opens
 * its page.
 */
export function SermonSearchResult({
  result,
  query,
  last,
  onPress,
  testID,
}: SermonSearchResultProps) {
  const { sermon } = result;
  const folio = describeSermonFolio(sermon);
  const title = splitMatches(sermon.title, query);

  return (
    <View>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${sermon.title}${sermon.church ? `, ${sermon.church}` : ""}`}
        onPress={onPress}
        style={styles.row}
      >
        <VideoThumbnail uri={sermon.thumbnailUrl} style={styles.thumbnail} />
        <View style={styles.words}>
          {folio !== "" && (
            <MonoLabel
              variant="labelTracked"
              tone="textSupporting"
              numberOfLines={1}
              testID={`${testID}-folio`}
            >
              <Marked parts={splitMatches(folio, query)} />
            </MonoLabel>
          )}
          {/* A title with the words in it goes grey around them, so they stand out; one without stays whole. */}
          <SFProBody
            variant="result"
            tone={title.some((part) => part.match) ? "textSupporting" : "text"}
            numberOfLines={2}
            testID={`${testID}-title`}
          >
            <Marked parts={title} />
          </SFProBody>
        </View>
      </Pressable>
      {!last && <Divider testID={`${testID}-rule`} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space[16], paddingVertical: space[16] },
  thumbnail: { width: THUMBNAIL_WIDTH, borderRadius: radius[10] },
  words: { flex: 1, gap: space[4] },
});
