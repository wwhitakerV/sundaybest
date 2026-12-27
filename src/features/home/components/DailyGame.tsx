import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { RiseCard } from "./RiseCard";

type CardProps = ComponentProps<typeof RiseCard>;

export type DailyGameProps = {
  /** Today's game number, opposite the label. */
  day: string;
  card: CardProps["card"];
  action: CardProps["action"];
  result: CardProps["result"];
  onCardPress: () => void;
  onHowToPlay: () => void;
  scrolled: CardProps["scrolled"];
  onBoardError: CardProps["onBoardError"];
};

/**
 * Home's Daily game: RISE's game card — its key art and one button
 * (`RiseCard`) — under a red DAILY TRIVIA GAME label and today's number.
 */
export function DailyGame({
  day,
  card,
  action,
  result,
  onCardPress,
  onHowToPlay,
  scrolled,
  onBoardError,
}: DailyGameProps) {
  return (
    <View testID="home-daily-game" style={styles.section}>
      <View style={styles.labels}>
        <MonoLabel variant="labelTracked" tone="accent">
          DAILY TRIVIA GAME
        </MonoLabel>
        <MonoLabel variant="labelTracked" tone="textSupporting">
          {day}
        </MonoLabel>
      </View>
      <RiseCard
        card={card}
        action={action}
        result={result}
        onPress={onCardPress}
        onHowToPlay={onHowToPlay}
        scrolled={scrolled}
        onBoardError={onBoardError}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[16] },
  labels: { flexDirection: "row", justifyContent: "space-between", gap: space[12] },
});
