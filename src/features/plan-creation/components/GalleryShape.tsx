import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import type { Shelves } from "../logic/arrange-shelves";
import { GALLERY_SHELVES } from "../logic/gallery-shelves";
import { LandingSection } from "./LandingSection";
import { SermonGridSkeleton } from "./SermonGrid";
import { SermonShelfSkeleton } from "./SermonShelf";

/** More sermons' cells drawn while the page comes up: the rows that could be in view. */
const SHAPE_CELLS = 6;
/** A shelf's cards in view at once: the first, and the next peeking in. */
const SHELF_IN_VIEW = 2;

/**
 * The gallery's own shape, drawn the moment New Plan opens so it slides up at
 * once: each shelf it will have under its own title, its cards as breathing
 * blocks at their size, and More sermons' first rows — exactly where the
 * thumbnails then come in (`SkeletonHandoff`).
 */
export function GalleryShape({ shelves }: { shelves: Shelves<unknown> }) {
  return (
    <View testID="new-plan-gallery-shape" style={styles.gallery}>
      {GALLERY_SHELVES.map(
        ({ key, title, id }) =>
          shelves[key].length > 0 && (
            <LandingSection key={key} testID={`${id}-shape`} title={title}>
              <SermonShelfSkeleton
                testID={`${id}-shape-cards`}
                count={Math.min(SHELF_IN_VIEW, shelves[key].length)}
              />
            </LandingSection>
          ),
      )}
      {shelves.more.length > 0 && (
        <LandingSection testID="new-plan-more-shape" title="More sermons">
          <SermonGridSkeleton
            testID="new-plan-more-shape-cards"
            count={Math.min(SHAPE_CELLS, shelves.more.length)}
          />
        </LandingSection>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The landing's own gap between its sections.
  gallery: { gap: space[32] },
});
