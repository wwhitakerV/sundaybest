import type { View } from "react-native";

/** Where something sits on the screen, and its size. */
export type ScreenPlace = { x: number; y: number; width: number; height: number };

/**
 * Where a view sits on the screen, told once the phone has measured it: a
 * planet's room, a thumbnail about to fly. Nothing is told for a view not
 * drawn yet.
 */
export function measureOnScreen(view: View | null, told: (place: ScreenPlace) => void): void {
  view?.measureInWindow((x, y, width, height) => told({ x, y, width, height }));
}
