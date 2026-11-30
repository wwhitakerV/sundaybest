import { useImage, type DataModule, type SkImage } from "@shopify/react-native-skia";
import { useMemo } from "react";

/** Bundled images drawn whole (the cross's art), by name: each loaded once, kept while the app runs. */
const kept = new Map<string, SkImage>();

/**
 * A bundled image a planet draws whole (`source`, known by `name`), loaded
 * only once it's wanted, then the one copy every planet shares for as long as
 * the app runs. Skia's own `useImage` never lets go of what it loads, and the
 * collector can't see an image's weight: loaded afresh on every page, each
 * visit would leave another behind until the app runs out of memory.
 */
export function useKeptImage(name: string, source: DataModule | null): SkImage | null {
  const loaded = useImage(source !== null && !kept.has(name) ? source : null);
  return useMemo(() => {
    if (source === null) return null;
    const held = kept.get(name);
    if (held) {
      // Another copy loaded at the same moment: let go of, the first being kept.
      if (loaded && loaded !== held) loaded.dispose();
      return held;
    }
    if (!loaded) return null;
    kept.set(name, loaded);
    return loaded;
  }, [name, source, loaded]);
}
