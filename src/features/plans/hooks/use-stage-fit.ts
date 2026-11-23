import { useState } from "react";
import type { LayoutChangeEvent } from "react-native";

import { settleStageFit, type StageFit, type StageMeasures } from "../logic/plan-days";

type DrawnByFit = ReadonlyMap<StageFit, ReadonlyMap<number, number>>;

/**
 * Plan Detail sized to the phone in hand: the page's room (between the
 * header and the day bar) and the day block are measured as they lay out,
 * and the stages take the roomiest fit that keeps the whole day on screen
 * (`settleStageFit`) — roomy, regular, or compact — sharing what's spare.
 * Each stage's content is measured too, at the fit it's drawn at, so a line
 * that wraps is counted (for the day shown, `dayKey`). Only at larger text
 * sizes, when even compact can't fit, do they scroll. `gap` is the room
 * between the day block and the stages.
 */
export function useStageFit(count: number, gap: number, dayKey: string) {
  const [page, setPage] = useState(0);
  const [fullBlock, setFullBlock] = useState(0);
  const [block, setBlock] = useState(0);
  // Each stage's content height, by its place in the list, at each fit it's been drawn at.
  const [drawn, setDrawn] = useState<{ dayKey: string; byFit: DrawnByFit }>({
    dayKey,
    byFit: new Map(),
  });
  const byFit: DrawnByFit = drawn.dayKey === dayKey ? drawn.byFit : new Map();
  const measured: StageMeasures = new Map(
    [...byFit].map(([fit, heights]) => [fit, [...heights.values()]]),
  );
  const settled = settleStageFit({ page, fullBlock, block, count, gap, measured });

  return {
    ...settled,
    onPageLayout: (event: LayoutChangeEvent) => setPage(event.nativeEvent.layout.height),
    onBlockLayout: (event: LayoutChangeEvent) => {
      const height = event.nativeEvent.layout.height;
      setBlock(height);
      // Measured at full size — its art and full title — only when it's drawn that way.
      if (settled.fit !== ("compact" satisfies StageFit)) setFullBlock(height);
    },
    /** A stage's content as drawn at `fit`: its label, its gap, and its line, however many lines. */
    onStageMeasure: (fit: StageFit, index: number, height: number) =>
      setDrawn((current) => {
        const base: DrawnByFit = current.dayKey === dayKey ? current.byFit : new Map();
        const heights = base.get(fit) ?? new Map<number, number>();
        if (heights.get(index) === height) return current;
        return { dayKey, byFit: new Map(base).set(fit, new Map(heights).set(index, height)) };
      }),
  };
}
