import { StyleSheet, View } from "react-native";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";

import { motion } from "@/theme";
import { RIBBON_WINDOW, ribbonAt } from "@/ui/ribbon/ribbon";
import { RibbonText } from "@/ui/ribbon/RibbonText";

const { film } = motion;

type Props = {
  caption: string;
  time: SharedValue<number>;
  instant: boolean;
};

/**
 * Where the film comes from: Progress's own planet (drawn above every
 * scene), and the plan's name at the foot of the screen, centred, in ink at
 * the story's size, typed in as the story's lines are (`RibbonText`) once the
 * flood has closed behind the planet. Under Reduce Motion it's simply there.
 */
export function OpeningScene({ caption, time, instant }: Props) {
  // Still before it starts and once it's written: its letters work only while it's writing.
  const progress = useDerivedValue(() =>
    instant
      ? caption.length + RIBBON_WINDOW
      : ribbonAt(time.get() - film.flood.ms, film.letterMs, caption.length),
  );
  return (
    <View testID="film-opening" style={styles.scene}>
      <RibbonText
        testID="film-opening-title"
        text={caption}
        start={0}
        progress={progress}
        kind="filmStory"
        align="center"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, justifyContent: "flex-end" },
});
