import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";

import { controlHeight, motion, radius, useTheme } from "@/theme";
import { SFProLabel } from "@/ui/typography/SFProLabel";
import { getActiveSlotWidths } from "@/utils/layout/getActiveSlotWidths";
import { TabCapsule } from "./TabCapsule";
import { TabRow } from "./TabRow";
import { TodayMark } from "./TodayMark";
import { CAPSULE_H_PADDING, TAB_HEIGHT } from "./tab-bar-geometry";
import { useTabBarReveal } from "./use-tab-bar-reveal";

/** A slot past the days: a faint dot, so the week keeps its rhythm. */
const OUTSIDE_DOT = 4;
/** The day shown's slot: room for "Day 3" and the pill's breathing room round it, as the tab bar's active tab has. */
const ACTIVE_SLOT_WIDTH = 90;
/** Every other slot, at least: a full tap target. */
const LEAST_SLOT_WIDTH = controlHeight.hitTarget;
/** The app's one spring for what's picked, and Reduce Motion honoured. */
const SPRING = { ...motion.slide, reduceMotion: ReduceMotion.System } as const;

/** One of the bar's slots: a day that can be picked, or a slot outside the days, inert. */
export type DayBarSlot =
  | {
      kind: "day";
      number: number;
      done: boolean;
      /** Not open yet: quieter than an open day. */
      locked: boolean;
      today: boolean;
      accessibilityLabel: string;
    }
  | { kind: "outside"; number: number };

export type DayBarProps = {
  slots: readonly DayBarSlot[];
  /** The day shown, by number. */
  selected: number;
  onSelect: (dayNumber: number) => void;
  /** Whether its page is the one shown: it rises in as the tab bar does, and drops when covered or left. */
  shown: boolean;
  /** Each day's slot is this, then `-` and its number; the pill behind the day shown is `-indicator`. */
  testID: string;
};

/**
 * Days as a bar drawn as the tab bar is — its capsule (`TabCapsule`), its
 * row and grey pill (`TabRow`), its rise into place (`useTabBarReveal`) —
 * for a page whose navigation is its days (Plan Detail), so the two are
 * always alike. The day shown reads "Day 3" on the pill, as wide as its
 * words need; the other days sit close, numbers only, sharing what's left —
 * never narrower than a tap. Picking a day, the pill slides and widens to it
 * as the last narrows back. Every day's number in ink, semibold; today's
 * white on a red disc, which grows into a red ring inside the pill when
 * today's the day shown (`TodayMark`). A slot past
 * the days holds a faint dot: not tapped, not read. Nothing changes as one's
 * pressed.
 */
export function DayBar({ slots, selected, onSelect, shown, testID }: DayBarProps) {
  const theme = useTheme();
  const revealStyle = useTabBarReveal(shown);
  // The row's inner width: its full width less the capsule's inset either side.
  const [innerWidth, setInnerWidth] = useState(0);
  const index = Math.max(
    0,
    slots.findIndex((slot) => slot.number === selected),
  );
  const layout = getActiveSlotWidths(innerWidth, slots.length, index, {
    active: ACTIVE_SLOT_WIDTH,
    least: LEAST_SLOT_WIDTH,
  });
  const active = layout.at(index);
  // Where the pill goes, counted from the row's edge as a measured tab's is.
  const activeLayout = active
    ? { x: CAPSULE_H_PADDING + active.x, width: active.width }
    : undefined;

  return (
    <Animated.View testID={testID} accessibilityRole="tablist" style={[styles.bar, revealStyle]}>
      <TabCapsule>
        <TabRow
          activeLayout={activeLayout}
          indicatorTestID={`${testID}-indicator`}
          // Today shown: its red ring takes the pill's place, the grey fading as the ring grows.
          indicatorFaded={slots.some(
            (slot) => slot.kind === "day" && slot.today && slot.number === selected,
          )}
          onLayout={(event) =>
            setInnerWidth(Math.max(0, event.nativeEvent.layout.width - CAPSULE_H_PADDING * 2))
          }
        >
          {layout.length > 0 &&
            slots.map((slot, slotIndex) => (
              <Slot key={slot.number} width={layout.at(slotIndex)?.width ?? 0}>
                {(slotWidth) =>
                  slot.kind === "outside" ? (
                    <View
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      style={styles.fill}
                    >
                      <View style={[styles.outside, { backgroundColor: theme.colors.divider }]} />
                    </View>
                  ) : (
                    <Pressable
                      testID={`${testID}-${slot.number}`}
                      accessibilityRole="tab"
                      accessibilityLabel={slot.accessibilityLabel}
                      accessibilityState={{ selected: slot.number === selected }}
                      onPress={() => onSelect(slot.number)}
                      style={styles.fill}
                    >
                      {slot.today ? (
                        <TodayMark
                          number={slot.number}
                          shown={slot.number === selected}
                          slotWidth={slotWidth}
                          testID={`${testID}-${slot.number}-today`}
                        />
                      ) : (
                        <SFProLabel variant="dayBar" tone="text" numberOfLines={1}>
                          {slot.number === selected ? `Day ${slot.number}` : String(slot.number)}
                        </SFProLabel>
                      )}
                    </Pressable>
                  )
                }
              </Slot>
            ))}
        </TabRow>
      </TabCapsule>
    </Animated.View>
  );
}

/** One slot of the row, its width springing as the day shown moves — set outright the first time. */
function Slot({
  width,
  children,
}: {
  width: number;
  /** Its contents, given its width as it springs (today's ring keeps to it). */
  children: (width: SharedValue<number>) => ReactNode;
}) {
  const sprung = useSharedValue(width);
  useEffect(() => {
    sprung.set(withSpring(width, SPRING));
  }, [width, sprung]);
  const style = useAnimatedStyle(() => ({ width: sprung.get() }));
  return <Animated.View style={[styles.slot, style]}>{children(sprung)}</Animated.View>;
}

const styles = StyleSheet.create({
  bar: { alignSelf: "stretch" },
  // As tall as a tab, so a day's words sit where a tab's icon does.
  slot: { height: TAB_HEIGHT },
  fill: { flex: 1, alignItems: "center", justifyContent: "center" },
  outside: { width: OUTSIDE_DOT, height: OUTSIDE_DOT, borderRadius: radius.pill },
});
