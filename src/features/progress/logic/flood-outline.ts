import { motion } from "@/theme";

const { waver, lobes } = motion.film.flood;

/** How many points the flood's edge is drawn through. */
export const FLOOD_POINTS = 96;

/**
 * The edge of the film's flood growing out of the planet: a circle of
 * `radius` round `origin`, wavering a little outward (up to twice
 * `flood.waver` of its radius, in `flood.lobes` slow swells turned by
 * `phase`), so it reads as colour pouring out, never a hard disc. Worklet.
 */
export function floodOutline(
  origin: { x: number; y: number },
  radius: number,
  phase: number,
): { x: number; y: number }[] {
  "worklet";
  const points: { x: number; y: number }[] = [];
  for (let index = 0; index < FLOOD_POINTS; index += 1) {
    const angle = (Math.PI * 2 * index) / FLOOD_POINTS;
    // Two swells at different speeds, so it never settles into a regular flower; always outward.
    const swell =
      0.6 * Math.sin(lobes * angle + phase) + 0.4 * Math.sin((lobes - 2) * angle - phase * 1.7);
    const reach = radius * (1 + waver * (1 + swell));
    points.push({ x: origin.x + Math.cos(angle) * reach, y: origin.y + Math.sin(angle) * reach });
  }
  return points;
}
