import { useMemo, useState } from "react";
import type { TextLayoutEvent } from "react-native";

import type { FacultyBlock } from "../logic/board-stations";
import { paginate } from "../logic/faculty-pages";

/** A line of the page's size, until one's been measured (points), and the line kept spare: writing wraps a little differently. */
const LINE = { assumed: 30, spare: 1 };

/**
 * A faculty's blocks as pages that fit `roomHeight` at its one size, measured
 * on this phone, in its font, width and text size: `needed` is what to lay out,
 * out of sight, with `onMeasured`; `pages` is null until it's all known.
 */
export function useFacultyPages(blocks: readonly FacultyBlock[], roomHeight: number) {
  const [measured, setMeasured] = useState<Readonly<Record<string, number>>>({});
  const [lineHeight, setLineHeight] = useState(LINE.assumed);
  const { pages, needed } = useMemo(() => {
    if (roomHeight <= 0) return { pages: null, needed: [] };
    const room = Math.max(1, Math.floor(roomHeight / lineHeight) - LINE.spare);
    return paginate(blocks, room, (text) => measured[text]);
  }, [blocks, lineHeight, measured, roomHeight]);

  const onMeasured = (text: string, event: TextLayoutEvent) => {
    const { lines } = event.nativeEvent;
    if (lines[0]) setLineHeight(lines[0].height);
    setMeasured((current) => ({ ...current, [text]: lines.length }));
  };
  return { pages, needed, onMeasured };
}
