import { useRef, useState } from "react";
import {
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { space } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import type { PlanPlanet } from "../hooks/use-plan-planet";
import { openingPose } from "../logic/opening-pose";
import { PLANET_WHITENESS } from "../logic/planet-surface";
import { spreadFor } from "../logic/plate-layout";
import { PlanObject } from "./PlanObject";
import type { PlanetFinale } from "./plan-object-props";

/** The planet at its widest, of the page's width: room left at its sides for its shadow. */
const OBJECT_MOST = 0.92;
/** The room above and below the disc. */
const OBJECT_AIR = space[16];

/**
 * A finish page's opening (`useFinishIntro`): `rise` (0–1), the planet
 * coming up from the screen's foot, growing as it comes; `risen`, there in
 * the screen's middle, as large as the page is wide, its change let go to
 * play; `settle` (0–1), it moving and shrinking into its place; or,
 * `inPlace`, it rises straight into its place at its size, its change
 * playing there; `finale`: how far its markings are made, and how fast it
 * turns.
 */
export type PlanetIntro = {
  rise: SharedValue<number>;
  settle: SharedValue<number>;
  risen: boolean;
  inPlace?: boolean;
  finale?: PlanetFinale;
};

export type PlanetRoomProps = {
  /** The plan's planet (`usePlanPlanet`); none drawn until it's known. */
  planet: PlanPlanet | null;
  /** A finish page's opening: it rises in, its change plays, it settles into its room. */
  intro?: PlanetIntro;
  /** How much of the page's width it settles to (`OBJECT_MOST` when not given): a finish page's is smaller. */
  most?: number;
  /** Out of view: its turn stops where it is, so nothing's drawn while no one sees it. */
  paused?: boolean;
  /** Its place in the page's layout: it takes what's left (`flex: 1`) unless told otherwise. */
  style?: StyleProp<ViewStyle>;
  testID: string;
};

/**
 * The room a page leaves its plan's planet: it takes what's left, and the
 * planet is centred in it, as large as it allows and never wider than the
 * page (`PlanObject`) — the same size for every plan on the same page — its
 * broken shell spreading further across into whatever width it leaves
 * (`spreadFor`). On a finish page (`intro`) it rises from the screen's foot
 * to its middle, growing to as large as the page is wide; its change waits
 * until it's there (`held`); then it settles to its room's size and place.
 * It's drawn at its largest throughout and made smaller, so it stays sharp
 * and is never drawn afresh at another size. Out of view (`paused`), its
 * turn stops.
 */
export function PlanetRoom({
  planet,
  intro,
  most = OBJECT_MOST,
  paused = false,
  style,
  testID,
}: PlanetRoomProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const pageWidth = screenWidth - PAGE_INSET * 2;
  const [room, setRoom] = useState(0);
  // How far the room's middle is from the screen's: where the planet starts, on a finish page.
  const [away, setAway] = useState({ x: 0, y: 0 });
  const box = useRef<View>(null);
  const size = Math.max(0, Math.floor(Math.min(pageWidth * most, room - OBJECT_AIR * 2)));
  // At its largest in the screen's middle, then settling — unless it rises straight into its place.
  const large =
    intro && !intro.inPlace ? Math.max(size, Math.floor(pageWidth * OBJECT_MOST)) : size;
  // Its broken shell spreads further across into the page's spare width.
  const spread = spreadFor(size, pageWidth);
  // From the screen's middle to its foot: where the planet starts rising from.
  const below = screenHeight / 2;

  const inPlace = intro?.inPlace ?? false;
  const opening = useAnimatedStyle(() => {
    const rise = intro ? intro.rise.get() : 1;
    const settle = intro ? intro.settle.get() : 1;
    const pose = openingPose({ rise, settle, inPlace, away, below, size, large });
    return { transform: [{ translateX: pose.x }, { translateY: pose.y }, { scale: pose.scale }] };
  });

  return (
    <View
      ref={box}
      testID={testID}
      style={[styles.room, style]}
      onLayout={(event) => {
        setRoom(Math.floor(event.nativeEvent.layout.height));
        if (!intro) return;
        box.current?.measureInWindow((x, y, width, height) =>
          setAway({ x: screenWidth / 2 - (x + width / 2), y: screenHeight / 2 - (y + height / 2) }),
        );
      }}
    >
      {size > 0 && planet && (
        <Animated.View style={[styles.planet, opening]}>
          <PlanObject
            size={large}
            whiteness={PLANET_WHITENESS}
            spread={spread}
            paused={paused}
            {...(intro?.finale && { finale: intro.finale })}
            {...planet}
            // Its change waits until it's risen into place, or its page has come on screen.
            held={(intro ? !intro.risen : false) || planet.waiting}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  room: { flex: 1, alignItems: "center", justifyContent: "center" },
  // Drawn at its own size, whatever its room's: made smaller by its scale, never cut off.
  planet: { alignItems: "center", justifyContent: "center" },
});
