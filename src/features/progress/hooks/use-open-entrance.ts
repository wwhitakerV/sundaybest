import { useEffect } from "react";
import { Easing, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";

import { motion } from "@/theme";

/**
 * How far through its entrance a planet already open when it's shown is
 * (0–1, eased out, over `motion.planObject.enterMs`, for `openEntrance`):
 * nothing of it shows until all of it is `ready` — its pieces' images, its
 * mist, its cross — and it's `known` whether motion is reduced; then it comes
 * in, in one movement. Shown another open plan that has to be made ready, it
 * comes in again. A planet not already `open` (closed, or breaking open as
 * it's watched) is simply there.
 */
export function useOpenEntrance(input: {
  open: boolean;
  ready: boolean;
  known: boolean;
}): SharedValue<number> {
  const { open, ready, known } = input;
  const shown = useSharedValue(open ? 0 : 1);
  const stage = !open ? "there" : ready && known ? "entering" : "waiting";
  useEffect(() => {
    if (stage === "there") return shown.set(1);
    if (stage === "waiting") return shown.set(0);
    const ease = { duration: motion.planObject.enterMs, easing: Easing.out(Easing.cubic) };
    shown.set(withTiming(1, ease));
  }, [shown, stage]);
  return shown;
}
