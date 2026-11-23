import type { ReadingPaper } from "@/types/domain";

import { READING_PAPERS } from "./reading-papers";
import { lightTheme, type Theme } from "./tokens";

/** The theme a page reads with on `paper`: the same object from render to render. */
export function getReadingTheme(paper: ReadingPaper): Theme {
  return READING_PAPERS.find(({ id }) => id === paper)?.theme ?? lightTheme;
}
