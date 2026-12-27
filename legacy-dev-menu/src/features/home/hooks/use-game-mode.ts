import { useSyncExternalStore } from "react";

/** How Home shows today's game: the animated card that explains it, or the live preview. */
export type GameMode = "card" | "live";

/** Picked from the developer menu, outside React: the menu lives outside it too. The card by default. */
let mode: GameMode = "card";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Switches Home's game between the card and the live preview (developer menu, ADR 0035). */
export function toggleGameMode(): void {
  mode = mode === "card" ? "live" : "card";
  for (const listener of listeners) listener();
}

/** How Home shows today's game now: the card, unless the developer menu has switched it to live. */
export function useGameMode(): GameMode {
  return useSyncExternalStore(subscribe, () => mode);
}
