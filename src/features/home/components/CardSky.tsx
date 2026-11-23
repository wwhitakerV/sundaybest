import { StyleSheet, View } from "react-native";

import { skyNow, type RiseGame } from "@/entities/rise";
import { useTheme } from "@/theme";
import { DoubleRule } from "@/ui/atoms/DoubleRule";

/** The room over the board's own sky, so its top breathes. */
const TOP_ROOM = 28;

/**
 * The game card's sky carried up over its board — at the strength the board
 * draws its top (`skyNow`), so there's no seam — topped with the app's
 * double rule (`DoubleRule`, as over the featured study) in the sky a tad
 * deeper: room above the art, and an edge to the card's top.
 */
export function CardSky({ game }: { game: RiseGame }) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={styles.room}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.riseSky, opacity: skyNow(game) },
        ]}
      />
      <DoubleRule color={colors.riseSkyRule} />
    </View>
  );
}

const styles = StyleSheet.create({
  room: { height: TOP_ROOM },
});
