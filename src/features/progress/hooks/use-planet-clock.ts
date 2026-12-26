import { useEffect } from "react";
import { useFrameCallback, useSharedValue, type SharedValue } from "react-native-reanimated";

/**
 * A planet's own clock (ms): it runs only while it's `moving`, so it carries
 * on from where it stopped — never jumping when Progress is seen again. Given
 * a `speed`, it runs that many times faster: a finish page's planet turning
 * quickly as its day's markings are made, or Progress's spinning as its film
 * opens.
 */
export function usePlanetClock(moving: boolean, speed?: SharedValue<number>): SharedValue<number> {
  const elapsed = useSharedValue(0);
  const clock = useFrameCallback((frame) => {
    const times = speed ? speed.get() : 1;
    elapsed.set(elapsed.get() + (frame.timeSincePreviousFrame ?? 0) * times);
  }, false);
  useEffect(() => {
    clock.setActive(moving);
  }, [clock, moving]);
  return elapsed;
}
