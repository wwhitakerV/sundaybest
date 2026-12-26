import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from "react-native-reanimated";

import { motion, space } from "@/theme";
import { RIBBON_WINDOW, ribbonAt } from "@/ui/ribbon/ribbon";
import { RibbonText } from "@/ui/ribbon/RibbonText";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { FilmLine } from "../../logic/film";

const { film } = motion;

type Props = {
  line: FilmLine;
  /** When it starts typing, on the film's clock (ms). */
  at: number;
  time: SharedValue<number>;
  /** Simply there: nothing types (Reduce Motion). */
  instant: boolean;
  /** Carrying on its day from the screen before: its label is already there, never fading in again. */
  labelHeld?: boolean;
  testID?: string;
};

/**
 * One line of a scene: its label fading in (a day, a passage's reference in
 * spaced capitals; a reflection's question, quiet), then its words typing in
 * on the film's clock, so holding the film holds them mid-word.
 */
export function FilmLineView({ line, at, time, instant, labelHeld = false, testID }: Props) {
  const letterMs = line.slow ? film.wordsLetterMs : film.letterMs;
  // Still before it starts and once it's written: its letters work only while it's writing.
  const progress = useDerivedValue(() =>
    instant
      ? line.text.length + RIBBON_WINDOW
      : ribbonAt(time.get() - at, letterMs, line.text.length),
  );
  const label = useAnimatedStyle(() => ({
    opacity:
      instant || labelHeld ? 1 : Math.min(1, Math.max(0, (time.get() - at) / film.labelFadeMs)),
  }));

  return (
    <View testID={testID} style={styles.line}>
      {line.label !== undefined && (
        <Animated.View style={label}>
          {line.slow ? (
            <SFProBody variant="body" tone="textMuted">
              {line.label}
            </SFProBody>
          ) : (
            <MonoLabel variant="labelTracked" tone="textMuted">
              {line.label}
            </MonoLabel>
          )}
        </Animated.View>
      )}
      {line.text.length > 0 && (
        <RibbonText text={line.text} start={0} progress={progress} kind={line.kind} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { gap: space[8] },
});
