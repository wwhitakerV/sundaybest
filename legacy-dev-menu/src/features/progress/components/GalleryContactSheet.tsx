import { StyleSheet, View, useWindowDimensions } from "react-native";

import type { SculpturePart } from "@/entities/sculpture";
import { space } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { PLANET_WHITENESS } from "../logic/planet-surface";
import { PlanObject } from "./PlanObject";

/** Three across: small enough to see the dozen together, large enough to read their forms. */
const ACROSS = 3;
const GAP = space[12];

/**
 * The dozen gallery plans, finished, side by side and still: whether they're
 * different enough from each other, and equally rich.
 */
export function GalleryContactSheet({
  plans,
  depth,
  textDepth,
  marks,
}: {
  plans: readonly {
    id: string;
    parts: readonly SculpturePart[];
    inscription: readonly (readonly string[])[];
    bandAxis: { x: number; y: number; z: number };
    crackTurn: { around: number; mirror: number; flip: number };
  }[];
  depth: number;
  textDepth: number;
  marks: number;
}) {
  const { width } = useWindowDimensions();
  const size = Math.floor((width - PAGE_INSET * 2 - GAP * (ACROSS - 1)) / ACROSS);
  return (
    <View testID="gallery-contact-sheet" style={styles.sheet}>
      {plans.map((plan, index) => (
        <View key={plan.id} style={[styles.cell, { width: size }]}>
          <PlanObject
            testID={`gallery-sheet-${index + 1}`}
            lit={1}
            size={size}
            whiteness={PLANET_WHITENESS}
            parts={plan.parts}
            reliefDepth={depth}
            inscription={plan.inscription}
            bandAxis={plan.bandAxis}
            cracked={1}
            opened={1}
            marks={marks}
            crackTurn={plan.crackTurn}
            textDepth={textDepth}
            small
          />
          <MonoLabel variant="labelTracked" tone="textSupporting">
            {String(index + 1)}
          </MonoLabel>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  cell: { alignItems: "center", gap: space[4] },
});
