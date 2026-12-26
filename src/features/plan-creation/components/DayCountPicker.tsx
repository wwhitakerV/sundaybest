import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import type { PlanLength } from "@/types/domain";
import { controlHeight, motion, useTheme } from "@/theme";
import { describePlanLength, formatPlanLength } from "@/entities/plan";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProTitle } from "@/ui/typography/SFProTitle";
import { PlanChoice } from "./PlanChoice";

const LENGTHS: readonly PlanLength[] = [1, 2, 3, 4, 5, 6, 7];
/** A number's room, and the ring round the one picked: a full tap target. */
const RING = controlHeight.hitTarget;
/** The ring, as heavy as every outline round what's picked. */
const OUTLINE = 2;
/** Every selection outline in the app moves on the same spring. */
const SLIDE = { ...motion.slide, reduceMotion: ReduceMotion.System } as const;

export type DayCountPickerProps = {
  value: PlanLength;
  onChange: (days: PlanLength) => void;
  testID: string;
};

/**
 * How long the plan runs: its lengths, 1 to 7, as plain numbers, and opposite
 * its name the one picked and the day that plan would end. The one picked is
 * ringed in black — one ring, drawn once the numbers are measured, that
 * slides to each length picked.
 */
export function DayCountPicker({ value, onChange, testID }: DayCountPickerProps) {
  const [positions, setPositions] = useState<ReadonlyMap<PlanLength, number>>(new Map());
  const picked = positions.get(value);

  return (
    <PlanChoice
      testID={testID}
      title="LENGTH"
      aside={
        <MonoLabel variant="labelTracked" tone="textSupporting">
          {describePlanLength(value).toUpperCase()}
        </MonoLabel>
      }
    >
      <View style={styles.numbers} accessibilityRole="radiogroup">
        {LENGTHS.map((days) => (
          <Pressable
            key={days}
            testID={`${testID}-${days}`}
            accessibilityRole="radio"
            accessibilityLabel={formatPlanLength(days)}
            accessibilityState={{ selected: days === value }}
            onLayout={({ nativeEvent: { layout } }) =>
              setPositions((current) => new Map(current).set(days, layout.x))
            }
            onPress={() => onChange(days)}
            style={styles.number}
          >
            <SFProTitle variant="headlineRegular">{days}</SFProTitle>
          </Pressable>
        ))}
        {picked !== undefined && <Outline x={picked} testID={`${testID}-outline`} />}
      </View>
    </PlanChoice>
  );
}

/** The ring round the length picked: in place from the start, then sliding to each new one. */
function Outline({ x, testID }: { x: number; testID: string }) {
  const theme = useTheme();
  const position = useSharedValue(x);
  useEffect(() => {
    position.set(withSpring(x, SLIDE));
  }, [x, position]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() }] }));

  return (
    <Animated.View
      testID={testID}
      pointerEvents="none"
      style={[styles.outline, { borderColor: theme.colors.text }, style]}
    />
  );
}

const styles = StyleSheet.create({
  numbers: { flexDirection: "row", justifyContent: "space-between" },
  number: { width: RING, height: RING, alignItems: "center", justifyContent: "center" },
  // Over the numbers, placed along the row by its slide (`translateX`).
  outline: {
    position: "absolute",
    top: 0,
    left: 0,
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: OUTLINE,
  },
});
