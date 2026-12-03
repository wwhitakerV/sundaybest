import { StyleSheet, View } from "react-native";

import { radius, useTheme } from "@/theme";
import { VideoThumbnail } from "./VideoThumbnail";

/** The artwork's own corner — less on small artwork, which a large corner turns into a pill. */
const ART_RADIUS = radius[10];
const SMALL_ART_RADIUS = radius[4];
/** Artwork narrower than this is small. */
const SMALL_ART_WIDTH = 80;
/** Round the one picked (Progress's shelf): 2pt in black, close to the artwork. */
const PICKED_EDGE = 2;
const PICKED_ROOM = 2;
/** Round one to tap: 1pt in a light edge, more room inside — a thing to pick up, not a picture on the page. */
const TAPPABLE_EDGE = 1;
const TAPPABLE_ROOM = 4;
const RINGS = {
  picked: { edge: PICKED_EDGE, room: PICKED_ROOM },
  unpicked: { edge: PICKED_EDGE, room: PICKED_ROOM },
  tappable: { edge: TAPPABLE_EDGE, room: TAPPABLE_ROOM },
} as const;

export type FramedThumbnailLook = keyof typeof RINGS;

export type FramedThumbnailProps = {
  uri: string | null;
  /** The artwork's width (16:9): its ring sits outside it. */
  width: number;
  look: FramedThumbnailLook;
  testID?: string;
};

/** How far its ring reaches past its artwork on each side. */
export function frameReach(look: FramedThumbnailLook): number {
  return RINGS[look].edge + RINGS[look].room;
}

/**
 * A sermon's artwork in its ring, the ring's corner following the artwork's
 * curve, its gap and edge outside it: `picked` (black, the plan shown),
 * `unpicked` (the same room, no ring, so nothing moves when the pick does), or
 * `tappable` (thin and light). Nothing changes as it's pressed: the press is
 * its caller's.
 */
export function FramedThumbnail({ uri, width, look, testID }: FramedThumbnailProps) {
  const { colors } = useTheme();
  const { edge, room } = RINGS[look];
  const corner = width < SMALL_ART_WIDTH ? SMALL_ART_RADIUS : ART_RADIUS;
  const color = { picked: colors.text, unpicked: "transparent", tappable: colors.border }[look];
  return (
    <View
      testID={testID}
      style={[
        styles.frame,
        {
          borderWidth: edge,
          padding: room,
          borderColor: color,
          borderRadius: corner + room + edge,
        },
      ]}
    >
      <VideoThumbnail uri={uri} style={{ width, height: (width * 9) / 16, borderRadius: corner }} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: "flex-start" },
});
