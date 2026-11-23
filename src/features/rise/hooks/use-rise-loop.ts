import { useEffect } from "react";
import {
  runOnJS,
  useFrameCallback,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { advanceRise, type RiseGame } from "@/entities/rise";

/**
 * The board's clock, a frame at a time on the UI thread, while `active` —
 * held still while `frozen` (paint still lands), and never run past `holdAt`
 * (game ms; -1 for no hold), so a coach's freeze lands on its moment exactly.
 * An error there stops the board and is said, never thrown: thrown on the UI
 * thread, it aborts the app.
 */
export function useRiseLoop(
  game: SharedValue<RiseGame>,
  active: boolean,
  frozen: SharedValue<boolean>,
  holdAt: SharedValue<number>,
  onError: (where: string, message: string) => void,
) {
  const broken = useSharedValue(false);
  const loop = useFrameCallback((frame) => {
    if (broken.get() || frozen.get()) return;
    try {
      game.modify((value) => {
        "worklet";
        const step = frame.timeSincePreviousFrame ?? 0;
        const hold = holdAt.get();
        advanceRise(value, hold < 0 ? step : Math.min(step, Math.max(0, hold - value.time)));
        return value;
      });
    } catch (error) {
      broken.set(true);
      runOnJS(onError)("step", String(error));
    }
  }, false);
  useEffect(() => {
    loop.setActive(active);
  }, [active, loop]);
}
