import { render, screen } from "@tests/helpers/render";

import { QuickCheckResults, type QuizReviewItem } from "@/entities/study";

/** Got right, from the sermon: no Scripture behind its reason. */
const RIGHT: QuizReviewItem = {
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

/** Missed: a choice, its reason resting on a verse the page holds. */
const MISSED: QuizReviewItem = {
  id: "q2",
  number: "02",
  kicker: "From Scripture",
  prompt: "How have you been saved?",
  verse: null,
  result: "incorrect",
  yours: "By works",
  why: "Salvation is a gift, never earned.",
  source: "Ephesians 2:8",
  truth: "By grace, through faith",
  verseText: "For by grace you have been saved through faith.",
};

/** Missed: a verse to finish. */
const VERSE: QuizReviewItem = {
  id: "q3",
  number: "03",
  kicker: "Finish the verse",
  prompt: "For by ___ you have been saved.",
  verse: { before: "For by ", answer: "grace", after: " you have been saved." },
  result: "incorrect",
  yours: "works",
  why: null,
  source: null,
  truth: "grace",
  verseText: null,
};

/** Left unanswered. */
const SKIPPED: QuizReviewItem = {
  ...RIGHT,
  id: "q4",
  number: "04",
  result: "unanswered",
  yours: null,
};

async function renderResults() {
  return render(<QuickCheckResults testID="results" items={[RIGHT, MISSED, VERSE, SKIPPED]} />);
}

describe("QuickCheckResults", () => {
  it("leaves the score to its heading: no tally of its own", async () => {
    await renderResults();

    await screen.findByTestId("results-question-q1");
    expect(screen.queryByTestId("results-right-count")).toBeNull();
  });

  it("reviews every question as an entry of its own, in order", async () => {
    await renderResults();

    const entries = await screen.findAllByTestId(/^results-question-q\d$/);
    expect(entries.map((entry) => entry.props.testID as string)).toEqual([
      "results-question-q1",
      "results-question-q2",
      "results-question-q3",
      "results-question-q4",
    ]);
  });

  it("marks each answer correct, missed, or not answered, in its label line", async () => {
    await renderResults();

    expect(await screen.findByTestId("results-question-q1-verdict")).toHaveTextContent("Correct");
    expect(screen.getByTestId("results-question-q2-verdict")).toHaveTextContent("Missed");
    expect(screen.getByTestId("results-question-q4-verdict")).toHaveTextContent("Not answered");
  });

  it("asks the question, then shows the answers as the quiz drew them", async () => {
    await renderResults();

    expect(await screen.findByTestId("results-question-q2-question")).toHaveTextContent(
      "How have you been saved?",
    );
    expect(screen.getByTestId("results-question-q2-yours")).toHaveTextContent("By works");
    expect(screen.getByTestId("results-question-q2-correct-answer")).toHaveTextContent(
      "By grace, through faith",
    );
  });

  it("sets a verse to finish whole, its word in place", async () => {
    await renderResults();

    expect(await screen.findByTestId("results-question-q3-question")).toHaveTextContent(
      "For by grace you have been saved.",
    );
  });

  it("quotes the verse the reason rests on, with its reference", async () => {
    await renderResults();

    expect(await screen.findByTestId("results-question-q2-verse")).toHaveTextContent(
      "For by grace you have been saved through faith.",
      { exact: false },
    );
    expect(screen.getByTestId("results-question-q2-source")).toHaveTextContent("Ephesians 2:8");
  });

  it("says why for an answer got right too, without a tap", async () => {
    await renderResults();

    expect(await screen.findByTestId("results-question-q1-why")).toHaveTextContent(
      "The sermon puts grace first.",
      { exact: false },
    );
    expect(screen.queryByTestId("results-question-q1-more")).toBeNull();
  });
});
