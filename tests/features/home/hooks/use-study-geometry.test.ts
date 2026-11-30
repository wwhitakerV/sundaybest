// RNTL's own renderHook: this hook needs no providers.
import { act, renderHook } from "@testing-library/react-native";
import type { View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { useStudyGeometry } from "@/features/home/hooks/use-study-geometry";

type Box = [number, number, number, number];

/** A laid-out view that answers a measure `after` ms later, as the native side does — each in its own time. */
function laidOut(box: Box, after: number): View {
  return {
    measureInWindow: (answer: (...values: Box) => void) => {
      setTimeout(() => answer(...box), after);
    },
  } as unknown as View;
}

const scrolled = { value: 0, get: () => 0 } as unknown as SharedValue<number>;

describe("useStudyGeometry", () => {
  it("waits for every part's measure before taking any, so nothing that follows them moves twice", async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() =>
      useStudyGeometry({ scrolled, parallax: 0.2, barBottom: 100 }),
    );
    const { refs } = result.current;
    refs.artworkRef.current = laidOut([16, 200, 360, 202], 10);
    refs.headRef.current = laidOut([16, 180, 360, 20], 20);
    refs.wordsRef.current = laidOut([16, 420, 360, 80], 30);
    refs.continueRef.current = laidOut([16, 520, 360, 44], 40);
    refs.mastheadRef.current = laidOut([16, 60, 120, 30], 50);

    await act(() => {
      result.current.measureAll();
    });
    await act(() => {
      jest.advanceTimersByTime(15);
    });
    expect(result.current.geometry.artworkTop).toBe(0);

    await act(() => {
      jest.advanceTimersByTime(50);
    });
    expect(result.current.geometry).toMatchObject({
      artworkTop: 200,
      headTop: 180,
      wordsTop: 420,
      continueTop: 520,
      mastheadBottom: 90,
    });
    jest.useRealTimers();
  });
});
