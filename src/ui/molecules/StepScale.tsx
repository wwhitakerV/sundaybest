import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { Minus, Plus, type LucideIcon } from "lucide-react-native";

import { controlHeight, motion, space, useTheme } from "@/theme";
import { SFProBody } from "@/ui/typography/SFProBody";
import { SFProTitle } from "@/ui/typography/SFProTitle";
import { getNearestStep } from "@/utils/steps/getNearestStep";

/** The step buttons: a full 44pt target, round. */
const BUTTON = controlHeight.hitTarget;
const ICON_SIZE = 20;
/** − and + drawn firmer than the chrome's icons, so they read as controls at a glance. */
const ICON_STROKE = 3;
/** The scale's line, its ruler marks, and the dot that rides it. */
const LINE = 2;
const TICK = { width: 2, height: 10 } as const;
const DOT = 16;
/** Lands on its step quickly and stops dead — no wobble to follow. */
const DOT_SPRING = { ...motion.snap, reduceMotion: ReduceMotion.System } as const;

export type StepScaleProps = {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** What VoiceOver says for a value, e.g. "2 points larger"; the number when left out. */
  valueText?: (value: number) => string;
  /** What VoiceOver calls the control, e.g. "Text size". */
  accessibilityLabel: string;
  testID: string;
};

/**
 * A size picked along a ruled line, between a small A and a large one: a dot
 * at the current step, a mark for every step, and − and + to move it — each
 * stopping at its end. The dot can be dragged, following the finger and
 * picking each step it passes, then landing on the nearest; a tap on the
 * line moves it straight there. One adjustable control to VoiceOver.
 */
export function StepScale({
  value,
  min,
  max,
  step,
  onChange,
  valueText,
  accessibilityLabel,
  testID,
}: StepScaleProps) {
  const theme = useTheme();
  const count = Math.round((max - min) / step) + 1;
  const index = Math.round((value - min) / step);
  const canDecrease = value - step >= min;
  const canIncrease = value + step <= max;
  const [width, setWidth] = useState(0);
  const target = count > 1 ? (index / (count - 1)) * width : 0;
  const position = useSharedValue(target);
  const dragging = useSharedValue(false);
  const picked = useSharedValue(index);
  const placed = useRef(false);

  // To its step: springing there once it's in place; never while a finger holds it.
  useEffect(() => {
    picked.set(index);
    if (width <= 0 || dragging.get()) return;
    position.set(placed.current ? withSpring(target, DOT_SPRING) : target);
    placed.current = true;
  }, [index, target, width, position, dragging, picked]);

  function pick(next: number) {
    const nextValue = min + next * step;
    if (nextValue !== value) onChange(nextValue);
  }

  /**
   * The dot under the finger, kept to the line, and the step nearest it picked.
   * Defined before the gesture that calls it: the Worklets plugin compiles a
   * worklet function to a `var`, which isn't hoisted — the gesture would
   * capture it as undefined, and the first touch would crash the app.
   */
  function follow(x: number) {
    "worklet";
    const left = Math.min(width, Math.max(0, x - DOT / 2));
    position.set(left);
    const nearest = getNearestStep(left, width, count);
    if (nearest === picked.get()) return;
    picked.set(nearest);
    runOnJS(pick)(nearest);
  }

  const drag = Gesture.Pan()
    .minDistance(0)
    .onBegin((event) => {
      dragging.set(true);
      follow(event.x);
    })
    .onUpdate((event) => follow(event.x))
    .onFinalize(() => {
      dragging.set(false);
      const landed = count > 1 ? (picked.get() / (count - 1)) * width : 0;
      position.set(withSpring(landed, DOT_SPRING));
    });

  function decrease() {
    if (canDecrease) onChange(value - step);
  }
  function increase() {
    if (canIncrease) onChange(value + step);
  }

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value, ...(valueText && { text: valueText(value) }) }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === "increment") increase();
        else if (nativeEvent.actionName === "decrement") decrease();
      }}
      style={styles.row}
    >
      <StepButton
        testID={`${testID}-decrease`}
        icon={Minus}
        enabled={canDecrease}
        onPress={decrease}
      />
      <SFProBody variant="label">A</SFProBody>
      <GestureHandlerRootView style={styles.track}>
        <GestureDetector gesture={drag}>
          <View
            testID={`${testID}-track`}
            style={styles.trackArea}
            onLayout={(event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width - DOT)}
          >
            <View
              testID={`${testID}-line`}
              style={[styles.line, { backgroundColor: theme.colors.progressTrack }]}
            />
            <View style={styles.ticks}>
              {Array.from({ length: count }, (_, tick) => (
                <View
                  key={tick}
                  testID={`${testID}-tick-${tick}`}
                  style={[styles.tick, { backgroundColor: theme.colors.progressTrack }]}
                />
              ))}
            </View>
            <ScaleDot position={position} testID={`${testID}-dot`} />
          </View>
        </GestureDetector>
      </GestureHandlerRootView>
      <SFProTitle variant="headline">A</SFProTitle>
      <StepButton
        testID={`${testID}-increase`}
        icon={Plus}
        enabled={canIncrease}
        onPress={increase}
      />
    </View>
  );
}

/** The scale's dot, where the scale puts it: on its step, or under the finger. */
function ScaleDot({ position, testID }: { position: SharedValue<number>; testID: string }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() }] }));

  return (
    <Animated.View
      testID={testID}
      style={[styles.dot, { backgroundColor: theme.colors.text }, style]}
    />
  );
}

function StepButton({
  icon: Icon,
  enabled,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  enabled: boolean;
  onPress: () => void;
  testID: string;
}) {
  const theme = useTheme();

  return (
    <Pressable
      testID={testID}
      disabled={!enabled}
      accessibilityState={{ disabled: !enabled }}
      onPress={onPress}
      style={[
        styles.button,
        { backgroundColor: theme.colors.segmentBackground },
        !enabled && styles.disabled,
      ]}
    >
      <Icon size={ICON_SIZE} color={theme.colors.text} strokeWidth={ICON_STROKE} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space[12] },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { opacity: 0.4 },
  // The full 44pt tall to touch, though only its line and dot are drawn.
  track: { flex: 1, height: BUTTON },
  trackArea: { flex: 1, justifyContent: "center" },
  line: { position: "absolute", left: DOT / 2, right: DOT / 2, height: LINE },
  // Marks sit under the dot's centre at each step, so it lands on one.
  ticks: {
    position: "absolute",
    left: DOT / 2 - TICK.width / 2,
    right: DOT / 2 - TICK.width / 2,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  tick: { width: TICK.width, height: TICK.height },
  dot: { position: "absolute", left: 0, width: DOT, height: DOT, borderRadius: DOT / 2 },
});
