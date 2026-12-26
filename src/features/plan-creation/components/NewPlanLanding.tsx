import { StyleSheet, View } from "react-native";
import { History, Search } from "lucide-react-native";

import { space } from "@/theme";
import type { SermonSearchResult } from "../data/search-sermons";
import type { NewPlanLanding as Landing } from "../hooks/use-new-plan-landing";
import type { Shelves } from "../logic/arrange-shelves";
import { LandingSection } from "./LandingSection";
import { SermonGrid } from "./SermonGrid";
import { SermonShelf, SermonShelfSkeleton } from "./SermonShelf";
import { SuggestionRow } from "./SuggestionRow";

export type NewPlanLandingProps = {
  landing: Landing;
  /** Searches the words, as if typed. */
  onSearch: (term: string) => void;
  /** Opens a sermon's page. */
  onOpen: (sermon: SermonSearchResult) => void;
};

/** The sideways shelves, top to bottom: each its title and testID's stem. */
const SHELVES = [
  { key: "forYou", title: "For you", id: "new-plan-for-you" },
  { key: "popular", title: "Popular", id: "new-plan-popular" },
  { key: "fresh", title: "New", id: "new-plan-new" },
] as const;

/**
 * What New Plan shows before anything's typed (ADR 0061): the reader's recent
 * searches and what others are searching, then the gallery — For you, Popular
 * and New as shelves of thumbnails, and every other sermon in More — each
 * only when it has something.
 */
export function NewPlanLanding({ landing, onSearch, onOpen }: NewPlanLandingProps) {
  const { recent, trending, gallery } = landing;

  return (
    <View style={styles.landing}>
      {recent.length > 0 && (
        <LandingSection
          testID="new-plan-recent"
          title="Recent"
          action={{ label: "Clear", onPress: landing.clearRecent, testID: "new-plan-recent-clear" }}
        >
          {recent.map((term) => (
            <SuggestionRow
              key={term}
              testID={`new-plan-recent-${term}`}
              icon={History}
              term={term}
              onPress={() => onSearch(term)}
            />
          ))}
        </LandingSection>
      )}
      {trending.length > 0 && (
        <LandingSection testID="new-plan-trending" title="Trending">
          {trending.map((term) => (
            <SuggestionRow
              key={term}
              testID={`new-plan-trending-${term}`}
              icon={Search}
              term={term}
              onPress={() => onSearch(term)}
            />
          ))}
        </LandingSection>
      )}
      {gallery.status === "loading" && (
        <LandingSection testID="new-plan-gallery-loading" title="Popular">
          <SermonShelfSkeleton testID="new-plan-gallery-skeleton" />
        </LandingSection>
      )}
      {gallery.status === "ready" && <GalleryShelves shelves={gallery.shelves} onOpen={onOpen} />}
    </View>
  );
}

type GalleryShelvesProps = {
  shelves: Shelves<SermonSearchResult>;
  /** Opens a sermon's page. */
  onOpen: (sermon: SermonSearchResult) => void;
};

/** The gallery: its shelves, then More, each left out when empty. */
function GalleryShelves({ shelves, onOpen }: GalleryShelvesProps) {
  return (
    <>
      {SHELVES.map(
        ({ key, title, id }) =>
          shelves[key].length > 0 && (
            <LandingSection key={key} testID={`${id}-section`} title={title}>
              <SermonShelf testID={id} sermons={shelves[key]} onOpen={onOpen} />
            </LandingSection>
          ),
      )}
      {shelves.more.length > 0 && (
        <LandingSection testID="new-plan-more-section" title="More sermons">
          <SermonGrid testID="new-plan-more" sermons={shelves.more} onOpen={onOpen} />
        </LandingSection>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  landing: { gap: space[32], paddingTop: space[8] },
});
