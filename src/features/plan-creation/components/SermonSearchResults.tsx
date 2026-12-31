import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { SermonSearchResult as SermonSearchResultData } from "../data/search-sermons";
import { SERMON_SEARCH_MIN_CHARACTERS, type SermonSearchStatus } from "../logic/sermon-search";
import type { ScreenPlace } from "@/ui/measure-on-screen";
import { SermonSearchResult } from "./SermonSearchResult";

export type SermonSearchResultsProps = {
  query: string;
  results: readonly SermonSearchResultData[];
  status: SermonSearchStatus;
  /** Opens a result's page, zooming from where its thumbnail sits (none, unmeasured). */
  onOpen: (result: SermonSearchResultData, place: ScreenPlace | null) => void;
  /** The result whose thumbnail's copy is flying, hidden till it's home. */
  hiddenId: string | null;
  testID: string;
};

/**
 * Nothing until there's a query; then guidance, request state,
 * an empty result, or the matching sermons.
 *
 * Existing results remain mounted while a new search is waiting/searching
 * so matching sermons do not disappear and re-render between queries.
 */
export function SermonSearchResults({
  query,
  results,
  status,
  onOpen,
  hiddenId,
  testID,
}: SermonSearchResultsProps) {
  const trimmed = query.trim();

  if (trimmed.length === 0) return null;

  if (trimmed.length < SERMON_SEARCH_MIN_CHARACTERS) {
    return (
      <SFProBody testID={`${testID}-hint`} tone="textSupporting" style={styles.message}>
        Keep typing to search.
      </SFProBody>
    );
  }

  /**
   * Keep the previous results visible while the next debounced search
   * is waiting or actively fetching.
   */
  if (results.length > 0) {
    return (
      <View testID={testID}>
        {results.map((result, index) => (
          <SermonSearchResult
            key={result.id}
            testID={`${testID}-${result.id}`}
            result={result}
            query={query}
            last={index === results.length - 1}
            onOpen={(place) => onOpen(result, place)}
            hidden={hiddenId === result.id}
          />
        ))}
      </View>
    );
  }

  /**
   * No previous results exist yet, so remain visually quiet while
   * waiting for the debounce or active request to finish.
   */
  if (status === "waiting" || status === "searching") {
    return null;
  }

  if (status === "error") {
    return (
      <View testID={`${testID}-error`} style={styles.empty}>
        <SFProBody variant="bodyStrong">Search unavailable</SFProBody>
        <SFProBody tone="textSupporting">Try again in a moment.</SFProBody>
      </View>
    );
  }

  if (status === "ready") {
    return (
      <View testID={`${testID}-empty`} style={styles.empty}>
        <SFProBody variant="bodyStrong">No sermons found</SFProBody>
        <SFProBody tone="textSupporting">Try a different pastor, church, or title.</SFProBody>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  message: {
    marginTop: space[4],
  },
  empty: {
    gap: space[4],
    paddingTop: space[8],
  },
});
