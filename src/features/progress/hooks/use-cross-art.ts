import { Skia, loadData } from "@shopify/react-native-skia";

import { logger } from "@/core/monitoring/logger";
import CROSS_ART_IMAGE from "../../../../assets/images/progress/cross.png";
import { createArtStore, useArt, type Art } from "./use-shared-art";

/** The ornate cross's art (`npm run build:cross`): loaded once, by the first planet that wants it. */
const CROSS_ART = createArtStore(
  () => loadData(CROSS_ART_IMAGE, (data) => Skia.Image.MakeImageFromEncoded(data)),
  (reason) => logger.warn("The planet's cross didn't load", { reason }),
);

/** The ornate cross's art for a planet that draws it (`wanted`): every planet's one copy. */
export function useCrossArt(wanted: boolean): Art {
  return useArt(CROSS_ART, wanted);
}
