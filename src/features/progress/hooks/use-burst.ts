import { useEffect } from "react";
import {
  Easing,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { motion } from "@/theme";
import { BURST } from "../logic/burst-shape";

const { burstMs, crossAfterBreakMs, crossFadeMs, crossRiseMs, crossOvershoot } = motion.planObject;
/** When the cross comes into view: just after the shell breaks, once its strain lets go. */
const CROSS_AFTER = BURST.strain * burstMs + crossAfterBreakMs;

/**
 * How far through its burst the shell is (`progress`, 0–1, shaped by
 * `burstShape`): it plays once, over `motion.planObject.burstMs`, when the
 * shell breaks open (`opened` past `openedFrom`), and again for each new
 * `replay` (the gallery's). Otherwise, or `still` (Reduce Motion), it's over:
 * simply open. Until the phone has said whether motion is reduced (`still`
 * null), a shell about to break waits, whole — never opening, or starting to
 * burst, before it's known which it should do.
 *
 * As it bursts, the cross comes into view (`crossRise`, `crossFade`, for
 * `crossPose`) the moment after the shell breaks: it fades in quickly as it
 * slides up slowly, carried a little past where it rests and drifting back,
 * in one motion. Otherwise it simply stands there.
 */
export function useBurst(input: {
  opened: number;
  openedFrom: number | undefined;
  still: boolean | null;
  replay: number;
}): {
  progress: SharedValue<number>;
  crossRise: SharedValue<number>;
  crossFade: SharedValue<number>;
} {
  const { opened, openedFrom, still, replay } = input;
  const breaking = opened > (openedFrom ?? opened);
  const progress = useSharedValue(1);
  const crossRise = useSharedValue(1);
  const crossFade = useSharedValue(1);
  const waiting = breaking && still === null;
  const playing = still !== false || !breaking ? null : `${replay}`;
  useEffect(() => {
    if (playing === null) {
      const at = waiting ? 0 : 1;
      [progress, crossRise, crossFade].forEach((value) => value.set(at));
      return;
    }
    [progress, crossRise, crossFade].forEach((value) => value.set(0));
    progress.set(withTiming(1, { duration: burstMs, easing: Easing.linear }));
    const rise = { duration: crossRiseMs, easing: Easing.out(Easing.back(crossOvershoot)) };
    crossRise.set(withDelay(CROSS_AFTER, withTiming(1, rise)));
    const fade = { duration: crossFadeMs, easing: Easing.out(Easing.quad) };
    crossFade.set(withDelay(CROSS_AFTER, withTiming(1, fade)));
  }, [progress, crossRise, crossFade, playing, waiting]);
  return { progress, crossRise, crossFade };
}
