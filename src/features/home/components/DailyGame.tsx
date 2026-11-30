import type { ComponentProps } from "react";
import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import type { GameMode } from "../hooks/use-game-mode";
import { DailyRise } from "./DailyRise";
import { RiseCard } from "./RiseCard";

type CardProps = ComponentProps<typeof RiseCard>;

export type DailyGameProps = ComponentProps<typeof DailyRise> & {
  mode: GameMode;
  card: CardProps["card"];
  action: CardProps["action"];
  result: CardProps["result"];
  onCardPress: () => void;
  onHowToPlay: () => void;
  scrolled: CardProps["scrolled"];
};

/**
 * Home's Daily game: as the developer menu has it (`useGameMode`), RISE's
 * game card — its key art and one button (`RiseCard`) — under a red DAILY
 * TRIVIA GAME label and today's number, or the live preview (`DailyRise`), kept to
 * switch back to.
 */
export function DailyGame({
  mode,
  card,
  action,
  result,
  onCardPress,
  onHowToPlay,
  scrolled,
  ...live
}: DailyGameProps) {
  if (mode === "live") return <DailyRise {...live} />;
  return (
    <View testID="home-daily-game" style={styles.section}>
      <View style={styles.labels}>
        <MonoLabel variant="labelTracked" tone="accent">
          DAILY TRIVIA GAME
        </MonoLabel>
        <MonoLabel variant="labelTracked" tone="textSupporting">
          {live.day}
        </MonoLabel>
      </View>
      <RiseCard
        card={card}
        action={action}
        result={result}
        onPress={onCardPress}
        onHowToPlay={onHowToPlay}
        scrolled={scrolled}
        onBoardError={live.onBoardError}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[16] },
  labels: { flexDirection: "row", justifyContent: "space-between", gap: space[12] },
});
