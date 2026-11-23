import { Fragment } from "react";
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Check, Lock } from "lucide-react-native";

import { iconSize, space, useTheme } from "@/theme";
import { Divider } from "@/ui/atoms/Divider";
import { DotLeader } from "@/ui/atoms/DotLeader";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { toRoman } from "@/utils/text/toRoman";
import { PaintedStageLabel, STAGE_LABEL_LIFT, STAGE_LABEL_ROW } from "./PaintedStageLabel";
import type { DayStepKey, QuickCheckLook, StudyStepLook } from "../logic/day-rail";
import { getStageHeight, type StageFit } from "../logic/plan-days";

/** How quickly a newly picked day's stages ease in, in the place that stays. */
const CONTENT_FADE_MS = 160;
/** The stages' rules: kept in their places, not drawn — the order reads by its leaders and space. */
const RULES_HIDDEN = true;
/** Between a stage's label and its line: room under the paint, so the red one isn't cramped. */
const LABEL_GAP = space[8];
/** A fit's line: one Canela size for every stage, never under the iOS body size. */
function lineVariant(fit: StageFit) {
  switch (fit) {
    case "roomy":
      return "stage";
    case "regular":
      return "stageRegular";
    case "compact":
      return "stageCompact";
  }
}

type StepLook = StudyStepLook | QuickCheckLook;

export type DayStepListProps = {
  /** Which day it is — when it changes, the new day's stages ease in. */
  contentKey: string;
  /** Its study steps in order, its Quick Check last when it has one. */
  steps: readonly StepLook[];
  /** How the stages fit the screen, and the extra room each takes when it has more than it needs. */
  fit: StageFit;
  extra: number;
  onOpenStep: (key: DayStepKey) => void;
  /** Each stage's content as drawn at its fit, so a line that wraps is counted (`useStageFit`). */
  onStageMeasure?: (fit: StageFit, index: number, height: number) => void;
  /** Where the stage you're on sits in the list, for a list that has to scroll to show it. */
  onCurrentLayout?: (y: number) => void;
  /** Each entry is this, then `-` and its stage's key. */
  testIDPrefix: string;
};

/**
 * The day's stages as a Sunday bulletin's order of service: each entry
 * numbered in tracked capitals ("IV · PRAY"), its dots leading across to
 * where it stands (its rules kept, not drawn), over one short, complete line
 * naming what's inside — the reading's title, the passage, the questions to
 * sit with, the prayer's title — in one Canela size, so each reads as a
 * stage to go into, not a page to read. The stage you're on has its label
 * on the SundayBest paint in red (`PaintedStageLabel`); every label row
 * keeps the paint's height, so nothing shifts as it moves. A tick at a done
 * stage's label, "AFTER PRAY" in grey at a Quick Check not open yet, a lock
 * on a day not open yet. Each entry is as tall as its fit
 * (`getStageHeight`) plus the room the screen has spare, and opens its stage.
 */
export function DayStepList({
  contentKey,
  steps,
  fit,
  extra,
  onOpenStep,
  onStageMeasure,
  onCurrentLayout,
  testIDPrefix,
}: DayStepListProps) {
  return (
    <Animated.View
      key={contentKey}
      entering={FadeIn.duration(CONTENT_FADE_MS)}
      testID={`${testIDPrefix}s`}
    >
      {steps.map((step, index) => (
        <Fragment key={step.key}>
          {index > 0 && <Divider hidden={RULES_HIDDEN} />}
          <Entry
            step={step}
            numeral={toRoman(index + 1)}
            fit={fit}
            extra={extra}
            testID={`${testIDPrefix}-${step.key}`}
            onPress={() => onOpenStep(step.key)}
            {...(onStageMeasure && {
              onMeasure: (height: number) => onStageMeasure(fit, index, height),
            })}
            {...(step.status === "current" &&
              onCurrentLayout && {
                onLayout: (event: LayoutChangeEvent) => onCurrentLayout(event.nativeEvent.layout.y),
              })}
          />
        </Fragment>
      ))}
      {/* Closed under its last stage too, so the order reads as finished. */}
      {steps.length > 0 && <Divider hidden={RULES_HIDDEN} />}
    </Animated.View>
  );
}

/** One entry of the order: its number and name, its mark, and its one line. */
function Entry({
  step,
  numeral,
  fit,
  extra,
  testID,
  onPress,
  onMeasure,
  onLayout,
}: {
  step: StepLook;
  numeral: string;
  fit: StageFit;
  extra: number;
  testID: string;
  onPress: () => void;
  onMeasure?: (height: number) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const current = step.status === "current";
  const label = `${numeral} · ${step.label.toUpperCase()}`;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={step.accessibilityLabel}
      accessibilityHint={step.opens ? "Opens it" : undefined}
      disabled={!step.opens}
      onPress={onPress}
      onLayout={onLayout}
      style={[styles.entry, { minHeight: getStageHeight(fit) + extra }]}
    >
      <View
        style={styles.content}
        {...(onMeasure && {
          onLayout: (event: LayoutChangeEvent) => onMeasure(event.nativeEvent.layout.height),
        })}
      >
        <View style={styles.label}>
          {current ? (
            <PaintedStageLabel label={label} />
          ) : (
            <MonoLabel variant="labelTracked" tone="text">
              {label}
            </MonoLabel>
          )}
          {/* As a printed order of service runs each item across to its detail. */}
          <DotLeader />
          <EntryMark step={step} testID={testID} />
        </View>
        {step.detail && (
          // Two lines at most: the fit counts a wrapped line, and nothing runs on past it.
          <SerifTitle
            variant={lineVariant(fit)}
            tone={step.status === "locked" ? "textSupporting" : "text"}
            numberOfLines={2}
          >
            {step.detail}
          </SerifTitle>
        )}
      </View>
    </Pressable>
  );
}

/** Where a stage stands, at its label's right: a tick when done, "AFTER PRAY" for a Quick Check waiting, a lock on a day not open yet. The one you're on says so with its paint. */
function EntryMark({ step, testID }: { step: StepLook; testID: string }) {
  const theme = useTheme();
  if (step.status === "waiting") {
    // Its Quick Check, before Pray's done: when it opens, in the label's grey, so its line stays the count.
    return (
      <MonoLabel variant="labelTracked" tone="textMuted" testID={`${testID}-waiting`}>
        AFTER PRAY
      </MonoLabel>
    );
  }
  if (step.status === "done") {
    return (
      // Lucide keeps its own testID from React Native, so this carries it.
      <View testID={`${testID}-done`}>
        <Check
          size={iconSize.chevron}
          color={theme.colors.text}
          strokeWidth={theme.icon.strokeWidthStrong}
        />
      </View>
    );
  }
  if (step.status === "locked") {
    return (
      <View testID={`${testID}-locked`}>
        <Lock
          size={iconSize.chevron}
          color={theme.colors.textSupporting}
          strokeWidth={theme.icon.strokeWidth}
        />
      </View>
    );
  }
  return null;
}

const styles = StyleSheet.create({
  // Its label and line centred in the height its fit gives it.
  entry: { justifyContent: "center" },
  // Measured as drawn, however many lines its line takes.
  content: { gap: LABEL_GAP },
  // Its name, the leader taking the room between, and its mark opposite — the paint's height
  // kept whether it's painted or not.
  label: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[8],
    minHeight: STAGE_LABEL_ROW,
    paddingTop: STAGE_LABEL_LIFT,
  },
});
