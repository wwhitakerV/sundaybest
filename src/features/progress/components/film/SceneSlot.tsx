import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { getFilmTheme, space, ThemeScope, useTheme } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { useInsets } from "../../hooks/use-insets";
import { leaveSteps } from "../../logic/film-entrance";
import type { FilmScene } from "../../logic/film";
import { SceneView, type SceneActions } from "./SceneView";
import { WashCircle } from "./WashCircle";

type Props = SceneActions & {
  scene: FilmScene;
  /** Its place in the film: the first's colour is the film's flood. */
  index: number;
  /** When it starts, on the film's clock (ms). */
  start: number;
  time: SharedValue<number>;
  instant: boolean;
  /** The scene on screen: only it takes taps. */
  active: boolean;
  /** Where its words start: under the bars and the close. */
  top: number;
  /** How far below `top` the film's planet's room ends: the opening's and end card's words go under it. */
  planetFoot: number;
  /** The middle of the film's planet, on the screen: its colour blooms from there. */
  origin: { x: number; y: number };
  /** The film closing (0–1): its words go first, and the scenes behind it at once (`leaveSteps`). */
  leaving: SharedValue<number>;
};

/**
 * One scene, whole and in its own place: its colour washing in over the scene
 * before (`WashCircle`), then its words over that. Mounted before its time and
 * hidden until it comes, so its colour starts growing on the very frame its
 * time comes, on the film's clock — never a beat late, and never rebuilt.
 */
export function SceneSlot(props: Props) {
  const { scene, index, start, time, instant, active, top, planetFoot, origin } = props;
  const { leaving } = props;
  const { onPick, onKeep, onAnswered, onDone } = props;
  const actions = { onPick, onKeep, onAnswered, onDone };
  const theme = getFilmTheme(useTheme(), scene.field);
  const insets = useInsets();
  // Hidden until its time, under Reduce Motion too: it's mounted ahead, over the scene on screen.
  // Closing, only the scene on screen is left, its colour drawn back over the flood.
  const arrived = useAnimatedStyle(() => ({
    opacity: time.get() >= start && (active || leaving.get() === 0) ? 1 : 0,
  }));
  const words = useAnimatedStyle(() => ({ opacity: 1 - leaveSteps(leaving.get()).words }));
  return (
    <ThemeScope theme={theme}>
      <Animated.View
        testID={`film-slot-${scene.key}`}
        pointerEvents={active ? "box-none" : "none"}
        style={[styles.fill, arrived]}
      >
        <WashCircle
          colour={theme.colors.background}
          start={start}
          first={index === 0}
          continues={scene.continues === true}
          origin={origin}
          time={time}
          leaving={leaving}
          instant={instant}
        />
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.fill,
            styles.page,
            { paddingTop: top, paddingBottom: insets.bottom + space[24] },
            words,
          ]}
        >
          <SceneView
            scene={scene}
            start={start}
            time={time}
            instant={instant}
            planetFoot={planetFoot}
            {...actions}
          />
        </Animated.View>
      </Animated.View>
    </ThemeScope>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
  page: { paddingHorizontal: PAGE_INSET },
});
