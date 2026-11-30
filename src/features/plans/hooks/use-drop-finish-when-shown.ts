import { useEffect } from "react";
import { useIsFocused, useRouter } from "expo-router";

/**
 * A finished plan's overview, slipped in under Plan complete (`openPlanHrefs`)
 * without its push: once Plan complete has left and the overview is shown, the
 * ask is dropped, so its own Back animates as any page's does. Not before —
 * while it's covered, iOS still holds its push, which must stay unanimated.
 */
export function useDropFinishWhenShown(asked: boolean): void {
  const router = useRouter();
  const shown = useIsFocused();
  useEffect(() => {
    // The route's options follow its params; this clears the one that hid the push.
    if (asked && shown) router.setParams({ finish: undefined });
  }, [asked, shown, router]);
}
