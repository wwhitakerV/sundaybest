import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { SerifBody } from "@/ui/typography/SerifBody";
import { letterPose, ribbonLanding } from "./ribbon";

/**
 * The kinds of words the ribbon writes: Home's smaller opening line, then its
 * note; a film's short lines, its largest words, its story, and Scripture.
 */
export type RibbonKind = "intro" | "note" | "filmLine" | "filmHero" | "filmStory" | "scripture";

export type RibbonLetterProps = {
  letter: string;
  slot: number;
  progress: SharedValue<number>;
  kind: RibbonKind;
};

/**
 * One letter of the ribbon, unfurling upward: it starts just below its place,
 * a little small, tipped back on its baseline, and swings up into place as it
 * rises (`letterPose`) — so the line seems to stand up out of the page,
 * never to drop onto it.
 */
export function RibbonLetter({ letter, slot, progress, kind }: RibbonLetterProps) {
  const landing = useAnimatedStyle(() => letterPose(ribbonLanding(progress.get(), slot)));

  return (
    <Animated.View style={[styles.letter, landing]}>
      <Letter kind={kind}>{letter}</Letter>
    </Animated.View>
  );
}

/** One letter, in its kind's type. */
function Letter({ kind, children }: { kind: RibbonKind; children: string }) {
  if (kind === "filmLine") return <DisplayTitle variant="filmLine">{children}</DisplayTitle>;
  if (kind === "filmHero") return <DisplayTitle variant="film">{children}</DisplayTitle>;
  if (kind === "filmStory") return <DisplayTitle variant="filmStory">{children}</DisplayTitle>;
  if (kind === "scripture") return <SerifBody variant="scripture">{children}</SerifBody>;
  return <SerifBody variant={kind === "intro" ? "line" : "standfirst"}>{children}</SerifBody>;
}

const styles = StyleSheet.create({
  // Hinged at its foot: it turns up about its baseline.
  letter: { flexShrink: 0, transformOrigin: "bottom" },
});
