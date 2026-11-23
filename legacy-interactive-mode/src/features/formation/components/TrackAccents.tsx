import { useMemo } from "react";
import { Circle, Path, Skia } from "@shopify/react-native-skia";

import { FORMATION_PAPER } from "@/theme";
import { dayTrackAccentsAt } from "../logic/day-track";
import { AccentArt } from "./AccentArt";
import { withAlpha } from "./ideal-paint";
import { addSmooth } from "./track-path";

/** The strength of the line art and rings, at full strength, against each strand's own. */
const ART_STRENGTH = 0.75;
/** The rings' weight (points). */
const RING_WEIGHT = 0.9;

export type TrackAccentsProps = {
  /** Where they gather, on the canvas. */
  at: { x: number; y: number };
  /** How strong they are, 0–1. */
  strength?: number;
};

/** The track's pencil strands, line art and small rings, gathered round a place: all built once, on the JS thread. */
export function TrackAccents({ at, strength = 1 }: TrackAccentsProps) {
  const accents = useMemo(() => {
    const drawn = dayTrackAccentsAt(at);
    return {
      art: drawn.art,
      rings: drawn.rings,
      strands: drawn.strokes.map((stroke) => {
        const builder = Skia.PathBuilder.Make();
        addSmooth(builder, stroke.points);
        return {
          path: builder.build(),
          width: stroke.width,
          colour: withAlpha(FORMATION_PAPER.graphite, stroke.opacity * strength),
        };
      }),
      colour: withAlpha(FORMATION_PAPER.graphite, ART_STRENGTH * strength),
    };
  }, [at, strength]);
  return (
    <>
      {accents.strands.map((strand, i) => (
        <Path
          key={`strand-${i}`}
          path={strand.path}
          style="stroke"
          strokeWidth={strand.width}
          strokeCap="round"
          color={strand.colour}
        />
      ))}
      {accents.art.map((art) => (
        <AccentArt key={art.seed} {...art} colour={accents.colour} />
      ))}
      {accents.rings.map((ring) => (
        <Circle
          key={`${ring.x}-${ring.y}`}
          cx={ring.x}
          cy={ring.y}
          r={ring.r}
          style="stroke"
          strokeWidth={RING_WEIGHT}
          color={accents.colour}
        />
      ))}
    </>
  );
}
