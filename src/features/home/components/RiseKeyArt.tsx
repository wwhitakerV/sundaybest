import type { Ref } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle } from "react-native-reanimated";

import { RiseFingertip, RiseStillBoard, type RiseGame } from "@/entities/rise";
import { useTheme } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import type { riseCallouts } from "../logic/rise-callouts";
import { RiseCallouts } from "./RiseCallouts";

/** How far in from the art's sides (and its top, past the extra sky's drop) the question sits; the soft white round its letters. */
const EDGE = PAGE_INSET / 2;
const HALO_RADIUS = 6;
/** The question takes no more than this share of the art's width: the rise callout has the rest. */
const QUESTION_SHARE = 0.5;

type Slap = AnimatedStyle<ViewStyle>;

export type RiseKeyArtProps = {
  art: {
    game: RiseGame;
    bare: RiseGame;
    question: string;
    callouts: ReturnType<typeof riseCallouts>;
  };
  width: number;
  height: number;
  artRef: Ref<View>;
  onArtLayout: () => void;
  paintStyle: Slap;
  fingerStyle: Slap;
  correctStyle: Slap;
  wrongStyle: Slap;
  onBoardError: (where: string, message: string) => void;
};

/**
 * The key art: the board bare, and over it the same board painted, shown as
 * far down as the fingertip has painted (`paintStyle`); the fingertip; the
 * question in the sky; and the rules stuck on as callouts. Still once it's
 * played (`useKeyArtReveal`).
 */
export function RiseKeyArt({
  art,
  width,
  height,
  artRef,
  onArtLayout,
  paintStyle,
  fingerStyle,
  correctStyle,
  wrongStyle,
  onBoardError,
}: RiseKeyArtProps) {
  const { colors } = useTheme();
  const side = art.callouts.question.side === "right" ? { right: EDGE } : { left: EDGE };
  return (
    <View ref={artRef} onLayout={onArtLayout} pointerEvents="none" style={{ width, height }}>
      <RiseStillBoard
        game={art.bare}
        finger={null}
        width={width}
        height={height}
        onError={onBoardError}
      />
      <Animated.View style={[styles.paint, { width }, paintStyle]}>
        {/* Laid over the bare board, whose sky shows through: one sky, never two. */}
        <RiseStillBoard
          game={art.game}
          sky={false}
          finger={null}
          width={width}
          height={height}
          onError={onBoardError}
        />
      </Animated.View>
      <Animated.View style={[styles.finger, fingerStyle]}>
        <RiseFingertip x={0} y={0} />
      </Animated.View>
      <SerifTitle
        variant="questionCompact"
        style={[
          styles.question,
          side,
          {
            top: EDGE + art.callouts.question.top,
            maxWidth: width * QUESTION_SHARE,
            textAlign: art.callouts.question.side,
            textShadowColor: colors.background,
            textShadowRadius: HALO_RADIUS,
            textShadowOffset: { width: 0, height: 0 },
          },
        ]}
      >
        {art.question}
      </SerifTitle>
      <RiseCallouts
        callouts={art.callouts}
        width={width}
        correctStyle={correctStyle}
        wrongStyle={wrongStyle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The painted board, cropped from the top down to where the paint's got to.
  paint: { position: "absolute", top: 0, left: 0, overflow: "hidden" },
  // A point the fingertip's centred on, moved along the stroke.
  finger: { position: "absolute", top: 0, left: 0, width: 0, height: 0, overflow: "visible" },
  question: { position: "absolute" },
});
