/** Anything holding memory outside JavaScript until it's let go of: a Skia image or shader. */
type Disposable = { dispose: () => void };

/**
 * A few made images, kept by key so one made already is never made again,
 * and the least lately used let go of (`dispose`) once more than `limit`
 * are held. Skia's images hold their pixels outside JavaScript, where its
 * collector can't see how much they weigh — left to it, a sculpture's
 * full-size reliefs pile up stage by stage until the app runs out of
 * memory. Keeping a few means the one on screen, and the one it's growing
 * from, are never let go of while they're drawn. What's let go of is handed
 * to `retire` to free (at once, unless it's given): the screen draws on its
 * own thread, a frame or two behind, and may still be drawing it.
 */
export function keptImages<Item extends Disposable>(
  limit: number,
  retire: (dispose: () => void) => void = (dispose) => dispose(),
) {
  const held = new Map<string, Item>();
  return {
    get(key: string, make: () => Item | null): Item | null {
      const found = held.get(key);
      if (found) {
        // Asked for again: now the most lately used.
        held.delete(key);
        held.set(key, found);
        return found;
      }
      const item = make();
      if (!item) return null;
      held.set(key, item);
      while (held.size > limit) {
        const [oldest] = held.keys();
        if (oldest === undefined) break;
        const item = held.get(oldest);
        if (item) retire(() => item.dispose());
        held.delete(oldest);
      }
      return item;
    },
    /** Lets go of everything held. */
    clear() {
      for (const item of held.values()) retire(() => item.dispose());
      held.clear();
    },
  };
}
