import { Pressable, ScrollView, StyleSheet } from "react-native";

import { space } from "@/theme";
import { FramedThumbnail, frameReach } from "@/ui/atoms/FramedThumbnail";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import type { ShelfPlan } from "../logic/plan-feature";

/** A plan's thumbnail on the shelf: small, 16:9 — its artwork alone. */
const THUMB_WIDTH = 92;
/** How far the outline round the plan shown reaches past its artwork. */
const REACH = frameReach("picked");
/** The shelf's height: its thumbnails and their outline. Kept even when it isn't shown, so the plan below never moves. */
export const PLAN_SHELF_HEIGHT = Math.ceil((THUMB_WIDTH * 9) / 16) + REACH * 2;

export type PlanShelfProps = {
  plans: ShelfPlan[];
  picked: string | null;
  onPick: (id: string) => void;
  testID?: string;
};

/**
 * The reader's plans as a shelf of small artworks, swiped through and
 * tapped, as an editorial contents strip: each its sermon's artwork alone
 * (named for VoiceOver), the one shown outlined in black. Runs to the
 * screen's edges, its first and last in line with the page.
 */
export function PlanShelf({
  plans,
  picked,
  onPick,
  testID = "progress-plan-shelf",
}: PlanShelfProps) {
  return (
    <ScrollView
      testID={testID}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.shelf}
      contentContainerStyle={styles.row}
    >
      {plans.map((plan) => {
        const shown = plan.id === picked;
        return (
          <Pressable
            key={plan.id}
            testID={`progress-plan-${plan.id}`}
            accessibilityRole="button"
            accessibilityLabel={plan.title}
            accessibilityState={{ selected: shown }}
            onPress={() => onPick(plan.id)}
            style={styles.plan}
          >
            <FramedThumbnail
              uri={plan.artwork}
              width={THUMB_WIDTH}
              look={shown ? "picked" : "unpicked"}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Out to the screen's edges, so the strip slides under them.
  shelf: { marginHorizontal: -PAGE_INSET, flexGrow: 0 },
  row: { paddingHorizontal: PAGE_INSET - REACH, gap: space[8] },
  plan: { width: THUMB_WIDTH + REACH * 2 },
});
