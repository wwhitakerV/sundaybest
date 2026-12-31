import { useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { radius, space } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";
import { measureOnScreen, type ScreenPlace } from "@/ui/measure-on-screen";
import { Marked } from "@/ui/typography/Marked";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { splitMatches } from "@/utils/search/splitMatches";
import type { SermonSearchResult as SermonSearchResultData } from "../data/search-sermons";
import { describeSermonFolio } from "../logic/sermon-folio";

/** The artwork, small: enough to know the sermon by, leaving the title room. */
const THUMBNAIL_WIDTH = 116;
/** Its corners: small artwork rounds less. */
export const RESULT_THUMBNAIL_RADIUS = radius[10];

export type SermonSearchResultProps = {
  result: SermonSearchResultData;
  /** The words searched, marked where they appear. */
  query: string;
  /** The last found: no rule after it. */
  last: boolean;
  /** Opens its page, told where its thumbnail sits on the screen to zoom from. */
  onOpen: (place: ScreenPlace | null) => void;
  /** Its thumbnail's copy is flying to or from its page: hidden till it's home. */
  hidden: boolean;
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
  onOpen,
  hidden,
  testID,
}: SermonSearchResultProps) {
  const { sermon } = result;
  const folio = describeSermonFolio(sermon);
  const title = splitMatches(sermon.title, query);
  const art = useRef<View>(null);

  return (
    <View>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${sermon.title}${sermon.church ? `, ${sermon.church}` : ""}`}
        onPress={() => measureOnScreen(art.current, onOpen)}
        style={styles.row}
      >
        <View ref={art} style={[styles.art, hidden && styles.hidden]}>
          <VideoThumbnail uri={sermon.thumbnailUrl} style={styles.thumbnail} />
        </View>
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
  art: { width: THUMBNAIL_WIDTH },
  thumbnail: { borderRadius: RESULT_THUMBNAIL_RADIUS },
  hidden: { opacity: 0 },
  words: { flex: 1, gap: space[4] },
});
