import { fireEvent, render, screen } from "@tests/helpers/render";

import type * as GestureHandler from "react-native-gesture-handler";

import { LearnedSheet } from "@/features/rise/components/LearnedSheet";
import type { LearnedRow } from "@/features/rise/logic/describe-rise";

jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual<object>("react-native-safe-area-context"),
  useSafeAreaInsets: () => ({ top: 47, right: 0, bottom: 34, left: 0 }),
}));

// The balloon's game steps on Reanimated's UI thread, which Jest's stand-in can't run: here it
// stands still, its touch a real gesture of Gesture Handler 3's, so the page is built as on a phone.
jest.mock("@/entities/rise", () => {
  const gestures = jest.requireActual<typeof GestureHandler>("react-native-gesture-handler");
  return {
    ...jest.requireActual<object>("@/entities/rise"),
    RiseDrifter: () => null,
    useRiseDrifter: () => ({ game: { get: () => null }, touch: gestures.usePanGesture({}) }),
  };
});

jest.mock("@/core/haptics/haptics", () => ({
  selectionFeedback: jest.fn(),
  tapFeedback: jest.fn(),
  paintFeedback: jest.fn(),
  burstFeedback: jest.fn(),
}));

const row = (number: number, verdict: LearnedRow["verdict"]): LearnedRow => ({
  id: `q-${number}`,
  number,
  category: "Geography",
  question: `Question ${number}?`,
  answer: `Answer ${number}`,
  verdict,
  time: verdict === "right" ? "+2.9s" : null,
  fact: `Fact ${number}.`,
});

describe("LearnedSheet", () => {
  it("opens on the first page, its balloon's page laid out to play on", async () => {
    await render(
      <LearnedSheet visible rows={[row(1, "right"), row(2, "wrong")]} onClose={jest.fn()} />,
    );
    await fireEvent(screen.getByTestId("rise-learned-pager"), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 500 } },
    });
    await fireEvent(screen.getByTestId("rise-learned-q-1"), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 390, height: 500 } },
    });

    expect(screen.getByTestId("rise-learned-page")).toHaveTextContent("01 / 02");
    expect(screen.getByTestId("rise-learned-fact")).toBeOnTheScreen();
    expect(screen.queryByTestId("rise-learned-q-2")).toBeNull();
  });
});
