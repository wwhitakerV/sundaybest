import { useCallback, useEffect, useRef, type RefObject } from "react";
import { Easing, useReducedMotion } from "react-native-reanimated";

/** What it scrolls: a scroll view's own `scrollTo`. */
type Scroller = { scrollTo: (to: { y: number; animated: boolean }) => void };

const EASE = Easing.inOut(Easing.cubic);

/**
 * A scroll down (or up) at a pace of the page's own choosing — iOS's
 * animated `scrollTo` has one speed — easing in and out over `durationMs`.
 * Given where the page is and where it's going; a new glide takes over from
 * one under way. Under Reduce Motion it goes straight there.
 */
export function useScrollGlide(scroll: RefObject<Scroller | null>, durationMs: number) {
  const reduceMotion = useReducedMotion();
  const frame = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  return useCallback(
    (from: number, to: number) => {
      stop();
      if (reduceMotion) {
        scroll.current?.scrollTo({ y: to, animated: false });
        return;
      }
      let began: number | null = null;
      const step = (now: number) => {
        began ??= now;
        const t = Math.min(1, (now - began) / durationMs);
        scroll.current?.scrollTo({ y: from + (to - from) * EASE(t), animated: false });
        frame.current = t < 1 ? requestAnimationFrame(step) : null;
      };
      frame.current = requestAnimationFrame(step);
    },
    [scroll, durationMs, reduceMotion, stop],
  );
}
