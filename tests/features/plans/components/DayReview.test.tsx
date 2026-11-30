import { fireEvent, render, screen } from "@tests/helpers/render";

import { DayReview } from "@/features/plans/components/DayReview";
import type { QuizReviewItem } from "@/entities/study";

const ANSWERED: QuizReviewItem = {
  id: "q1",
  number: "01",
  kicker: "From the sermon",
  prompt: "What comes before obedience?",
  verse: null,
  result: "correct",
  yours: "Grace",
  why: "The sermon puts grace first.",
  source: null,
  truth: "Grace",
  verseText: null,
};

const QUICK_CHECK = {
  head: "QUICK CHECK",
  score: "1 correct · 0 missed",
  dots: [{ id: "q1", correct: true, answered: true }],
  review: [ANSWERED],
};

const layoutAt = (y: number, height: number) => ({
  nativeEvent: { layout: { x: 0, y, width: 300, height } },
});

describe("DayReview", () => {
  it("tells where its Quick Check's section, heading, body, score and answers are laid out", async () => {
    const pin = {
      section: jest.fn(),
      head: jest.fn(),
      body: jest.fn(),
      joins: [jest.fn(), jest.fn()],
    };
    await render(
      <DayReview
        passage={{ reference: "Romans 8:18–25", translation: "ESV", verse: null }}
        wrote={null}
        quickCheck={QUICK_CHECK}
        upNext={null}
        onChangeTranslation={jest.fn()}
        sermon={{ title: "Still Praying", channel: "Grace Church", thumbnailUrl: null }}
        quickCheckPin={pin}
      />,
    );

    await fireEvent(screen.getByTestId("day-complete-quick-check"), "layout", layoutAt(800, 900));
    await fireEvent(
      screen.getByTestId("day-complete-quick-check-head"),
      "layout",
      layoutAt(13, 16),
    );
    await fireEvent(
      screen.getByTestId("day-complete-quick-check-body"),
      "layout",
      layoutAt(41, 850),
    );
    await fireEvent(screen.getByTestId("day-complete-quick-check-row"), "layout", layoutAt(0, 22));
    await fireEvent(
      screen.getByTestId("day-complete-results-answers-label"),
      "layout",
      layoutAt(38, 16),
    );

    expect(pin.section).toHaveBeenCalledWith(layoutAt(800, 900));
    expect(pin.head).toHaveBeenCalledWith(layoutAt(13, 16));
    expect(pin.body).toHaveBeenCalledWith(layoutAt(41, 850));
    expect(pin.joins[0]).toHaveBeenCalledWith(layoutAt(0, 22));
    expect(pin.joins[1]).toHaveBeenCalledWith(layoutAt(38, 16));
  });

  it("shows the Quick Check's score in words beside its capsule", async () => {
    await render(
      <DayReview
        passage={{ reference: "Romans 8:18–25", translation: "ESV", verse: null }}
        wrote={null}
        quickCheck={QUICK_CHECK}
        upNext={null}
        onChangeTranslation={jest.fn()}
        sermon={{ title: "Still Praying", channel: "Grace Church", thumbnailUrl: null }}
      />,
    );

    expect(await screen.findByTestId("day-complete-quick-check-score")).toHaveTextContent(
      "1 correct · 0 missed",
    );
    expect(
      screen.getByTestId("day-complete-quick-check-capsule-segment-q1", {
        includeHiddenElements: true,
      }),
    ).toBeOnTheScreen();
  });
});
