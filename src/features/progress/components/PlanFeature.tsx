import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { Arrive } from "@/ui/arrival/Arrive";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import type { PlanetPlace } from "../hooks/planet-place";
import type { PlanPlanet } from "../hooks/use-plan-planet";
import { PlanetRoom, type PlanetIntro } from "./PlanetRoom";

/** More room under the disc than over it: the foot row set clear of it. */
const FOOT_AIR = space[12];

export type PlanFeatureProps = {
  title: string;
  church: string | null;
  /** Opposite the church, on its line: how far in — Progress's "3 OF 7 DAYS" or "FINISHED". */
  facts?: string;
  /** The plan's planet (`usePlanPlanet`); none drawn until it's known, or when the page draws it over itself (Progress). */
  planet: PlanPlanet | null;
  /** What's set under the planet: Progress's Your story; Plan complete's buttons. */
  foot: ReactNode;
  /** A finish page's opening (`PlanetRoom`'s `intro`): its words come in round the planet after. */
  intro?: PlanetIntro;
  /** Told where the planet's room sits on the screen (`PlanetRoom`'s `onPlace`). */
  onPlanetPlace?: (place: PlanetPlace) => void;
  testID?: string;
};

/**
 * A plan, straight on the page: its title, its church under it; then
 * SundayBest's plan object, centred and as large as the room the page
 * leaves it (`PlanObject`) — the plan's own, its edge lit red as far as
 * it's done — and under it, its `foot`.
 */
export function PlanFeature({
  title,
  church,
  facts,
  planet,
  foot,
  intro,
  onPlanetPlace,
  testID = "progress-plan-feature",
}: PlanFeatureProps) {
  // The words' room, always two lines of title and one of church, whatever this plan's are.
  const [reserve, setReserve] = useState(0);

  return (
    <View testID={testID} style={styles.feature}>
      {/* Above the planet, they come down into place; below it, the foot rises (a finish page's). */}
      <Arrive from="above" order={1}>
        <View style={[styles.words, { minHeight: reserve }]}>
          {/* Unseen: two lines of title and one of church, measured, so the planet never moves. */}
          <View
            style={styles.measure}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onLayout={(event) => setReserve(Math.ceil(event.nativeEvent.layout.height))}
          >
            <SerifTitle variant="title" numberOfLines={2}>
              {"Ag\nAg"}
            </SerifTitle>
            <MonoLabel variant="labelTracked" numberOfLines={1}>
              AG
            </MonoLabel>
          </View>
          <SerifTitle variant="title" accessibilityRole="header" numberOfLines={2}>
            {title}
          </SerifTitle>
          {(church || facts) && (
            <View testID={`${testID}-byline`} style={styles.byline}>
              {/* A long church shortens before it ever pushes how far in off the line. */}
              <MonoLabel
                variant="labelTracked"
                tone="textSupporting"
                numberOfLines={1}
                style={styles.church}
              >
                {church ?? ""}
              </MonoLabel>
              {facts && (
                <MonoLabel variant="labelTracked" tone="textSupporting" numberOfLines={1}>
                  {facts}
                </MonoLabel>
              )}
            </View>
          )}
        </View>
      </Arrive>
      <PlanetRoom
        testID={`${testID}-room`}
        planet={planet}
        style={styles.room}
        {...(intro && { intro })}
        {...(onPlanetPlace && { onPlace: onPlanetPlace })}
      />
      {/* Below comes after above: the foot a beat after the words. */}
      <Arrive from="below" order={2}>
        {foot}
      </Arrive>
    </View>
  );
}

const styles = StyleSheet.create({
  feature: { flex: 1 },
  words: { gap: space[4] },
  byline: { flexDirection: "row", justifyContent: "space-between", gap: space[12] },
  church: { flexShrink: 1 },
  measure: { position: "absolute", left: 0, right: 0, top: 0, opacity: 0, gap: space[4] },
  room: { marginBottom: FOOT_AIR },
});
