import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { PAGE_INSET } from "@/ui/organisms/Screen";
import { IDEAL_OBJECTS } from "../logic/formation-ideal";
import { zoomScale } from "../logic/journey-motion";

export type ZoomingWordsProps = {
  /** How far it's zoomed, 0–1, and how strong the page's words are there. */
  zoom: SharedValue<number>;
  strength: SharedValue<number>;
  /** Where the drawing starts on the page: what its focused sculpture's place is measured from. */
  stageY: number;
  children: ReactNode;
};

/** The page's words over the board: scaled evenly round the focused sculpture's centre, as the drawing is, and fading. */
export function ZoomingWords({ zoom, strength, stageY, children }: ZoomingWordsProps) {
  const { width } = useWindowDimensions();
  const first = IDEAL_OBJECTS[0]!;
  const style = useAnimatedStyle(() => ({
    opacity: strength.value,
    transform: [{ scale: zoomScale(zoom.value) }],
  }));
  const anchor = {
    transformOrigin: [first.x * width - PAGE_INSET, first.y * width + stageY, 0] as [number, number, number],
  };
  return <Animated.View style={[styles.fill, anchor, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
