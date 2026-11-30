import { useState } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

/** Slower than this when the finger lets go, a scroll doesn't coast on: it's at rest. */
const COASTS_ABOVE = 0.01;

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

/**
 * Whether a scroll view is moving (`scrolling`): from a finger starting to
 * drag it until it's at rest — let go without a flick, or once a flick's
 * coast has ended. Its `handlers` go on the scroll view. For something costly
 * to draw that can hold still while the page moves under the eye (Day
 * complete's planet), so the scroll keeps every frame.
 */
export function useScrolling() {
  const [scrolling, setScrolling] = useState(false);
  return {
    scrolling,
    handlers: {
      onScrollBeginDrag: () => setScrolling(true),
      onScrollEndDrag: (event: ScrollEvent) => {
        const speed = Math.abs(event.nativeEvent.velocity?.y ?? 0);
        if (speed <= COASTS_ABOVE) setScrolling(false);
      },
      onMomentumScrollBegin: () => setScrolling(true),
      onMomentumScrollEnd: () => setScrolling(false),
    },
  } as const;
}
