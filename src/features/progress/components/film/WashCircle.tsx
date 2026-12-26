import { StyleSheet, useWindowDimensions } from "react-native";
import Animated, { Easing, useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { motion } from "@/theme";
import { leaveSteps } from "../../logic/film-entrance";
import { washReach } from "../../logic/wash-reach";

const { washMs, beatFadeMs } = motion.film;
const easeOut = Easing.out(Easing.cubic);

type Props = {
  /** The colour washing in. */
  colour: string;
  /** When it starts, on the film's clock (ms). */
  start: number;
  /** The film's first colour: the flood under the film is it, so it draws none of its own. */
  first: boolean;
  /** Carrying on a day on the same colour: already whole, fading in over the line before, never blooming. */
  continues: boolean;
  /** Where it spreads from: the middle of the film's planet. */
  origin: { x: number; y: number };
  time: SharedValue<number>;
  /** The film closing (0–1): the colour drawn back into the planet (`leaveSteps`). */
  leaving: SharedValue<number>;
  instant: boolean;
};

/**
 * A scene's colour coming in over the last: blooming out of the film's
 * planet as a circle, until it covers the screen to its furthest corner
 * (`washReach`) — never a cut — and, as the film closes, drawn back into
 * it. The film's first colour is its flood (`FilmFlood`), so it draws none.
 * The next line of a day, on the same colour, is whole from the start and
 * fades in (`beatFadeMs`), so the line before simply fades away under it.
 */
export function WashCircle(props: Props) {
  const { colour, start, first, continues, origin, time, leaving, instant } = props;
  const { width, height } = useWindowDimensions();
  const reach = Math.ceil(washReach(origin, { width, height }));
  const wash = useAnimatedStyle(() => {
    const since = time.get() - start;
    const back = 1 - leaveSteps(leaving.get()).colour;
    if (continues) {
      // Closing, it's whole at once: never see-through over the flood as it's drawn back.
      const shown = instant || leaving.get() > 0 ? 1 : Math.min(1, Math.max(0, since / beatFadeMs));
      return { opacity: shown, transform: [{ scale: back }] };
    }
    const done = instant ? 1 : Math.min(1, Math.max(0, since / washMs));
    return { opacity: 1, transform: [{ scale: easeOut(done) * back }] };
  });
  if (first) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.circle,
        {
          width: reach * 2,
          height: reach * 2,
          borderRadius: reach,
          left: origin.x - reach,
          top: origin.y - reach,
          backgroundColor: colour,
        },
        wash,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  circle: { position: "absolute" },
});
