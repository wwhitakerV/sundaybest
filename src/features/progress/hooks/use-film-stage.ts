import { useMemo } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";

import { SPIN_MS } from "../logic/tap-spin";

/**
 * What Progress's one planet reads of "What you covered" open over it, on
 * the UI thread: whether a film is open (`active`), its clock (`time`), how
 * far it has closed (`leaving`), when its scenes start and how long they
 * last, the time since the tap (`sinceTap`) and whether it spins, and whether it's simply
 * there (`instant`, Reduce Motion). Kept by Progress, so the planet — never
 * the film's own — breathes, spins, fades and comes back with the film.
 */
export type FilmStage = {
  active: SharedValue<boolean>;
  time: SharedValue<number>;
  leaving: SharedValue<number>;
  starts: SharedValue<number[]>;
  lengths: SharedValue<number[]>;
  /** Real time since the tap (ms, up to `SPIN_MS`): the planet's spin and the flood both run on it, never on the film's clock. */
  sinceTap: SharedValue<number>;
  /** Whether the planet tapped is whole, and spins. */
  spins: SharedValue<boolean>;
  instant: SharedValue<boolean>;
  /** A page over Progress instead of the film (a plan that isn't there): the planet's out of sight. */
  covered: SharedValue<boolean>;
};

/**
 * Progress's film stage (`FilmStage`). Who writes what: opening a film
 * (`useFilmOverProgress`) puts its `time` and `leaving` back to their start,
 * before the film's drawn, and starts `sinceTap` running in real time —
 * the spin and the flood run on it, never waiting for the film to be built; the film then runs `time` on its clock and
 * `leaving` as it closes, sets `starts`, `lengths` and `instant`,
 * and holds `active` while it's on screen. An error page in its place holds
 * `covered`.
 */
export function useFilmStage(): FilmStage {
  const active = useSharedValue(false);
  const time = useSharedValue(0);
  const leaving = useSharedValue(0);
  const starts = useSharedValue<number[]>([]);
  const lengths = useSharedValue<number[]>([]);
  const sinceTap = useSharedValue(SPIN_MS);
  const spins = useSharedValue(false);
  const instant = useSharedValue(false);
  const covered = useSharedValue(false);
  return useMemo(
    () => ({ active, time, leaving, starts, lengths, sinceTap, spins, instant, covered }),
    [active, time, leaving, starts, lengths, sinceTap, spins, instant, covered],
  );
}
