import { describeQuizReview, getQuestionKicker, toQuestionViews } from "@/entities/study";

/** The shapes it reviews, as its own signature names them. */
type QuickCheckQuestionView = Parameters<typeof describeQuizReview>[0][number];
type QuickCheckAnswerView = Parameters<typeof describeQuizReview>[1][number];

const CHOICES = [
  { id: "a", label: "A", text: "Grace" },
  { id: "b", label: "B", text: "Law" },
];

function question(overrides: Partial<QuickCheckQuestionView> = {}): QuickCheckQuestionView {
  return {
    id: "q1",
    kind: "multipleChoice",
    source: "sermon",
    prompt: "What comes before obedience?",
    choices: CHOICES,
    scriptureReference: null,
    correctChoiceId: "a",
    explanation: "The sermon puts grace first.",
    ...overrides,
  };
}

function answer(overrides: Partial<QuickCheckAnswerView> = {}): QuickCheckAnswerView {
  return {
    questionId: "q1",
    choiceId: "a",
    correct: true,
    correctChoiceId: "a",
    explanation: "The sermon puts grace first.",
    scriptureReference: null,
    ...overrides,
  };
}

describe("describeQuizReview", () => {
  it("numbers each question and says where it's from", () => {
    const [item] = describeQuizReview([question()], [answer()]);

    expect(item).toMatchObject({ number: "01", kicker: "From the sermon" });
  });

  it("shows a right answer as yours, with no correction", () => {
    const [item] = describeQuizReview([question()], [answer()]);

    expect(item).toMatchObject({ result: "correct", yours: "Grace" });
  });

  it("shows a missed answer beside the right one", () => {
    const [item] = describeQuizReview([question()], [answer({ choiceId: "b", correct: false })]);

    expect(item).toMatchObject({ result: "incorrect", yours: "Law", truth: "Grace" });
  });

  it("gives the reason on its own", () => {
    const [item] = describeQuizReview(
      [question()],
      [answer({ scriptureReference: "Ephesians 2:8" })],
    );

    expect(item?.why).toBe("The sermon puts grace first.");
  });

  it("cites the reason's Scripture apart from it", () => {
    const [item] = describeQuizReview(
      [question()],
      [answer({ scriptureReference: "Ephesians 2:8" })],
    );

    expect(item?.source).toBe("Ephesians 2:8");
  });

  it("holds up the correct answer as what's true, when it was missed", () => {
    const [item] = describeQuizReview([question()], [answer({ choiceId: "b", correct: false })]);

    expect(item?.truth).toBe("Grace");
  });

  it("holds up the correct answer as what's true, when it was got right too", () => {
    const [item] = describeQuizReview([question()], [answer()]);

    expect(item?.truth).toBe("Grace");
  });

  it("quotes no verse of its own: the page it's on adds that", () => {
    const [item] = describeQuizReview([question()], [answer()]);

    expect(item?.verseText).toBeNull();
  });

  it("sets a verse to finish with its right word in the blank", () => {
    const [item] = describeQuizReview(
      [question({ kind: "finishTheVerse", prompt: "For by ___ you have been saved." })],
      [answer({ choiceId: "b", correct: false })],
    );

    expect(item?.verse).toEqual({
      before: "For by ",
      answer: "Grace",
      after: " you have been saved.",
    });
  });

  it("marks a question never answered as such", () => {
    const [item] = describeQuizReview([question()], []);

    expect(item).toMatchObject({
      result: "unanswered",
      yours: null,
      why: null,
      source: null,
      truth: "Grace",
    });
  });
});

describe("getQuestionKicker", () => {
  it("says where a question comes from, or that it's a verse to finish", () => {
    expect(getQuestionKicker({ kind: "multipleChoice", source: "sermon" })).toBe("From the sermon");
    expect(getQuestionKicker({ kind: "multipleChoice", source: "scripture" })).toBe(
      "From Scripture",
    );
    expect(getQuestionKicker({ kind: "finishTheVerse", source: "scripture" })).toBe(
      "Finish the verse",
    );
  });
});

describe("toQuestionViews", () => {
  it("has nothing to show without a session", () => {
    expect(toQuestionViews(null)).toEqual([]);
  });

  it("gives an answered question its correct choice and why; an unanswered one neither", () => {
    const views = toQuestionViews({
      quiz: { questions: [question({ id: "q1" }), question({ id: "q2" })] },
      answers: [answer({ questionId: "q1", correctChoiceId: "a", explanation: "Grace first." })],
    });
    expect(
      views.map(({ correctChoiceId, explanation }) => ({ correctChoiceId, explanation })),
    ).toEqual([
      { correctChoiceId: "a", explanation: "Grace first." },
      { correctChoiceId: null, explanation: null },
    ]);
  });
});

describe("describeQuizReview's sources", () => {
  it("cites nothing when there's no reason, even with a verse", () => {
    const [item] = describeQuizReview(
      [question({ explanation: null })],
      [answer({ explanation: null, scriptureReference: "Romans 5:1" })],
    );
    expect(item?.source).toBeNull();
  });

  it("falls back to the question's own verse when the answer names none", () => {
    const [item] = describeQuizReview(
      [question({ scriptureReference: "Romans 5:1" })],
      [answer({ scriptureReference: null })],
    );
    expect(item?.source).toBe("Romans 5:1");
  });
});
