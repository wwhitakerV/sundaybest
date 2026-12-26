import { BottomFade } from "@/ui/atoms/BottomFade";
import { getBarFade } from "./bar-fade";

export type BarFadeProps = {
  /** The safe area's bottom inset: where the bar sits follows from it. */
  insetBottom: number;
  /** Carried up this far behind something raised above the bar. */
  lift?: number;
  testID?: string;
};

/**
 * The one fade behind every bar at a screen's foot (`getBarFade`), so they
 * all look the same and change together. Drawn up from its container's foot,
 * which is the screen's.
 */
export function BarFade({ insetBottom, lift = 0, testID }: BarFadeProps) {
  const { height, stops } = getBarFade(insetBottom, lift);
  return <BottomFade height={height} stops={stops} {...(testID && { testID })} />;
}
