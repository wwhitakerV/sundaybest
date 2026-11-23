import { useState } from "react";
import { useRouter } from "expo-router";

import { getBuildSteps } from "../logic/build-steps";
import { nextHeldView } from "../logic/held-view";
import { useGenerationBar } from "./use-generation-bar";

/**
 * The generation sheet's view model: the bar's build, its steps, and the
 * bar's actions. Each that goes somewhere does it in one movement: the plan
 * opens first and the sheet slides away from over it; New Plan rises over
 * the sheet, and takes it with it when it leaves. The rest close the sheet.
 *
 * Once it has shown a build it never shows its empty state: a ready plan can
 * be taken off the bar while the sheet is up (opened elsewhere, or Open
 * tapped as the sheet slides away), and the sheet keeps it ready — Open
 * still takes the reader to it.
 */
export function useGenerationSheet() {
  const router = useRouter();
  const bar = useGenerationBar();
  const [held, setHeld] = useState(bar.view);
  const view = nextHeldView(held, bar.view);
  if (view !== held) setHeld(view);
  const steps = bar.subject
    ? getBuildSteps(bar.subject.status, bar.subject.lengthDays, bar.subject.quickCheck)
    : [];

  function thenClose(action: () => void) {
    return () => {
      router.back();
      action();
    };
  }

  return {
    view,
    steps,
    close: () => router.back(),
    open: () => {
      bar.openShown(view);
      // A frame on, once the plan's on its way: closed together, iOS would only
      // push it once the sheet had gone — two movements.
      requestAnimationFrame(() => router.back());
    },
    retry: thenClose(bar.retry),
    chooseAnother: bar.chooseAnother,
    dismiss: thenClose(bar.dismiss),
  };
}
