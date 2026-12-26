import { useEffect, useState } from "react";
import { Keyboard, LayoutAnimation, useWindowDimensions, type KeyboardEvent } from "react-native";

/**
 * How far the keyboard covers the screen from its foot — 0 while it's away —
 * from the keyboard's own frame, not a view's measured place (which a modal
 * still fading in gets wrong). Each change lands on the keyboard's own curve,
 * so what sits on it rises and falls with it — unless `animated` is off, for
 * a page whose bar moves itself (`useKeyboardLift`), which a layout animation
 * would fight.
 */
export function useKeyboardOverlap({ animated = true }: { animated?: boolean } = {}): number {
  const { height } = useWindowDimensions();
  const [top, setTop] = useState<number | null>(() => Keyboard.metrics()?.screenY ?? null);

  useEffect(() => {
    const move = ({ duration, endCoordinates }: KeyboardEvent) => {
      if (animated && duration > 0) {
        LayoutAnimation.configureNext({
          duration,
          update: { duration, type: LayoutAnimation.Types.keyboard },
        });
      }
      setTop(endCoordinates.screenY);
    };
    // Up already, if it rose before this listened: the first state reads it (above).
    const subscription = Keyboard.addListener("keyboardWillChangeFrame", move);
    return () => subscription.remove();
  }, [animated]);

  return top === null ? 0 : Math.max(height - top, 0);
}
