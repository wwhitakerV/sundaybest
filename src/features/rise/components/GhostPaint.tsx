import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { RiseFingertip, type RiseGame } from "@/entities/rise";
import { motion } from "@/theme";
import { pointAlong } from "@/utils/motion/pointAlong";

type Point = { x: number; y: number };

export type GhostPaintProps = {
  game: SharedValue<RiseGame>;
  /** The wrong answer's balloon, and the mark for it: its paint, how much is down at each step, the pen's path. */
  wrong: number;
  paint: number[];
  dabs: number[];
  path: Point[];
  onError: (where: string, message: string) => void;
};

/**
 * The coach showing the move on the frozen board: a fingertip drawing a mark
 * on the wrong answer, the board itself painting it as it goes — the game's
 * own brush and paint (`Balloon.ghost`), never counted as a mark — then the
 * mark held a beat, fading, and again (`motion.ghostPaint`). Drawn and still
 * under Reduce Motion. Touches pass through to the board.
 */
export function GhostPaint({ game, wrong, paint, dabs, path, onError }: GhostPaintProps) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(1);
  const shown = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      progress.set(1);
      shown.set(1);
      return;
    }
    const { strokeMs, holdMs, fadeMs, restMs } = motion.ghostPaint;
    progress.set(0);
    shown.set(1);
    progress.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: strokeMs, easing: Easing.inOut(Easing.quad) }),
          withDelay(holdMs + fadeMs + restMs, withTiming(0, { duration: 0 })),
        ),
        -1,
      ),
    );
    shown.set(
      withRepeat(
        withSequence(
          withDelay(strokeMs + holdMs, withTiming(0, { duration: fadeMs })),
          withDelay(restMs, withTiming(1, { duration: 0 })),
        ),
        -1,
      ),
    );
    return () => {
      cancelAnimation(progress);
      cancelAnimation(shown);
    };
  }, [reduceMotion, progress, shown]);

  // The mark painted on the board as far as the finger's got, at its fade. Said, never thrown.
  useAnimatedReaction(
    () => ({ at: progress.get(), alpha: shown.get() }),
    ({ at, alpha }) => {
      try {
        const step = Math.min(dabs.length - 1, Math.max(0, Math.round(at * (dabs.length - 1))));
        const count = dabs[step] ?? 0;
        game.modify((value) => {
          "worklet";
          const balloon = value.balloons[wrong];
          if (balloon) {
            balloon.ghost = paint.slice(0, count * 4);
            balloon.ghostAlpha = alpha;
          }
          return value;
        });
      } catch (error) {
        runOnJS(onError)("ghost", String(error));
      }
    },
  );

  // Gone with the coach's pointing: the ghost wiped off the board.
  useEffect(
    () => () => {
      game.modify((value) => {
        "worklet";
        const balloon = value.balloons[wrong];
        if (balloon) {
          balloon.ghost = [];
          balloon.ghostAlpha = 0;
        }
        return value;
      });
    },
    [game, wrong],
  );

  const finger = useAnimatedStyle(() => {
    const at = pointAlong(path, progress.get());
    return {
      opacity: shown.get(),
      transform: [{ translateX: at.x }, { translateY: at.y }],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.finger, finger]}>
      <RiseFingertip x={0} y={0} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // A point the fingertip's centred on, moved along the mark.
  finger: { position: "absolute", top: 0, left: 0, width: 0, height: 0, overflow: "visible" },
});
