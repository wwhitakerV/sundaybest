import { Pressable, StyleSheet, View } from "react-native";
import Animated, { type SharedValue } from "react-native-reanimated";
import { Play, Timer } from "lucide-react-native";

import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { RiseStillBoard } from "@/entities/rise";
import { pillHitSlop, space } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { Card } from "@/ui/atoms/Card";
import { Sticker } from "@/ui/atoms/Sticker";
import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import { useKeyArtReveal } from "../hooks/use-key-art-reveal";
import type { RiseCardArt as Art } from "../hooks/use-rise-card";
import type { RiseCardAction } from "../logic/rise-card-action";
import { RiseKeyArt } from "./RiseKeyArt";

/** The timer sticker's turn, beside the name. */
const TIMER_TILT = -6;

export type RiseCardProps = {
  card: { width: number; height: number; art: Art | null };
  action: RiseCardAction;
  /** Today's score, once played: in place of the promise. */
  result: { headline: string; meta: string } | null;
  /** How far Home's scrolled: the key art plays as it comes into view. */
  scrolled: SharedValue<number> | null;
  onPress: () => void;
  onHowToPlay: () => void;
  onBoardError: (where: string, message: string) => void;
};

/**
 * Today's game on Home, flat on the page (`Card`: no edge, no shadow, square, its words in line with the page's) —
 * its name under the section's own label — as a game's store screenshot: a run under way, from
 * the game itself — its third pair half a second from the line, the wrong
 * answer painted over, the question in the sky, the rules stuck on as
 * callouts (`RiseKeyArt`), painted and stuck on the first time it's seen
 * (`useKeyArtReveal`); "RISE" large with a "30 SEC" sticker; six questions,
 * thirty seconds, new every day; and one button — How to play until it's
 * learned, then Play today's six, then See your result (today's board in
 * the art). The whole card does what its button does; once learned, How to
 * play stays a quiet link.
 */
export function RiseCard({
  card,
  action,
  result,
  scrolled,
  onPress,
  onHowToPlay,
  onBoardError,
}: RiseCardProps) {
  const key = card.art?.kind === "key" ? card.art : null;
  const reveal = useKeyArtReveal(scrolled, key?.path ?? [], card.height, key !== null);
  return (
    <Card
      kind="feature"
      inset={false}
      fill="page"
      edge={false}
      testID="home-daily-game-board"
      accessibilityLabel={`Rise, the daily trivia game. ${result?.headline ?? "Let the correct answer rise: draw any mark on the wrong one before the line."}`}
      accessibilityHint={action.label}
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.art}>
        {key && (
          <RiseKeyArt
            art={key}
            width={card.width}
            height={card.height}
            artRef={reveal.artRef}
            onArtLayout={reveal.onArtLayout}
            paintStyle={reveal.paintStyle}
            fingerStyle={reveal.fingerStyle}
            correctStyle={reveal.correctStyle}
            wrongStyle={reveal.wrongStyle}
            onBoardError={onBoardError}
          />
        )}
        {card.art?.kind === "today" && (
          <RiseStillBoard
            game={card.art.game}
            finger={null}
            width={card.width}
            height={card.height}
            onError={onBoardError}
          />
        )}
      </View>
      <View style={styles.words}>
        <View style={styles.title}>
          <View style={styles.name}>
            <DisplayTitle variant="page" accessibilityRole="header">
              RISE
            </DisplayTitle>
            <Animated.View style={reveal.timerStyle}>
              <Sticker
                testID="home-daily-game-timer"
                label="30 SEC"
                icon={Timer}
                tone="accent"
                tilt={TIMER_TILT}
              />
            </Animated.View>
          </View>
          <SFProBody tone="text">
            {result?.headline ?? "Six questions. Thirty seconds. New every day."}
          </SFProBody>
          {result && (
            <MonoLabel variant="labelTracked" tone="textSupporting">
              {result.meta}
            </MonoLabel>
          )}
        </View>
        <Button
          testID="home-daily-game-play"
          label={action.label}
          {...(action.kind !== "result" && { icon: Play })}
          variant={action.kind === "result" ? "soft" : "primary"}
          onPress={onPress}
        />
        {action.howToLink && (
          <Pressable
            testID="home-daily-game-how-to-play"
            accessibilityRole="button"
            hitSlop={pillHitSlop}
            onPress={onHowToPlay}
            style={styles.link}
          >
            <SFProBody variant="rowDetail" tone="textSupporting">
              How to play
            </SFProBody>
          </Pressable>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  // Flat on the page: no edge, no shadow — the words in line with the page's.
  card: { overflow: "hidden", borderRadius: 0 },
  // The art's corners are the plan artwork's, so the page's two pictures match.
  art: { overflow: "hidden", borderRadius: FEATURE_ARTWORK_RADIUS },
  words: { paddingVertical: space[20], gap: space[16] },
  title: { gap: space[4] },
  name: { flexDirection: "row", alignItems: "center", gap: space[12] },
  link: { alignSelf: "center" },
});
