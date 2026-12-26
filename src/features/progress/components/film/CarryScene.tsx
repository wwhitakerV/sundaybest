import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { motion, space } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import type { FilmScene } from "../../logic/film";
import { carryActionsAt, carryOptionAt, lineStarts } from "../../logic/film-timeline";
import { CarryChoice } from "./CarryChoice";
import { FilmLineView } from "./FilmLineView";

const { film } = motion;
/** Each button hugs its words, at least this wide (as the end card's). */
const BUTTON_WIDTH = 110;

type Props = {
  scene: FilmScene;
  /** When the scene starts, on the film's clock (ms). */
  start: number;
  time: SharedValue<number>;
  instant: boolean;
  /** A pick made or let go: a selection haptic. */
  onPick: () => void;
  /** What they've picked, to keep. */
  onKeep: (picks: readonly string[]) => void;
  /** Answered, either way: the film goes on to its end card. */
  onAnswered: () => void;
};

/**
 * The question the film ends on: typed in, then what they might carry coming
 * in one after another (what they picked before, picked), and the way on —
 * "Keep these" once something's picked, or "Not now". The film waits here
 * until they answer.
 */
export function CarryScene({ scene, start, time, instant, onPick, onKeep, onAnswered }: Props) {
  const [picks, setPicks] = useState<readonly string[]>(scene.carry?.picked ?? []);
  const options = scene.carry?.options ?? [];
  const question = scene.lines[0];
  const asked = lineStarts(scene)[0] ?? 0;
  const toggle = (option: string) => {
    onPick();
    setPicks((current) =>
      current.includes(option)
        ? current.filter((pick) => pick !== option)
        : options.filter((each) => each === option || current.includes(each)),
    );
  };
  const keep = () => {
    if (picks.length === 0) return;
    onKeep(picks);
    onAnswered();
  };
  return (
    <View style={styles.scene}>
      {question && (
        <FilmLineView
          testID="film-line-question"
          line={question}
          at={start + asked}
          time={time}
          instant={instant}
        />
      )}
      <View>
        {options.map((option, index) => (
          <CarryChoice
            key={option}
            testID={`film-carry-${String(index)}`}
            text={option}
            picked={picks.includes(option)}
            at={start + carryOptionAt(scene, index)}
            time={time}
            instant={instant}
            onPress={() => toggle(option)}
          />
        ))}
      </View>
      <Actions
        after={start + carryActionsAt(scene)}
        time={time}
        instant={instant}
        ready={picks.length > 0}
        onKeep={keep}
        onSkip={onAnswered}
      />
    </View>
  );
}

/** "Not now" and "Keep these", coming in after the options; Keep waits until something's picked. */
function Actions({
  after,
  time,
  instant,
  ready,
  onKeep,
  onSkip,
}: {
  after: number;
  time: SharedValue<number>;
  instant: boolean;
  ready: boolean;
  onKeep: () => void;
  onSkip: () => void;
}) {
  const shown = useAnimatedStyle(() => ({
    opacity: instant ? 1 : Math.min(1, Math.max(0, (time.get() - after) / film.optionFadeMs)),
  }));
  return (
    <Animated.View style={[styles.actions, shown]}>
      <CompactButton
        testID="film-carry-skip"
        label="Not now"
        tone="light"
        minWidth={BUTTON_WIDTH}
        onPress={onSkip}
      />
      <CompactButton
        testID="film-carry-keep"
        label="Keep these"
        tone={ready ? "dark" : "waiting"}
        minWidth={BUTTON_WIDTH}
        onPress={onKeep}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: { flex: 1, justifyContent: "center", gap: space[24] },
  actions: { flexDirection: "row", justifyContent: "center", gap: space[12] },
});
