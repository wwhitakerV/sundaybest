import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue } from "react-native-reanimated";

import type { PlanetPlace } from "../hooks/planet-place";
import type { FilmStage } from "../hooks/use-film-stage";
import type { PlanPlanet } from "../hooks/use-plan-planet";
import { leaveSteps, planetGrowth } from "../logic/film-entrance";
import { mistSmoke, STILL_MIST } from "../logic/mist-smoke";
import { planetShown } from "../logic/film-timeline";
import { tapSpinSpeed } from "../logic/tap-spin";
import { PlanetRoom } from "./PlanetRoom";

type Props = {
  planet: PlanPlanet;
  /** Where its room sits on Progress, laid out in the page (`PlanFeature`'s, kept empty for it). */
  place: PlanetPlace;
  /** "What you covered", open or not: the planet follows it. */
  stage: FilmStage;
  /** The film's open: the planet is no longer tapped. */
  filmOpen: boolean;
  onPress: () => void;
};

/**
 * Progress's one planet, drawn over the page in its room's place, so
 * "What you covered" can open under it: the very same planet through the
 * film and back — never a copy, never out of sight. Whole, it's a little
 * larger (`growUnbroken`). Tapped, a whole planet spins at once
 * (`tapSpinSpeed`), and any planet grows slowly a fifth larger by the
 * spin's end — its top pinned, growing downward — shrinking back as the
 * film closes (`planetGrowth`); it fades as the story's colour covers it, comes back
 * for the end card (`planetShown`), and as the film closes (`leaveSteps`).
 * Out of sight under a page saying the plan can't be shown (`covered`).
 * Tapped, it opens the film (hidden from VoiceOver: Your story does that).
 */
export function ProgressPlanet({ planet, place, stage, filmOpen, onPress }: Props) {
  // From the tap, on its own clock: it spins at once, whether or not the film's up yet.
  const speed = useDerivedValue(() => {
    const spin = stage.spins.get() ? tapSpinSpeed(stage.sinceTap.get()) : 1;
    // Closing mid-spin, it slows back to its own turn as the film goes.
    return 1 + (spin - 1) * (1 - stage.leaving.get());
  });
  // A finished plan's mist comes alive at the tap, as a whole planet spins; still while the film's away.
  const misty = filmOpen && (planet.opened ?? 0) > 0;
  const smoke = useDerivedValue(() => {
    if (!misty || stage.instant.get()) return STILL_MIST;
    const time = stage.time.get();
    const leaving = stage.leaving.get();
    const seen = stage.active.get()
      ? Math.max(
          planetShown(time, stage.starts.get(), stage.lengths.get()),
          leaveSteps(leaving).planet,
        )
      : 1;
    return mistSmoke({ sinceTap: stage.sinceTap.get(), filmTime: time, leaving, shown: seen });
  });
  const shown = useAnimatedStyle(() => {
    // From the tap, before the film's up, until it's gone: growing with the spin, shrinking back as it closes.
    const scale =
      !filmOpen || stage.instant.get()
        ? 1
        : planetGrowth(stage.sinceTap.get(), stage.leaving.get());
    if (stage.covered.get()) return { opacity: 0, transform: [{ scale: 1 }] };
    if (!stage.active.get()) return { opacity: 1, transform: [{ scale }] };
    const time = stage.time.get();
    const opacity = Math.max(
      planetShown(time, stage.starts.get(), stage.lengths.get()),
      leaveSteps(stage.leaving.get()).planet,
    );
    return { opacity, transform: [{ scale }] };
  });
  return (
    <Animated.View
      testID="progress-planet-layer"
      pointerEvents={filmOpen ? "none" : "box-none"}
      style={[
        styles.layer,
        { top: place.y, left: place.x, width: place.width, height: place.height },
        shown,
      ]}
    >
      <PlanetRoom
        testID="progress-planet"
        planet={planet}
        knownHeight={place.height}
        growUnbroken
        speed={speed}
        smoke={smoke}
        onPress={onPress}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Growing for the film from its top: pinned where it sits on Progress, it grows downward.
  layer: { position: "absolute", transformOrigin: "top" },
});
