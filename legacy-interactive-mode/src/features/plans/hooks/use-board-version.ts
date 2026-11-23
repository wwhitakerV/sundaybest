import { useEffect, useSyncExternalStore } from "react";

import { addDevMenuItem } from "@/core/dev-menu/dev-menu";

/** Which interactive board a plan page draws: the journey (v3), the stage (v2), or the track (v1). */
export type BoardVersion = "journey" | "stage" | "track";

/** The board picked from the developer menu, outside React: the menu lives outside it too. */
let chosen: BoardVersion = "journey";
const listeners = new Set<() => void>();

function choose(version: BoardVersion) {
  chosen = version;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The interactive board a plan page draws: the journey, unless the stage
 * (v2) or the track (v1) has been picked from the developer menu —
 * development builds only, so the choice is never drawn on the page itself.
 */
export function useBoardVersion(): BoardVersion {
  useEffect(() => {
    addDevMenuItem("Plan board: Journey (v3)", () => choose("journey"));
    addDevMenuItem("Plan board: Stage (v2)", () => choose("stage"));
    addDevMenuItem("Plan board: Track (v1)", () => choose("track"));
  }, []);
  return useSyncExternalStore(subscribe, () => chosen);
}
