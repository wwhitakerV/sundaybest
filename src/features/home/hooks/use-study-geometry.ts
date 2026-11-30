import { useRef, useState, type RefObject } from "react";
import type { View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { getArtworkLift, type StudyScrollGeometry } from "../logic/study-scroll";

const UNMEASURED: StudyScrollGeometry = {
  artworkLeft: 0,
  artworkTop: 0,
  artworkWidth: 0,
  artworkHeight: 0,
  headTop: 0,
  wordsTop: 0,
  continueTop: 0,
  mastheadBottom: 0,
  barBottom: 0,
};

type Measured = (
  x: number,
  y: number,
  width: number,
  height: number,
) => Partial<StudyScrollGeometry>;

/**
 * Where Home's study's parts sit with the page at rest, in window points:
 * each measured where it's laid out, less however far the page has scrolled
 * (and, for the artwork, its parallax lift). The masthead doesn't scroll:
 * where it is is where it always is — measured by its wordmark, whose box is
 * its paint.
 */
export function useStudyGeometry({
  scrolled,
  parallax,
  barBottom,
}: {
  scrolled: SharedValue<number>;
  parallax: number;
  barBottom: number;
}) {
  const [geometry, setGeometry] = useState(UNMEASURED);
  const artworkRef = useRef<View>(null);
  const headRef = useRef<View>(null);
  const wordsRef = useRef<View>(null);
  const continueRef = useRef<View>(null);
  const mastheadRef = useRef<View>(null);

  /** Where a part sits, from its measure: nothing when it isn't laid out. */
  function measured(ref: RefObject<View | null>, place: Measured) {
    return new Promise<Partial<StudyScrollGeometry>>((resolve) => {
      const view = ref.current;
      if (!view) return resolve({});
      view.measureInWindow((x, y, width, height) => resolve(place(x, y, width, height)));
    });
  }
  function take(parts: Promise<Partial<StudyScrollGeometry>>[]) {
    void Promise.all(parts).then((found) =>
      setGeometry((current) =>
        found.reduce<StudyScrollGeometry>((all, part) => ({ ...all, ...part }), {
          ...current,
          barBottom,
        }),
      ),
    );
  }

  const artwork = () =>
    measured(artworkRef, (x, y, width, height) => ({
      artworkLeft: x,
      artworkTop: y + scrolled.value - getArtworkLift(scrolled.value, parallax),
      artworkWidth: width,
      artworkHeight: height,
    }));
  const head = () => measured(headRef, (_x, y) => ({ headTop: y + scrolled.value }));
  const words = () => measured(wordsRef, (_x, y) => ({ wordsTop: y + scrolled.value }));
  const action = () => measured(continueRef, (_x, y) => ({ continueTop: y + scrolled.value }));
  const masthead = () =>
    measured(mastheadRef, (_x, y, _width, height) => ({ mastheadBottom: y + height }));

  return {
    geometry,
    refs: { artworkRef, headRef, wordsRef, continueRef, mastheadRef },
    measureArtwork: () => take([artwork()]),
    measureHead: () => take([head()]),
    measureWords: () => take([words()]),
    measureContinue: () => take([action()]),
    measureMasthead: () => take([masthead()]),
    /** Every part at once, taken together when the last has answered: one change, never five. */
    measureAll: () => take([artwork(), head(), words(), action(), masthead()]),
  };
}
