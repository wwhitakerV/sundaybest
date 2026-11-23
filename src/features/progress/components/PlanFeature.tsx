import { StyleSheet, View, useWindowDimensions } from "react-native";
import { ArrowUpRight, MoveRight } from "lucide-react-native";

import { space } from "@/theme";
import { Card } from "@/ui/atoms/Card";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { PlanFeatureView } from "../logic/plan-feature";
import { PLAN_OBJECT_ASPECT, PlanObject } from "./PlanObject";

/** The object's width, of the card's: the card's centrepiece, the words still whole beside it. */
const OBJECT_SHARE = 0.46;
/** How far below the card's top inset the object sits: clear of the ↗ above it. */
const OBJECT_TOP = 40;
/** How far the object leans past the card's right inset, so it's set into the card, not boxed by it. */
const OBJECT_LEAN = 4;
/** The words keep to this share of the card, the object having the rest. */
const WORDS_SHARE = 0.6;

export type PlanFeatureProps = {
  feature: PlanFeatureView;
  onExplore: () => void;
  testID?: string;
};

/**
 * Progress's plan, on a light card: its dates, title and church at the top;
 * SundayBest's plan object at its right (`PlanObject`), its edge lit red as
 * far as the plan's done; the way into the week (↗) over it; and at its foot,
 * how many days have been explored and "Explore your week".
 */
export function PlanFeature({
  feature,
  onExplore,
  testID = "progress-plan-feature",
}: PlanFeatureProps) {
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = screenWidth - PAGE_INSET * 2;
  const size = Math.round(cardWidth * OBJECT_SHARE);
  const objectHeight = Math.round(size * PLAN_OBJECT_ASPECT);

  return (
    <Card testID={testID} kind="feature">
      <View style={{ minHeight: OBJECT_TOP + objectHeight }}>
        <View style={[styles.object, { top: OBJECT_TOP, right: -OBJECT_LEAN }]}>
          <PlanObject lit={feature.lit} size={size} />
        </View>
        <View style={styles.open}>
          <CompactButton
            testID="progress-plan-open"
            label="Explore your week"
            icon={ArrowUpRight}
            iconOnly
            tone="light"
            onPress={onExplore}
          />
        </View>
        <View style={[styles.words, { maxWidth: cardWidth * WORDS_SHARE }]}>
          {feature.range && (
            <MonoLabel variant="labelTracked" tone="textSupporting">
              {feature.range}
            </MonoLabel>
          )}
          <SerifTitle variant="title" accessibilityRole="header" numberOfLines={3}>
            {feature.title}
          </SerifTitle>
          {feature.church && (
            <MonoLabel variant="labelTracked" tone="textSupporting">
              {feature.church}
            </MonoLabel>
          )}
        </View>
      </View>
      <View style={styles.foot}>
        <SFProBody variant="rowDetail" tone="textSupporting">
          {feature.explored}
        </SFProBody>
        <CompactButton
          testID="progress-plan-explore"
          label="Explore your week"
          icon={MoveRight}
          iconPosition="end"
          typeset
          tone="light"
          onPress={onExplore}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  object: { position: "absolute" },
  open: { position: "absolute", top: 0, right: 0 },
  words: { gap: space[6] },
  foot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: space[16],
  },
});
