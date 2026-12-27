import { useRef, useState } from "react";
import { useWindowDimensions } from "react-native";
import { Easing, withTiming } from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { tapFeedback } from "@/core/haptics/haptics";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import type { PlanetPlace } from "./planet-place";
import { SPIN_MS } from "../logic/tap-spin";
import { useFilmStage } from "./use-film-stage";
import type { PlanPlanet } from "./use-plan-planet";

/** The planet's room when Progress hasn't been laid out yet: about the page's width, in the screen's middle. */
const UNMEASURED_ROOM = 320;

/**
 * "What you covered" over Progress: which plan's film is open, if any — its
 * `session` making each opening a new film — and whether its planet is whole
 * and spins at the tap (`spins`, never under Reduce Motion); the stage Progress's
 * planet reads it by (`useFilmStage`); and where that planet sits, measured
 * on the screen and taken from Progress's own place on it. A second tap
 * while one's open opens nothing, and nothing opens until the plan shown has
 * its own planet (`planet`, never the last plan's kept while it loads). The tab bar steps away while the film
 * asks it to.
 */
export function useFilmOverProgress(planId: string | null, planet: PlanPlanet | null) {
  const instant = useReduceMotion();
  const stage = useFilmStage();
  const [film, setFilm] = useState<{
    planId: string;
    session: number;
    spins: boolean;
  } | null>(null);
  // Each opening a new film, its overlay made afresh, even if one were ever opened straight over another.
  const sessions = useRef(0);
  // Two taps in one moment open one film: the second comes before the first has re-rendered.
  const opening = useRef(false);
  const [tabBarAway, setTabBarAway] = useState(false);
  useHideTabBar(tabBarAway);
  const [room, setRoom] = useState<PlanetPlace | null>(null);
  // Your story's room under the planet, on the screen: it's drawn there, over the planet.
  const [storyRoom, setStoryRoom] = useState<PlanetPlace | null>(null);
  // Progress fills the window under the floating tab bar: at its corner until it's measured.
  const [screen, setScreen] = useState<PlanetPlace>({ x: 0, y: 0, width: 0, height: 0 });
  const window = useWindowDimensions();
  const onPage = (place: PlanetPlace | null) =>
    place ? { ...place, x: place.x - screen.x, y: place.y - screen.y } : null;
  const planetPlace = onPage(room);
  const storyPlace = onPage(storyRoom);
  // The film opens round where the planet is; before it's measured, round the screen's middle.
  const filmPlace = planetPlace ?? {
    x: 0,
    y: (window.height - UNMEASURED_ROOM) / 2,
    width: window.width,
    height: UNMEASURED_ROOM,
  };

  const explore = () => {
    if (!planId || !planet || opening.current) return;
    opening.current = true;
    tapFeedback();
    // Each film starts from its own beginning; the planet reads it from the first frame.
    stage.time.set(0);
    stage.leaving.set(0);
    sessions.current += 1;
    const spins = !instant && (planet.opened ?? 0) === 0;
    // The spin and the flood start here, at the tap, in real time: never waiting for the film.
    stage.spins.set(spins);
    stage.sinceTap.set(0);
    stage.sinceTap.set(
      instant ? SPIN_MS : withTiming(SPIN_MS, { duration: SPIN_MS, easing: Easing.linear }),
    );
    setTabBarAway(true);
    setFilm({ planId, session: sessions.current, spins });
  };
  const closeFilm = () => {
    opening.current = false;
    setFilm(null);
    setTabBarAway(false);
  };
  return {
    film,
    stage,
    explore,
    closeFilm,
    setTabBarAway,
    planetPlace,
    storyPlace,
    filmPlace,
    placePlanet: setRoom,
    placeStory: setStoryRoom,
    placeScreen: setScreen,
  } as const;
}
