import { useEffect } from "react";
import { useIsFocused, useRouter } from "expo-router";

/**
 * A finished plan's overview, laid under its reopened Plan complete once
 * that's up (`useLayOverviewUnder`), unanimated and settled: once Plan
 * complete has left and the overview is shown, the ask is dropped, so its own
 * Back animates as any page's does. Not before — while it's covered it's
 * still being laid, and must arrive without its push or entrances.
 */
export function useDropFinishWhenShown(asked: boolean): void {
  const router = useRouter();
  const shown = useIsFocused();
  useEffect(() => {
    // The route's options follow its params; this clears the one that hid the push.
    if (asked && shown) router.setParams({ finish: undefined });
  }, [asked, shown, router]);
}
