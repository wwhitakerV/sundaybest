import { space } from "@/theme";

/**
 * The one set of gaps Progress's pages share, so an entry reads the same on
 * every one of them: a label over its content, a main line over what it
 * shows, what it shows over its last line, the room round an entry, and the
 * room between the parts of a page.
 */
export const progressSpacing = {
  label: space[8],
  body: space[10],
  meta: space[8],
  entry: space[20],
  part: space[24],
} as const;
