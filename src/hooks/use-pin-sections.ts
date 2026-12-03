import { useState } from "react";
import type { LayoutChangeEvent, LayoutRectangle } from "react-native";

import type { PinAnchors } from "@/utils/layout/getPinRange";

/**
 * Where each of a page's sections sits down it, for their headings to be held
 * at the top in turn as the page scrolls (one `PinnedHead` each): the
 * sections laid out in a `container` (itself laid out in the scroll's
 * content), each section's heading laid out in its section. A section's
 * anchors are null until it and its heading are laid out. Each heading is
 * pushed off by the next one's as they meet — the next held the moment the
 * last is out of view, so something's always held — and the last by its
 * section's end.
 */
export function usePinSections() {
  const [container, setContainer] = useState<LayoutRectangle | null>(null);
  const [sections, setSections] = useState<Readonly<Record<string, LayoutRectangle>>>({});
  const [heads, setHeads] = useState<Readonly<Record<string, LayoutRectangle>>>({});
  const keep = (set: typeof setSections) => (id: string) => (event: LayoutChangeEvent) => {
    const { layout } = event.nativeEvent;
    set((now) => ({ ...now, [id]: layout }));
  };

  return {
    anchorsFor: (id: string): PinAnchors | null => {
      const section = sections[id];
      const head = heads[id];
      if (!container || !section || !head) return null;
      // The heading after it, by where it sits: it pushes this one off as it meets it.
      const next = Object.entries(sections)
        .filter(([other, laid]) => other !== id && laid.y > section.y)
        .sort(([, a], [, b]) => a.y - b.y)[0];
      const nextHead = next && heads[next[0]];
      return {
        headY: container.y + section.y + head.y,
        headHeight: head.height,
        joins: [],
        endY:
          container.y + (next && nextHead ? next[1].y + nextHead.y : section.y + section.height),
      };
    },
    on: {
      container: (event: LayoutChangeEvent) => setContainer(event.nativeEvent.layout),
      section: keep(setSections),
      head: keep(setHeads),
    },
  };
}
