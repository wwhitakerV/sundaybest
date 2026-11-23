import { StyleSheet, View } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";
import type { ViewStyle } from "react-native";
import { ArrowUp } from "lucide-react-native";

import { Sticker } from "@/ui/atoms/Sticker";
import type { riseCallouts } from "../logic/rise-callouts";

/** Half the room a callout is centred in: wider than any of them, so each centres on its balloon. */
const HALF_ROOM = 100;
/** Each sticker's turn: stuck on by hand, each a different way. */
const TILT = { correct: -3, wrong: 2.5 };

type Slap = AnimatedStyle<ViewStyle>;

export type RiseCalloutsProps = {
  callouts: ReturnType<typeof riseCallouts>;
  width: number;
  correctStyle: Slap;
  wrongStyle: Slap;
};

/** A room `HALF_ROOM` either side of `centerX`, kept on the art: what a callout centres in. */
function roomAt(centerX: number, width: number) {
  const left = Math.min(Math.max(0, centerX - HALF_ROOM), Math.max(0, width - HALF_ROOM * 2));
  return { left, width: HALF_ROOM * 2 };
}

/**
 * The key art's callouts, as a game's store screenshot has them: "Let the
 * correct one rise" over the correct answer, its arrow pointing up out of
 * it, and "Draw any mark on the wrong one" under the wrong one, its arrow pointing
 * up at it — so the picture says the rules before a word under it is read.
 */
export function RiseCallouts({ callouts, width, correctStyle, wrongStyle }: RiseCalloutsProps) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.room,
          roomAt(callouts.rise.centerX, width),
          { bottom: callouts.rise.bottom },
        ]}
      >
        <Animated.View style={correctStyle}>
          <Sticker
            testID="home-daily-game-callout-rise"
            label={"LET THE CORRECT\nONE RISE"}
            icon={ArrowUp}
            stacked
            tilt={TILT.correct}
          />
        </Animated.View>
      </View>
      <View
        style={[styles.room, roomAt(callouts.paint.centerX, width), { top: callouts.paint.top }]}
      >
        <Animated.View style={wrongStyle}>
          <Sticker
            testID="home-daily-game-callout-paint"
            label={"DRAW ANY MARK\nON THE WRONG ONE"}
            icon={ArrowUp}
            stacked
            tilt={TILT.wrong}
          />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  room: { position: "absolute", alignItems: "center" },
});
