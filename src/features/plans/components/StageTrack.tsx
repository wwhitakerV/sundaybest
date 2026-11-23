import { StyleSheet, View } from "react-native";
import { Check } from "lucide-react-native";

import { useTheme } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";

/** A stage's circle on the track: room for its numeral ("III" the widest), and its tick once done. */
const TRACK_MARK = 28;
const MARK_BORDER = 2;
const CHECK_SIZE = 16;
/** The line joining the circles: in the rings' light grey, thinner, so it sits behind them. */
const LINE = 1;

/** Where a stage stands, as its circle shows it: done, or still to do (the one you're on among them). */
type TrackState = "done" | "todo";

export type StageTrackProps = {
  state: TrackState;
  /** The stage's number ("IV"), in its circle until it's done. */
  numeral: string;
  /** The first stage has no line above its circle, and the last none below. */
  first: boolean;
  last: boolean;
  /** The circle's middle, from the stage's top (level with its line's first line); centred until measured. */
  markY?: number;
  testID: string;
};

/**
 * One stage's place on the day's track, down the left of its stages: its
 * numbered circle on the thin line that joins them all, ring and line in one
 * light grey (`sequenceLine`), so the numeral in ink, semibold, is what
 * reads. Still to do, a light ring with the stage's numeral in it; done, filled
 * green with a white tick in the numeral's place. The stage you're on is
 * still to do — its label's red paint says where you are. It runs the
 * stage's full height, so stacked stages make one unbroken line, its circle
 * level with the stage's line (`markY`); the line stops at each circle's
 * edge.
 */
export function StageTrack({ state, numeral, first, last, markY, testID }: StageTrackProps) {
  const theme = useTheme();
  const line = { backgroundColor: theme.colors.sequenceLine };
  const placed = markY !== undefined;
  const done = state === "done";

  return (
    <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no">
      <View
        style={[
          placed ? [styles.lineAt, { top: 0, height: markY - TRACK_MARK / 2 }] : styles.line,
          !first && line,
        ]}
      />
      <View
        testID={testID}
        style={[
          styles.mark,
          placed && [styles.markAt, { top: markY - TRACK_MARK / 2 }],
          done
            ? { backgroundColor: theme.colors.success, borderColor: theme.colors.success }
            : { borderColor: theme.colors.sequenceLine },
        ]}
      >
        {done ? (
          <Check
            size={CHECK_SIZE}
            color={theme.colors.onSuccessBright}
            strokeWidth={theme.icon.strokeWidthStrong}
          />
        ) : (
          <MonoLabel
            // Untracked: tracking adds room after the last letter, and a lone "I" sits off-centre.
            variant="numeral"
            tone="text"
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {numeral}
          </MonoLabel>
        )}
      </View>
      <View
        style={[
          placed ? [styles.lineAt, { top: markY + TRACK_MARK / 2, bottom: 0 }] : styles.line,
          !last && line,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Down the stage's full height; its circle in the middle until it's placed.
  track: { width: TRACK_MARK, alignSelf: "stretch", alignItems: "center" },
  line: { flex: 1, width: LINE },
  lineAt: { position: "absolute", left: (TRACK_MARK - LINE) / 2, width: LINE },
  mark: {
    width: TRACK_MARK,
    height: TRACK_MARK,
    borderRadius: TRACK_MARK / 2,
    borderWidth: MARK_BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  markAt: { position: "absolute", left: 0 },
});
