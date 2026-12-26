import { Canvas, Path, Skia } from "@shopify/react-native-skia";
import { StyleSheet, useWindowDimensions } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { motion } from "@/theme";
import { floodClosed, leaveSteps } from "../../logic/film-entrance";
import { floodOutline } from "../../logic/flood-outline";
import { washReach } from "../../logic/wash-reach";

const { driftMs } = motion.film.flood;

type Props = {
  /** The film's first colour, poured out over Progress. */
  colour: string;
  /** The middle of Progress's planet: the flood grows out of it. */
  origin: { x: number; y: number };
  /** How far it starts from the middle: the planet's edge, so it shows from the first frame. */
  from: number;
  /** Real time since the tap (`FilmStage`'s `sinceTap`): it runs with the planet's spin. */
  time: SharedValue<number>;
  /** The film closing (0–1): the flood is drawn back into the planet last (`leaveSteps`). */
  leaving: SharedValue<number>;
  instant: boolean;
};

/**
 * The film's first colour pouring out of Progress's planet, which stays
 * above it: from just behind the planet's edge — so it shows from the first
 * frame — out past the screen's furthest corner (`floodClosed`, `washReach`),
 * covering the page round the planet first, its edge wavering a little as it
 * comes (`floodOutline`), as every colour after it blooms out of the planet.
 * As the film closes it's drawn back into the planet, off Progress. Under
 * Reduce Motion it's simply there.
 */
export function FilmFlood({ colour, origin, from, time, leaving, instant }: Props) {
  const { width, height } = useWindowDimensions();
  const reach = washReach(origin, { width, height });
  const path = useDerivedValue(() => {
    const coming = instant ? 1 : floodClosed(time.get());
    const grown = Math.min(coming, 1 - leaveSteps(leaving.get()).flood);
    const radius = from + (reach - from) * grown;
    const phase = ((time.get() + leaving.get() * driftMs) / driftMs) * Math.PI * 2;
    const flood = Skia.PathBuilder.Make();
    const [first, ...rest] = floodOutline(origin, radius, phase);
    if (first && grown > 0) {
      flood.moveTo(first.x, first.y);
      for (const point of rest) flood.lineTo(point.x, point.y);
      flood.close();
    }
    return flood.detach();
  });
  return (
    <Canvas testID="film-flood" pointerEvents="none" style={styles.fill}>
      <Path path={path} color={colour} />
    </Canvas>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
});
