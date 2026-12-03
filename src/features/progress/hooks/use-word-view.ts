import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";

import { useWordQuery } from "@/core/api/reader-queries";
import { parsePlanParams, wordBookHref } from "@/entities/plan";
import { onlyPlan } from "../logic/only-plan";
import { buildTestamentSections, describeWordCaption } from "../logic/word-book";
import { WORD_EMPTY, describeMapLines, getStudiedBooks } from "../logic/word-map";

/**
 * The Word: the Bible as lines, dark where the reader has been — pinched,
 * dragged, and a book tapped to open it — then the books read under their
 * Testament, each opening its passages. Opened over a finished plan's Plan
 * complete, only that plan's, its books opening there.
 */
export function useWordView() {
  const router = useRouter();
  const navigation = useNavigation();
  const query = useWordQuery();
  const planId = parsePlanParams(useLocalSearchParams())?.planId ?? null;
  const passages = onlyPlan(query.data?.passages ?? [], planId);
  const books = getStudiedBooks(passages);

  return {
    loading: query.isPending,
    error: query.data === undefined ? query.error : null,
    retry: () => void query.refetch(),
    lines: describeMapLines(new Set(books.map(({ book }) => book))),
    /** "23 books · 61 passages" — none before the first. */
    caption: describeWordCaption(passages),
    sections: buildTestamentSections(passages),
    empty: query.isSuccess && passages.length === 0 ? WORD_EMPTY : null,
    /** A book's passages, opened where The Word is — from its row, or tapped on the map. */
    open: (book: string) => router.push(wordBookHref(book, planId)),
    back: () => router.back(),
    /** A finger on the map holds the page's back swipe, so sliding the map never leaves the page. */
    holdBackSwipe: (holding: boolean) => navigation.setOptions({ gestureEnabled: !holding }),
  } as const;
}
