import { StyleSheet, View } from "react-native";
import { ChevronLeft, ChevronRight, RotateCcw, Shuffle } from "lucide-react-native";

import { space } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { Toggle } from "@/ui/atoms/Toggle";
import { FilterPills } from "@/ui/molecules/FilterPills";
import { StepScale } from "@/ui/molecules/StepScale";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { GALLERY_LENGTHS, type SculptureGalleryView } from "../hooks/use-sculpture-gallery";

/** Deepest the gallery lets the formations read: twice as built, to see past it. */
const MAX_DEPTH = 24;
/** The fewest and most marks a finished plan can carry here, and the step between. */
const MARKS = { min: 50, max: 700, step: 25 };
/** The least and most of its room a finished plan's words can fill (%), and the step between. */
const TEXT_FILL = { min: 20, max: 100, step: 5 };
/** Deepest it lets the letters be cut. */
const MAX_TEXT_DEPTH = 16;

const LENGTH_OPTIONS = GALLERY_LENGTHS.map((label) => ({ label }));

/** A labelled control: its name over it, in the app's tracked label. */
function Control({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.control}>
      <MonoLabel variant="labelTracked" tone="textSupporting">
        {label}
      </MonoLabel>
      {children}
    </View>
  );
}

/** A switch with what it switches beside it. */
function Switch(props: {
  label: string;
  value: boolean;
  onChange: (on: boolean) => void;
  testID: string;
}) {
  return (
    <View style={styles.switch}>
      <SFProBody>{props.label}</SFProBody>
      <Toggle
        testID={props.testID}
        value={props.value}
        onValueChange={props.onChange}
        accessibilityLabel={props.label}
      />
    </View>
  );
}

/** The gallery's controls: the stage, the plan, its length, the optional steps, the depth, replay, the sheet. */
export function GalleryControls({ view }: { view: SculptureGalleryView }) {
  return (
    <View style={styles.controls}>
      <Control label={`Stage ${view.stage} of ${view.stageCount}`}>
        <StepScale
          testID="gallery-stage"
          value={view.stage}
          min={0}
          max={view.stageCount}
          step={1}
          onChange={view.pickStage}
          accessibilityLabel="Stage"
        />
      </Control>
      <Control label={view.planLabel}>
        <View style={styles.row}>
          <CompactButton
            testID="gallery-previous"
            label="Previous"
            icon={ChevronLeft}
            tone="soft"
            onPress={view.previous}
          />
          <CompactButton
            testID="gallery-random"
            label="Random"
            icon={Shuffle}
            tone="soft"
            onPress={view.surprise}
          />
          <CompactButton
            testID="gallery-next"
            label="Next"
            icon={ChevronRight}
            iconPosition="end"
            tone="soft"
            onPress={view.next}
          />
        </View>
      </Control>
      <Control label="Days">
        <FilterPills
          testID="gallery-days"
          options={LENGTH_OPTIONS}
          selected={view.lengthDays}
          onSelect={view.pickLength}
          tight
        />
      </Control>
      <Switch
        testID="gallery-reflect"
        label="Reflect done"
        value={view.extras.reflect}
        onChange={view.toggleReflect}
      />
      <Switch
        testID="gallery-quick-check"
        label="Quick Check done"
        value={view.extras.quickCheck}
        onChange={view.toggleQuickCheck}
      />
      <Control label={`Depth ${view.depth}`}>
        <StepScale
          testID="gallery-depth"
          value={view.depth}
          min={0}
          max={MAX_DEPTH}
          step={1}
          onChange={view.pickDepth}
          accessibilityLabel="Depth"
        />
      </Control>
      <Control label={`Terrain marks ${view.marks}`}>
        <StepScale
          testID="gallery-marks"
          value={view.marks}
          min={MARKS.min}
          max={MARKS.max}
          step={MARKS.step}
          onChange={view.pickMarks}
          accessibilityLabel="Terrain marks"
        />
      </Control>
      <Control label={`Text ${view.textFill}% of its room`}>
        <StepScale
          testID="gallery-text-fill"
          value={view.textFill}
          min={TEXT_FILL.min}
          max={TEXT_FILL.max}
          step={TEXT_FILL.step}
          onChange={view.pickTextFill}
          accessibilityLabel="Text"
        />
      </Control>
      <Control label={`Letters depth ${view.textDepth}`}>
        <StepScale
          testID="gallery-text-depth"
          value={view.textDepth}
          min={0}
          max={MAX_TEXT_DEPTH}
          step={1}
          onChange={view.pickTextDepth}
          accessibilityLabel="Letters depth"
        />
      </Control>
      <CompactButton
        testID="gallery-replay"
        label="Replay growth"
        icon={RotateCcw}
        tone="dark"
        align="start"
        onPress={view.replay}
      />
      <Switch
        testID="gallery-simple-cross"
        label="Simple cross"
        value={view.simpleCross}
        onChange={view.toggleSimpleCross}
      />
      <Switch
        testID="gallery-sheet"
        label="Contact sheet"
        value={view.sheet}
        onChange={view.toggleSheet}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { gap: space[24] },
  control: { gap: space[8] },
  row: { flexDirection: "row", gap: space[8], flexWrap: "wrap" },
  switch: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
