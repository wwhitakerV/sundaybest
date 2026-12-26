import type { View } from "react-native";

import type { PlanetPlace } from "../hooks/planet-place";

/**
 * Where a view sits on the screen, told once the phone has measured it: a
 * planet's room, so Progress can draw its one planet there, over the page.
 */
export function measurePlace(view: View | null, told: (place: PlanetPlace) => void): void {
  view?.measureInWindow((x, y, width, height) => told({ x, y, width, height }));
}
