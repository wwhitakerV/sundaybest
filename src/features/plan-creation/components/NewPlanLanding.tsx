import { StyleSheet, View } from "react-native";
import { History, Search } from "lucide-react-native";

import { motion, space } from "@/theme";
import { useAfter } from "@/hooks/use-after";
import { useGrowingCount } from "@/hooks/use-growing-count";
import { SkeletonHandoff } from "@/ui/molecules/SkeletonHandoff";
import type { SermonSearchResult } from "../data/search-sermons";
import type { NewPlanLanding as Landing } from "../hooks/use-new-plan-landing";
import type { Shelves } from "../logic/arrange-shelves";
import { GALLERY_SHELVES } from "../logic/gallery-shelves";
import { revealOrder } from "../logic/reveal-order";
import { GalleryShape } from "./GalleryShape";
import { LandingSection } from "./LandingSection";
import { SermonGrid } from "./SermonGrid";
import type { GalleryCards } from "./SermonThumbnailCard";
import { SermonShelf, SermonShelfSkeleton } from "./SermonShelf";
import { SuggestionRow } from "./SuggestionRow";

export type NewPlanLandingProps = {
  landing: Landing;
  /** Searches the words, as if typed. */
  onSearch: (term: string) => void;
  /** How the gallery's cards open, come in and hide (all but their turns, worked out here). */
  cards: Omit<GalleryCards, "order">;
  /** New Plan is fully up: until then the gallery is its shape alone, so it slides up at once. */
  drawn: boolean;
};

/**
 * What New Plan shows before anything's typed (ADR 0061): the reader's recent
 * searches and what others are searching, then the gallery — For you, Popular
 * and New as shelves of thumbnails, and every other sermon in More — each
 * only when it has something. The gallery opens as its shape (`GalleryShape`)
 * and hands over to its thumbnails once the page is up.
 */
export function NewPlanLanding({ landing, onSearch, cards, drawn }: NewPlanLandingProps) {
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
      {gallery.status === "ready" && (
        <SkeletonHandoff
          testID="new-plan-gallery-handoff"
          pending={!drawn}
          skeleton={<GalleryShape shelves={gallery.shelves} />}
          style={styles.gallery}
        >
          <GalleryShelves shelves={gallery.shelves} cards={cards} />
        </SkeletonHandoff>
      )}
    </View>
  );
}

type GalleryShelvesProps = {
  shelves: Shelves<SermonSearchResult>;
  cards: Omit<GalleryCards, "order">;
};

/** A shelf's cards in view as the page comes in: the first, and the next peeking in. */
const SHELF_IN_VIEW = 2;
/** More sermons' cards in view as the page comes in: its first rows. */
const MORE_IN_VIEW = 6;
/**
 * When the rest of the gallery comes, after the page is up: once the cards in
 * view have handed over from their grey slots and the first has filled its own.
 */
const REST_AFTER_MS = motion.handoffMs + motion.thumbnailReveal.durationMs;
/** Then More sermons builds a small batch at a time, with room between. */
const MORE_BATCH = 12;
const MORE_EVERY_MS = 80;

/**
 * The gallery: its shelves, then More, each left out when empty. It comes in
 * as the page is up with only the cards in view — each shelf's first two and
 * More's first rows, filling their slots in turn — and the rest once those
 * have come in, More a batch at a time.
 */
function GalleryShelves({ shelves, cards: wiring }: GalleryShelvesProps) {
  // The slots in view fill left to right, shelf by shelf.
  const cards = { ...wiring, order: revealOrder(shelves) };
  const rest = useAfter(REST_AFTER_MS);
  const more = useGrowingCount(shelves.more.length, {
    first: MORE_IN_VIEW,
    step: MORE_BATCH,
    everyMs: MORE_EVERY_MS,
    running: rest,
  });
  const inView = (sermons: readonly SermonSearchResult[]) =>
    rest ? sermons : sermons.slice(0, SHELF_IN_VIEW);
  return (
    <>
      {GALLERY_SHELVES.map(
        ({ key, title, id }) =>
          shelves[key].length > 0 && (
            <LandingSection key={key} testID={`${id}-section`} title={title}>
              <SermonShelf testID={id} sermons={inView(shelves[key])} cards={cards} />
            </LandingSection>
          ),
      )}
      {shelves.more.length > 0 && (
        <LandingSection testID="new-plan-more-section" title="More sermons">
          <SermonGrid testID="new-plan-more" sermons={shelves.more.slice(0, more)} cards={cards} />
        </LandingSection>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  landing: { gap: space[32], paddingTop: space[8] },
  // The same gap between the gallery's own sections.
  gallery: { gap: space[32] },
});
