import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";

/**
 * Where a stage's circle sits on the track: level with the middle of its
 * label row, however the stage is centred in its room. Measured as it lays
 * out — the stage's content in the stage, its label row in the content — and
 * `markY` is the sum, from the stage's top; undefined until both are measured.
 */
export function useLabelMark() {
  const [contentY, setContentY] = useState<number | null>(null);
  const [labelMiddle, setLabelMiddle] = useState<number | null>(null);
  const markY = contentY !== null && labelMiddle !== null ? contentY + labelMiddle : undefined;

  return {
    markY,
    onContentLayout: (event: LayoutChangeEvent) => setContentY(event.nativeEvent.layout.y),
    onLabelLayout: (event: LayoutChangeEvent) => {
      const { y, height } = event.nativeEvent.layout;
      setLabelMiddle(y + height / 2);
    },
  };
}
