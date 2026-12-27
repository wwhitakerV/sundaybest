import { useEffect } from "react";
import { router } from "expo-router";

import { addDevMenuItem } from "@/core/dev-menu/dev-menu";

/**
 * The sculpture gallery, as an item in the wordmark's development menu —
 * development builds only (ADR 0035). Home adds it, so it's there from launch.
 */
export function useSculptureGalleryMenu() {
  useEffect(() => {
    addDevMenuItem("Progress: Sculpture gallery", () => router.push("/sculpture-gallery"));
  }, []);
}
