import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { X } from "lucide-react-native";

import { getFilmTheme, space, ThemeScope, useTheme, type FilmField } from "@/theme";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { chromeWeight } from "../../logic/film-chrome";
import { captionIn, leaveSteps } from "../../logic/film-entrance";
import { FilmProgress } from "./FilmProgress";

type Props = {
  /** Every scene's start and colour: the close and bars follow the colour behind them. */
  starts: readonly number[];
  fields: readonly FilmField[];
  /** The bars' scenes, the end card left out. */
  barStarts: readonly number[];
  barLengths: readonly number[];
  time: SharedValue<number>;
  sample: boolean;
  /** The colour at the top: its close is the one VoiceOver reads. */
  spoken: FilmField;
  /** How far down the screen it sits: under the status bar. */
  top: number;
  /** The film closing (0–1): it goes with the words (`leaveSteps`). */
  leaving: SharedValue<number>;
  instant: boolean;
  close: () => void;
};

/**
 * Along the film's top: thin bars for how far it's played, "SAMPLE STORY"
 * while it's one, and the close — just its X, in the ink of the scene it's
 * over (`getFilmTheme`). Drawn once in each of the film's
 * colours, one over another, crossfading on the film's clock as each colour
 * reaches the top (`chromeWeight`), so it changes with the colour on the very
 * frame, never a beat behind. It comes in with the plan's name as the film
 * opens (`captionIn`), and goes first as it closes.
 */
export function FilmChrome(props: Props) {
  const { starts, fields, spoken, top, time, leaving, instant, ...rest } = props;
  const shown = useAnimatedStyle(() => ({
    opacity: (instant ? 1 : captionIn(time.get())) * (1 - leaveSteps(leaving.get()).words),
  }));
  const colours = [...new Set(fields)];
  return (
    <Animated.View style={[styles.chrome, { top }, shown]}>
      {colours.map((field, index) => (
        <ChromeIn
          key={field}
          field={field}
          first={index === 0}
          spoken={field === spoken}
          starts={starts}
          fields={fields}
          time={time}
          {...rest}
        />
      ))}
    </Animated.View>
  );
}

/** The chrome in one colour, showing as much as its colour is at the top. Only the one at the top is read by VoiceOver. */
function ChromeIn({
  field,
  first,
  spoken,
  starts,
  fields,
  barStarts,
  barLengths,
  time,
  sample,
  close,
}: Omit<Props, "top" | "spoken" | "leaving" | "instant"> & {
  field: FilmField;
  first: boolean;
  spoken: boolean;
}) {
  const base = useTheme();
  const weight = useAnimatedStyle(() => ({
    opacity: chromeWeight(field, time.get(), starts, fields),
  }));
  const hidden = spoken
    ? {}
    : {
        accessibilityElementsHidden: true,
        importantForAccessibility: "no-hide-descendants" as const,
      };
  return (
    <ThemeScope theme={getFilmTheme(base, field)}>
      <Animated.View style={[styles.layer, !first && styles.over, weight]} {...hidden}>
        <FilmProgress starts={barStarts} lengths={barLengths} time={time} />
        <View style={styles.row}>
          {sample ? (
            <MonoLabel
              {...(first && { testID: "film-sample" })}
              variant="labelTracked"
              tone="textMuted"
            >
              SAMPLE STORY
            </MonoLabel>
          ) : (
            <View />
          )}
          <HeaderIconButton
            {...(first && { testID: "film-close-button" })}
            icon={X}
            accessibilityLabel="Close"
            onPress={close}
            bare
          />
        </View>
      </Animated.View>
    </ThemeScope>
  );
}

const styles = StyleSheet.create({
  chrome: { position: "absolute", left: PAGE_INSET, right: PAGE_INSET },
  layer: { gap: space[8] },
  // One over another: each colour's chrome over the first, which gives the chrome its height.
  over: { ...StyleSheet.absoluteFill },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
