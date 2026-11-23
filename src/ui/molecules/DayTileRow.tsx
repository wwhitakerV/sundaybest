import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { motion, radius, space, useTheme } from "@/theme";
import { DAY_TILE_HEIGHT, DAY_TILE_WIDTH, DayTile, type DayTileLook } from "./DayTile";

/** Between one day and the next. */
const DAY_GAP = space[6];
/** The outline round the day picked: as heavy as every pick's (UI rules, "Showing what's picked"). */
const OUTLINE = 2;

export type DayTileRowProps = {
  /** Each day: its key, how it reads, and its testID. */
  tiles: readonly { key: string; look: DayTileLook; testID: string }[];
  /** The day picked, by key. */
  selected: string;
  onSelect: (key: string) => void;
  /** The row's width: the page's, inside its inset. */
  width: number;
  /** Shorter than a tile's usual height, for a row that should sit lighter (Progress's week). */
  tileHeight?: number;
  testID: string;
};

/**
 * Days as a row of `DayTile`s across the page — Progress's week, Plan
 * Detail's days — each as wide as fits, never wider than a tile's own, and
 * the day picked outlined in black: one outline, drawn over them, that
 * springs across to each day picked (`motion.slide`).
 */
export function DayTileRow({
  tiles,
  selected,
  onSelect,
  width,
  tileHeight = DAY_TILE_HEIGHT,
  testID,
}: DayTileRowProps) {
  const theme = useTheme();
  const count = Math.max(1, tiles.length);
  const tileWidth = Math.min(DAY_TILE_WIDTH, (width - DAY_GAP * (count - 1)) / count);
  const index = Math.max(
    0,
    tiles.findIndex((tile) => tile.key === selected),
  );

  const outlineX = useSharedValue(index * (tileWidth + DAY_GAP));
  useEffect(() => {
    outlineX.set(withSpring(index * (tileWidth + DAY_GAP), motion.slide));
  }, [index, tileWidth, outlineX]);
  const outlineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: outlineX.get() }] }));

  return (
    <View testID={testID} accessibilityRole="tablist" style={[styles.row, { gap: DAY_GAP }]}>
      <Animated.View
        testID={`${testID}-outline`}
        pointerEvents="none"
        style={[
          styles.outline,
          {
            width: tileWidth,
            height: tileHeight,
            borderColor: theme.colors.text,
            borderRadius: radius[16],
          },
          outlineStyle,
        ]}
      />
      {tiles.map((tile) => (
        <DayTile
          key={tile.key}
          testID={tile.testID}
          look={tile.look}
          selected={tile.key === selected}
          width={tileWidth}
          height={tileHeight}
          onPress={() => onSelect(tile.key)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  // Over the days, placed along the row by its move (`translateX`).
  outline: { position: "absolute", top: 0, left: 0, borderWidth: OUTLINE, zIndex: 1 },
});
