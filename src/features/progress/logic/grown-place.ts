import { motion } from "@/theme";

type Place = { x: number; y: number; width: number; height: number };

/**
 * Where Progress's planet's room sits once it's grown for the film
 * (`planetGrow`): its top pinned where it sits on Progress, grown downward
 * and evenly either side. Its own place under Reduce Motion (`instant`),
 * where it doesn't grow.
 */
export function grownPlace(place: Place, instant: boolean): Place {
  if (instant) return place;
  const grow = motion.film.planetGrow;
  const width = place.width * grow;
  return {
    x: place.x - (width - place.width) / 2,
    y: place.y,
    width,
    height: place.height * grow,
  };
}
