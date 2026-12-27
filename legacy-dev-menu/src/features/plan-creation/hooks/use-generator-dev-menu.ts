import { useEffect } from "react";

import { addDevMenuItem } from "@/core/dev-menu/dev-menu";
import { endMockRun, startMockRun } from "../data/mock-run";

/**
 * The generator's mock runs, as items in the developer menu (shake the phone,
 * or tap Home's wordmark in Expo Go) — development builds only (ADR 0035):
 * a made-up plan built through every stage, one that fails partway, and an
 * end to either.
 */
export function useGeneratorDevMenu() {
  useEffect(() => {
    addDevMenuItem("Generator: Start a mock run", () => startMockRun());
    addDevMenuItem("Generator: Start a mock run that fails", () => startMockRun(true));
    addDevMenuItem("Generator: End the mock run", endMockRun);
  }, []);
}
