import type { ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";

import { PlanetRoom, type PlanetIntro, type PlanPlanet } from "@/features/progress";
import { space } from "@/theme";
import { Arrive } from "@/ui/arrival/Arrive";
import { useFrameClearance } from "@/ui/organisms/ScrollFrame";
import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { SFProBody } from "@/ui/typography/SFProBody";

/**
 * How much of the page's width the planet settles to: it opens larger, to
 * show the day's change, then steps back to sit with the day done.
 */
const DAY_PLANET_MOST = 0.75;

export type DayHeroProps = {
  title: string;
  /** The day's own study, under the day done. */
  dayTitle: string | null;
  planet: PlanPlanet | null;
  /** What waits under its words while the day's on its way. */
  pending?: ReactNode;
  /** The page's opening (`useFinishIntro`): the planet alone first, settling into place. */
  intro: PlanetIntro;
  /** Scrolled out of view: the planet rests. */
  paused: boolean;
  onLayout?: (event: LayoutChangeEvent) => void;
};

/**
 * Day complete's first screen, the moment itself: the plan's planet, three
 * quarters of the page's width once it's settled; under it, centred, the day
 * done and the day's study — filling the room between the page's top and its
 * dock, so the review waits below.
 */
export function DayHero({
  title,
  dayTitle,
  planet,
  pending,
  intro,
  paused,
  onLayout,
}: DayHeroProps) {
  const { height } = useWindowDimensions();
  const clearance = useFrameClearance();
  return (
    <View
      testID="day-complete-hero"
      style={[styles.hero, { minHeight: height - clearance.top - clearance.bottom }]}
      {...(onLayout && { onLayout })}
    >
      <PlanetRoom
        testID="day-complete-planet"
        planet={planet}
        intro={intro}
        most={DAY_PLANET_MOST}
        paused={paused}
      />
      {/* Under the planet, below the screen's middle: the words rise into place once it's settled. */}
      <Arrive from="below" order={1}>
        <View style={styles.words}>
          <DisplayTitle accessibilityRole="header" style={styles.centred}>
            {title}
          </DisplayTitle>
          {dayTitle && (
            <SFProBody tone="textMuted" style={styles.centred}>
              {dayTitle}
            </SFProBody>
          )}
        </View>
        {pending}
      </Arrive>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { paddingBottom: space[24] },
  words: { alignItems: "center", gap: space[8] },
  centred: { textAlign: "center" },
});
