import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme";

export type RoundedEdgeProps = {
  /** The corners' radius: the cards' own, so they round into it along their own curve. */
  radius: number;
  /** How far in from each side the corners sit: where the cards' sides are. */
  inset: number;
  /** Placed by itself, this far down what it's laid over (a header's foot); else where its caller puts it. */
  top?: number;
  /** Their colour, for a bar not in the page's: the page's by default. */
  colour?: string;
  /** Turned over, for the head of a bar at the page's foot: what's above it meets a rounded edge. */
  flipped?: boolean;
  testID?: string;
};

/**
 * Two inward corners in the page's colour, for a list's pinned bar's foot
 * (placed there by its caller): what scrolls up under the bar meets a rounded edge, not a
 * straight cut, and a card flows into it with its corners round to the last.
 * Never touched.
 */
export function RoundedEdge({ radius, inset, top, colour, flipped, testID }: RoundedEdgeProps) {
  const theme = useTheme();
  const fill = colour ?? theme.colors.background;
  // The square's outer corner, less the quarter circle round the window's corner.
  const left = `M0 0 H${radius} A${radius} ${radius} 0 0 0 0 ${radius} Z`;
  const right = `M0 0 H${radius} V${radius} A${radius} ${radius} 0 0 0 0 0 Z`;

  return (
    <View
      testID={testID}
      pointerEvents="none"
      style={[
        styles.edge,
        { height: radius, paddingHorizontal: inset },
        top !== undefined && [styles.placed, { top }],
        flipped && styles.flipped,
      ]}
    >
      <Svg width={radius} height={radius}>
        <Path d={left} fill={fill} />
      </Svg>
      <Svg width={radius} height={radius}>
        <Path d={right} fill={fill} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: { flexDirection: "row", justifyContent: "space-between" },
  placed: { position: "absolute", left: 0, right: 0 },
  flipped: { transform: [{ scaleY: -1 }] },
});
