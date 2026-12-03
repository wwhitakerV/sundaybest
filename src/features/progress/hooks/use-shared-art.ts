import type { SkImage } from "@shopify/react-native-skia";
import { useEffect, useSyncExternalStore } from "react";

/** Art every planet draws whole: there once it's loaded, or `failed` if it couldn't be. */
export type Art = { image: SkImage | null; failed: boolean };

/** One piece of art, loaded once for every planet and kept while the app runs. */
export type ArtStore = {
  ask: () => void;
  subscribe: (listener: () => void) => () => void;
  get: () => Art;
};

/** How long art may take to load before it's said to have failed: a bundled image comes far sooner. */
export const ART_LOAD_LIMIT_MS = 5000;

/**
 * Art loaded the first time it's asked for (`load`), then the one copy every
 * planet shares; each is told when it arrives, so a planet made before then
 * draws it as soon as it's there. A load that fails, loads as nothing, or
 * hasn't come in `ART_LOAD_LIMIT_MS`, says why (`said`) and is marked failed,
 * once: it's bundled, so it's never tried again. Coming after all, late, it's
 * taken still.
 */
export function createArtStore(
  load: () => Promise<SkImage | null>,
  said: (reason: string) => void,
): ArtStore {
  let art: Art = { image: null, failed: false };
  let asked = false;
  const listeners = new Set<() => void>();
  const settle = (next: Art) => {
    art = next;
    listeners.forEach((listener) => listener());
  };
  const fail = (reason: string) => {
    if (art.failed || art.image) return;
    said(reason);
    settle({ image: null, failed: true });
  };
  return {
    ask: () => {
      if (asked) return;
      asked = true;
      const limit = setTimeout(
        () => fail(`It hadn't loaded in ${String(ART_LOAD_LIMIT_MS)}ms`),
        ART_LOAD_LIMIT_MS,
      );
      load()
        .then(
          (image) => (image ? settle({ image, failed: false }) : fail("It loaded as nothing")),
          (error: unknown) => fail(error instanceof Error ? error.message : String(error)),
        )
        .finally(() => clearTimeout(limit));
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: () => art,
  };
}

/** A planet's share of `store`'s art: asked for while it's `wanted`. */
export function useArt(store: ArtStore, wanted: boolean): Art {
  useEffect(() => {
    if (wanted) store.ask();
  }, [store, wanted]);
  return useSyncExternalStore(store.subscribe, store.get);
}
