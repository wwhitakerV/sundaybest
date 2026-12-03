/** What the Quick Check list says before any plan is begun. */
export const QUICK_CHECKS_EMPTY = {
  title: "No Quick Checks yet",
  message: "What you remember from each study shows here.",
} as const;

/** From this many, the Quick Check list offers search: fewer are found by scrolling. */
export const QUICK_CHECKS_SEARCH_AT = 10;

/** A day's Quick Check as the dot blocks show it (`QuickCheckBlock`, kept to bring back). */
export type DayBlock = {
  quizId: string;
  /** "Oct 4", on this phone's calendar. */
  date: string;
  /** Each question: correct, missed, or never answered. */
  dots: { id: string; correct: boolean; answered: boolean }[];
};

/** What the Quick Check list is, for the page, in plain words: one line, short enough for the narrowest iPhone. */
export const QUICK_CHECKS_DESCRIPTION = "How you did on each day's questions.";
