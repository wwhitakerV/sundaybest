import { useEffect } from "react";
import { Gesture } from "react-native-gesture-handler";
import { ReduceMotion, runOnJS, useSharedValue, withSpring } from "react-native-reanimated";

import { motion } from "@/theme";
import { sheetRelease } from "@/utils/motion/sheetRelease";

/** Pulled up, it gives only this much of the pull: a sheet won't rise past its height. */
const RESIST = 0.15;
/** How far a finger moves up or down before it's a drag, not a tap. */
const START = 8;

/**
 * Dragging a sheet down by its top, as iOS's sheets go: it follows the
 * finger down (and barely up); let go past a quarter of its height, or
 * flicked down (`sheetRelease`), it carries straight on off the screen at
 * the finger's speed, on the UI thread — no pause — and is then closed
 * (`onClose`, as a tap above it is); otherwise it springs back. `drag` is how far down it's been pulled, in points; reset
 * each time it's shown again.
 */
export function useSheetDrag(
  visible: boolean,
  height: number,
  onClose: () => void,
  /** As a finger comes down on it, and lifts: for what holds while it's touched (a film). Worklets. */
  hold?: { onHold: () => void; onRelease: () => void },
) {
  const drag = useSharedValue(0);

  useEffect(() => {
    if (visible) drag.set(0);
  }, [visible, drag]);

  const gesture = Gesture.Pan()
    .activeOffsetY([-START, START])
    .onBegin(() => {
      hold?.onHold();
    })
    .onFinalize(() => {
      hold?.onRelease();
    })
    .onUpdate((event) => {
      drag.set(event.translationY > 0 ? event.translationY : event.translationY * RESIST);
    })
    .onEnd((event) => {
      const release = sheetRelease(event.translationY, event.velocityY, height);
      if (!release.closes) {
        drag.set(withSpring(0, { ...motion.sheet, reduceMotion: ReduceMotion.System }));
        return;
      }
      // Off the screen at the finger's own speed, then closed — already out of sight.
      drag.set(
        withSpring(
          height,
          { ...motion.sheetFling, velocity: release.velocity, reduceMotion: ReduceMotion.System },
          () => {
            runOnJS(onClose)();
          },
        ),
      );
    });

  return { drag, gesture };
}
