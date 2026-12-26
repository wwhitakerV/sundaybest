import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { getFilmTheme, useTheme } from "@/theme";
import { NotFoundScreen } from "@/ui/organisms/NotFoundScreen";
import type { PlanetPlace } from "../../hooks/planet-place";
import type { FilmStage } from "../../hooks/use-film-stage";
import { useWhatYouCovered } from "../../hooks/use-what-you-covered";
import { FilmFlood } from "./FilmFlood";
import { WhatYouCoveredFilm } from "./WhatYouCoveredFilm";

/** Where the flood starts, of the planet's room's narrower side: just inside the disc's edge. */
const FLOOD_FROM = 0.4;

type Props = {
  planId: string;
  /** Progress's film stage, read by its planet. */
  stage: FilmStage;
  /** Where Progress's planet sits on Progress. */
  place: PlanetPlace;
  /** Closed: back on Progress. */
  onClose: () => void;
  /** The tab bar back, as the flood is drawn back into the planet. */
  onTabBarAway: (away: boolean) => void;
};

/**
 * "What you covered" open over Progress (`WhatYouCoveredFilm`), drawn under
 * Progress's own planet. Its flood pours out of the planet on the very
 * first frame after the tap, on the tap's own clock with the planet's spin
 * (`FilmFlood`, `sinceTap`) — drawn before the film's many parts are made,
 * which come a frame on, so nothing holds it back. A plan that couldn't be
 * reached offers to try again beside the way out; one that isn't there
 * says so, with the way back.
 */
export function FilmOverlay({ planId, stage, place, onClose, onTabBarAway }: Props) {
  const view = useWhatYouCovered({ planId, close: onClose });
  const instant = useReduceMotion();
  const theme = useTheme();
  const white = getFilmTheme(theme, "white").colors.background;
  // The film's parts are made a frame after the flood starts, never holding back its first frame.
  const [made, setMade] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMade(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const saysSo = !view.found && !view.loading;
  // Saying the plan can't be shown, over the page: Progress's planet is out of sight under it.
  useLayoutEffect(() => {
    if (!saysSo) return;
    stage.covered.set(true);
    return () => stage.covered.set(false);
  }, [saysSo, stage]);
  // Kept while the planet stays put, so the mist and flood aren't drawn afresh on every render.
  const origin = useMemo(
    () => ({ x: place.x + place.width / 2, y: place.y + place.height / 2 }),
    [place.x, place.y, place.width, place.height],
  );
  const disc = Math.min(place.width, place.height) * FLOOD_FROM;
  return (
    <View style={styles.fill} pointerEvents="box-none">
      <FilmFlood
        colour={white}
        origin={origin}
        from={disc}
        time={stage.sinceTap}
        leaving={stage.leaving}
        instant={instant}
      />
      {made && view.found && (
        <WhatYouCoveredFilm
          film={view.film}
          timeline={view.timeline}
          scene={view.scene}
          sample={view.sample}
          stage={stage}
          place={place}
          instant={instant}
          onScene={view.onScene}
          onPick={view.onPick}
          onKeep={view.keep}
          onTabBarAway={onTabBarAway}
          close={view.close}
        />
      )}
      {saysSo && (
        <View style={[styles.fill, { backgroundColor: theme.colors.background }]}>
          {view.unreachable ? (
            <NotFoundScreen
              testID="what-you-covered-unreachable"
              title="This plan couldn't be reached"
              message="Check your connection and try again."
              actionLabel="Try again"
              onAction={view.retry}
              secondary={{ label: "Close", onPress: view.close }}
            />
          ) : (
            <NotFoundScreen
              testID="what-you-covered-not-found"
              title="This plan isn't here"
              message="It may have been removed. Your other plans are still on Progress."
              actionLabel="Back to Progress"
              onAction={view.close}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
});
