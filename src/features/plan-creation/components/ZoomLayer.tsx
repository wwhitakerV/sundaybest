import { useEffect, type RefObject } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import type { AnimatedStyle } from "react-native-reanimated";

import { ArtworkFlight } from "@/ui/molecules/ArtworkFlight";
import { useFrameClearance } from "@/ui/organisms/ScrollFrame";

/**
 * Where a tapped thumbnail's copy flies (`useThumbnailZoom`), over all of New
 * Plan: the whole screen, measured once laid out, telling the zoom where the
 * sermon's page's artwork starts — the top of what scrolls. Never takes taps.
 */
export type ZoomLayerProps = {
  layerRef: RefObject<View | null>;
  /** The thumbnail in flight, none while nothing flies. */
  flight: { uri: string | null } | null;
  flightStyle: StyleProp<AnimatedStyle<ViewStyle>>;
  placeLayer: () => void;
  placePage: (top: number) => void;
};

export function ZoomLayer({
  layerRef,
  flight,
  flightStyle,
  placeLayer,
  placePage,
}: ZoomLayerProps) {
  const { top } = useFrameClearance();
  useEffect(() => placePage(top), [placePage, top]);

  return (
    <View
      ref={layerRef}
      testID="new-plan-zoom-layer"
      pointerEvents="none"
      onLayout={placeLayer}
      style={StyleSheet.absoluteFill}
    >
      {flight && (
        <ArtworkFlight testID="new-plan-zoom" thumbnailUrl={flight.uri} style={flightStyle} />
      )}
    </View>
  );
}
