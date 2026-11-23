import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { space } from "@/theme";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { BoardStation } from "../logic/board-stations";
import { IdealHeader } from "./IdealHeader";

/** How quickly the settled masthead's words ease in, the opening giving way to them or a new day's arriving. */
const SETTLE_MS = 240;

export type StageMastheadProps = {
  /** The plan's title. */
  title: string | null;
  /** The station in hand: its day heads the page. */
  station: BoardStation | undefined;
  /** The plan's opening: its title set large, as its first visit introduces it. */
  opening: boolean;
  /** The page's width less its insets, and the screen's. */
  width: number;
  screenWidth: number;
  testID: string;
};

/**
 * The stage board's head. On a plan's first visit, its opening: the plan's
 * title as large as its box allows (`IdealHeader`). Once the board moves —
 * and on every visit after — the plan's title settles into one small
 * tracked line, and the day in hand leads: `DAY 01 / 07`, its title and
 * what it sets out to do, changing as the board crosses into a new day.
 */
export function StageMasthead({ title, station, opening, width, screenWidth, testID }: StageMastheadProps) {
  if (opening) {
    return <IdealHeader testID={`${testID}-opening`} width={width} screenWidth={screenWidth} title={title} />;
  }
  return (
    <Animated.View
      key={station?.dayNumber ?? 0}
      entering={FadeIn.duration(SETTLE_MS)}
      testID={testID}
      style={styles.head}
    >
      {title && (
        <MonoLabel variant="labelTracked" tone="textSupporting" numberOfLines={1}>
          {title}
        </MonoLabel>
      )}
      {station && (
        <View style={styles.day}>
          <MonoLabel variant="label" tone="accent">
            {station.dayLabel}
          </MonoLabel>
          <SerifTitle variant="title" accessibilityRole="header" numberOfLines={2}>
            {station.dayTitle}
          </SerifTitle>
          {station.focus && (
            <SFProBody variant="rowDetail" tone="textSupporting" numberOfLines={2}>
              {station.focus}
            </SFProBody>
          )}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  head: { gap: space[12] },
  day: { gap: space[6] },
});
