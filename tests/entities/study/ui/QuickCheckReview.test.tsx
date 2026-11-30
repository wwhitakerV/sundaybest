import { render, screen } from "@tests/helpers/render";

import { QuickCheckReview, type QuickCheckReviewProps } from "@/entities/study";

/** Missed: its reason resting on a verse the page holds. */
const MISSED: QuickCheckReviewProps = {
  prompt: "How have you been saved?",
  verse: null,
  answer: "By grace, through faith",
  yours: "By works",
  correct: false,
  why: "Salvation is a gift, never earned.",
  source: "Ephesians 2:8",
  verseText: "For by grace you have been saved through faith.",
  testID: "review",
};

const RIGHT: QuickCheckReviewProps = {
  ...MISSED,
  yours: "By grace, through faith",
  correct: true,
};

describe("QuickCheckReview", () => {
  it("asks the question first", async () => {
    await render(<QuickCheckReview {...MISSED} />);

    expect(await screen.findByTestId("review-question")).toHaveTextContent(
      "How have you been saved?",
    );
  });

  it("sets a verse to finish whole, its word in place", async () => {
    await render(
      <QuickCheckReview
        {...MISSED}
        prompt="For by ___ you have been saved."
        verse={{ before: "For by ", answer: "grace", after: " you have been saved." }}
        answer="grace"
        yours="works"
      />,
    );

    expect(await screen.findByTestId("review-question")).toHaveTextContent(
      "For by grace you have been saved.",
    );
  });

  it("shows a missed answer's choice, then the correct one, as answer rows", async () => {
    await render(<QuickCheckReview {...MISSED} />);

    const rows = await screen.findAllByTestId(/^review-(yours|correct-answer)$/);
    expect(rows.map((row) => row.props.testID as string)).toEqual([
      "review-yours",
      "review-correct-answer",
    ]);
    expect(rows[0]).toHaveTextContent("By works");
    expect(rows[1]).toHaveTextContent("By grace, through faith");
  });

  it("names each row for a screen reader", async () => {
    await render(<QuickCheckReview {...MISSED} />);

    expect(await screen.findByLabelText("Your answer: By works")).toBeOnTheScreen();
    expect(screen.getByLabelText("Correct answer: By grace, through faith")).toBeOnTheScreen();
  });

  it("shows one correct row when it was got right", async () => {
    await render(<QuickCheckReview {...RIGHT} />);

    await screen.findByTestId("review-correct-answer");
    expect(screen.queryByTestId("review-yours")).toBeNull();
  });

  it("shows only the correct row when it went unanswered", async () => {
    await render(<QuickCheckReview {...MISSED} yours={null} />);

    await screen.findByTestId("review-correct-answer");
    expect(screen.queryByTestId("review-yours")).toBeNull();
  });

  it("says why for an answer got right too, nothing folded away", async () => {
    await render(<QuickCheckReview {...RIGHT} />);

    expect(await screen.findByTestId("review-why")).toHaveTextContent(
      "Salvation is a gift, never earned.",
      { exact: false },
    );
  });

  it("quotes the verse the reason rests on, with its reference", async () => {
    await render(<QuickCheckReview {...MISSED} />);

    expect(await screen.findByTestId("review-verse")).toHaveTextContent(
      "For by grace you have been saved through faith.",
      { exact: false },
    );
    expect(screen.getByTestId("review-source")).toHaveTextContent("Ephesians 2:8");
  });

  it("cites the reference under the reason when the verse isn't held", async () => {
    await render(<QuickCheckReview {...MISSED} verseText={null} />);

    await screen.findByTestId("review-why");
    expect(screen.queryByTestId("review-verse")).toBeNull();
    expect(screen.getByTestId("review-source")).toHaveTextContent("Ephesians 2:8");
  });

  it("teaches nothing when the Quick Check gave no reason", async () => {
    await render(<QuickCheckReview {...MISSED} why={null} source={null} verseText={null} />);

    await screen.findByTestId("review-question");
    expect(screen.queryByTestId("review-why")).toBeNull();
  });
});
