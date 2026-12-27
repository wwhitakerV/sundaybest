import { Pressable, StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { Play } from "lucide-react-native";

import {
  QuestionLine,
  RiseBoard,
  RiseSky,
  riseStage,
  useSavedCount,
  type RiseGame,
} from "@/entities/rise";
import { space } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";

export type DailyRiseProps = {
  /** "DAY 001". */
  day: string;
  /** The preview, playing itself (`useRiseAutoplay`). */
  game: SharedValue<RiseGame>;
  /** The question of the pair rising now — none between pairs. */
  question: string | null;
  width: number;
  height: number;
  /** Today's score, in a line — once played. */
  played: string | null;
  /** The board failed on the UI thread, where a thrown error would abort the app. */
  onBoardError: (where: string, message: string) => void;
  onOpen: () => void;
};

/**
 * Today's game on Home, plainly a game: a red DAILY GAME label with today's
 * number opposite; the preview, balloons rising and being crossed out, one
 * bursting in black; its name, what it asks, how long it takes, and Play.
 * Once played, today's score in its place.
 */
export function DailyRise({
  day,
  game,
  question,
  width,
  height,
  played,
  onBoardError,
  onOpen,
}: DailyRiseProps) {
  const saved = useSavedCount(game);
  const lineY = riseStage(width, height).lineY;
  return (
    <View testID="home-daily-game" style={styles.section}>
      <View style={styles.labels}>
        <MonoLabel variant="labelTracked" tone="accent">
          DAILY GAME
        </MonoLabel>
        <MonoLabel variant="labelTracked" tone="textSupporting">
          {day}
        </MonoLabel>
      </View>
      <Pressable
        testID="home-daily-game-board"
        accessibilityRole="button"
        accessibilityLabel="Rise. Let the right answer rise: draw any mark on the wrong one before it reaches the line."
        accessibilityHint="Opens today's game"
        onPress={onOpen}
      >
        <RiseSky saved={saved} width={width} fadeTo={lineY} />
        <RiseBoard game={game} width={width} height={height} onError={onBoardError} />
        {question && (
          <QuestionLine
            question={question}
            lineY={lineY}
            inset={QUESTION_INSET}
            variant="questionCompact"
          />
        )}
      </Pressable>
      <View style={styles.words}>
        <SerifTitle variant="title" accessibilityRole="header">
          Rise
        </SerifTitle>
        <SFProBody variant="rowDetail" tone="textSupporting">
          {played ??
            "Six questions, two answers each. Let the right answer rise: draw any mark on the wrong one before it reaches the line. Thirty seconds · New every day."}
        </SFProBody>
      </View>
      <Button
        testID="home-daily-game-play"
        label={played ? "See your result" : "Play"}
        {...(!played && { icon: Play })}
        variant={played ? "soft" : "primary"}
        onPress={onOpen}
      />
    </View>
  );
}

/** The question's room either side, on a board set into the page. */
const QUESTION_INSET = space[12];

const styles = StyleSheet.create({
  section: { gap: space[16] },
  labels: { flexDirection: "row", justifyContent: "space-between", gap: space[12] },
  words: { gap: space[6] },
});
