import { Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { Lock } from "lucide-react-native";

import { iconSize, space, useTheme } from "@/theme";
import { DotLeader } from "@/ui/atoms/DotLeader";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { toRoman } from "@/utils/text/toRoman";
import { PaintedWords, STAGE_LABEL_LIFT, STAGE_LABEL_ROW } from "./PaintedWords";
import { STAGE_CHEVRON_TIP_INSET, StageChevron } from "./StageChevron";
import { StageTrack } from "./StageTrack";
import { useLabelMark } from "../hooks/use-label-mark";
import { type DayStepKey, type QuickCheckLook, type StudyStepLook } from "../logic/day-rail";
import { getStageHeight, type StageFit } from "../logic/plan-days";

/** How quickly a newly picked day's stages ease in, in the place that stays. */
const CONTENT_FADE_MS = 160;
/** Above and below each stage's words: its room on the track, inside the content measured. */
const STAGE_PAD = space[8];
/** Between a stage's label and its line, so everything breathes. */
const LABEL_GAP = space[12];
/** Between the track and a stage's words. */
const TRACK_GAP = space[16];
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
 * The day's stages on a track down their left (`StageTrack`): each stage's
 * numeral in a light ring, filled green with a tick once it's done, level
 * with its label (v2; v1, the open order of service, is in
 * `legacy-plan-detail-v1/`). Each stage: named in tracked capitals
 * ("PRAY"), its dots leading across to what it does — a chevron, or on the
 * stage you're on "START" / "CONTINUE" on the SundayBest paint, bleeding in
 * from the screen's right edge (`PaintedWords`) — over one short, complete line
 * naming what's inside, in one Canela size, the row's largest type. A lock
 * on a day not open yet; a Quick Check waiting on the study opens locked.
 * Every label row keeps the paint's height. Each stage is as tall as its fit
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
        <Entry
          key={step.key}
          step={step}
          numeral={toRoman(index + 1)}
          first={index === 0}
          last={index === steps.length - 1}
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
      ))}
    </Animated.View>
  );
}

/** One stage: its numbered place on the track, its name and dots to what it does, and its one line. */
function Entry({
  step,
  numeral,
  first,
  last,
  fit,
  extra,
  testID,
  onPress,
  onMeasure,
  onLayout,
}: {
  step: StepLook;
  numeral: string;
  first: boolean;
  last: boolean;
  fit: StageFit;
  extra: number;
  testID: string;
  onPress: () => void;
  onMeasure?: (height: number) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}) {
  const mark = useLabelMark();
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
      <StageTrack
        state={step.status === "done" ? "done" : "todo"}
        numeral={numeral}
        first={first}
        last={last}
        {...(mark.markY !== undefined && { markY: mark.markY })}
        testID={step.status === "done" ? `${testID}-done` : `${testID}-track`}
      />
      <View
        style={styles.content}
        onLayout={(event: LayoutChangeEvent) => {
          mark.onContentLayout(event);
          onMeasure?.(event.nativeEvent.layout.height);
        }}
      >
        <View style={styles.label} onLayout={mark.onLabelLayout}>
          <MonoLabel variant="labelTracked" tone="text">
            {step.label.toUpperCase()}
          </MonoLabel>
          {/* As a printed order of service runs each item across to its detail. */}
          <DotLeader />
          <EntryMark step={step} testID={testID} />
          {/* A stage with no line keeps what it does on its label row. */}
          {/* The stage you're on: "START" on the SundayBest paint, where its dots end. */}
          {step.status === "current" && <PaintedWords words="START" side="right" strong />}
          {/* A stage with no line keeps its chevron on its label row. */}
          {!step.detail && <StageChevron />}
        </View>
        {step.detail && (
          // Its line, and what it does level with it: centred on the line, wrapped or not.
          <View style={styles.detail}>
            {/* Two lines at most: the fit counts a wrapped line, and nothing runs on past it. */}
            <SerifTitle
              variant={lineVariant(fit)}
              tone={step.status === "locked" ? "textSupporting" : "text"}
              numberOfLines={2}
              style={styles.detailText}
            >
              {step.detail}
            </SerifTitle>
            <StageChevron />
          </View>
        )}
      </View>
    </Pressable>
  );
}

/** What keeps a stage shut, before its chevron: a lock on a day not open yet. */
function EntryMark({ step, testID }: { step: StepLook; testID: string }) {
  const theme = useTheme();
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
  // Its track, then its content — no room above or below, so the track runs unbroken.
  entry: { flexDirection: "row", alignItems: "center", gap: TRACK_GAP },
  // Measured as drawn, its room on the track included, however many lines its line takes.
  content: { flex: 1, gap: LABEL_GAP, paddingVertical: STAGE_PAD },
  // Its name, the leader taking the room between, and what it does at the end — the paint's
  // height kept whether it's painted or not.
  label: {
    flexDirection: "row",
    alignItems: "center",
    gap: space[8],
    minHeight: STAGE_LABEL_ROW,
    paddingTop: STAGE_LABEL_LIFT,
    // Its dots run on to end level with the chevron's tip below.
    paddingRight: STAGE_CHEVRON_TIP_INSET,
  },
  // Its line, then what it does: centred on the line, however many lines it takes.
  detail: { flexDirection: "row", alignItems: "center", gap: space[12] },
  detailText: { flex: 1 },
});
