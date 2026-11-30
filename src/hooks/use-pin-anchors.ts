import { useState } from "react";
import type { LayoutChangeEvent, LayoutRectangle } from "react-native";

import type { PinAnchors } from "@/utils/layout/getPinRange";

type Part = "container" | "section" | "head" | "body";

/** Where a held section's own parts report their layout — all but its container, which its page measures. */
export type PinHandlers = Omit<ReturnType<typeof usePinAnchors>["on"], "container">;

/**
 * Where a section held at the top as it scrolls (`PinnedHead`) sits down its
 * page, from where each of its parts is laid out in the part holding it: the
 * section in its `container` (laid out in the scroll's content), its `head`
 * and `body` in the section, and each of its `lines` that join the heading
 * in its body — every one a direct child of the body, so each is measured
 * from the same place. Null until every part's laid out.
 */
export function usePinAnchors(lines: number) {
  const [parts, setParts] = useState<Partial<Record<Part, LayoutRectangle>>>({});
  const [joins, setJoins] = useState<readonly (LayoutRectangle | undefined)[]>([]);
  const handler = (part: Part) => (event: LayoutChangeEvent) => {
    const { layout } = event.nativeEvent;
    setParts((now) => ({ ...now, [part]: layout }));
  };
  const joinHandler = (index: number) => (event: LayoutChangeEvent) => {
    const { layout } = event.nativeEvent;
    setJoins((now) => {
      const next = [...now];
      next[index] = layout;
      return next;
    });
  };
  const { container, section, head, body } = parts;
  const laid = Array.from({ length: lines }, (_, index) => joins[index]);
  const anchors: PinAnchors | null =
    container && section && head && body && laid.every((line) => line !== undefined)
      ? {
          headY: container.y + section.y + head.y,
          headHeight: head.height,
          joins: laid.map((line) => ({
            y: container.y + section.y + body.y + (line?.y ?? 0),
            height: line?.height ?? 0,
          })),
          endY: container.y + section.y + section.height,
        }
      : null;
  return {
    anchors,
    on: {
      container: handler("container"),
      section: handler("section"),
      head: handler("head"),
      body: handler("body"),
      joins: Array.from({ length: lines }, (_, index) => joinHandler(index)),
    },
  };
}
