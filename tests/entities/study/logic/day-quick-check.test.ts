import { describeDayQuickCheck, describeQuickCheckScore } from "@/entities/study";
import { aPlan, aQuizSession } from "@tests/factories/api-plans";

describe("describeQuickCheckScore", () => {
  it("says a Quick Check's score in words: how many correct, how many missed", () => {
    expect(describeQuickCheckScore(8, 10)).toBe("8 correct · 2 missed");
  });
});

describe("describeDayQuickCheck", () => {
  const plan = aPlan({ seed: 4, lengthDays: 2 });
  const ROMANS = {
    book: "Romans",
    chapter: 5,
    verses: [{ number: 1, text: "We have peace with God through our Lord Jesus Christ." }],
  };

  /** Day 1's Quick Check, finished, its first reason resting on `reference`. */
  function finished(reference: string) {
    const quiz = aQuizSession(plan, 1, { status: "completed", answered: 3 });
    const [first, ...rest] = quiz.answers;
    if (!first) throw new Error("the Quick Check should have an answer");
    return { ...quiz, answers: [{ ...first, scriptureReference: reference }, ...rest] };
  }

  it("quotes the verse a reason rests on, when the day's Scripture holds it", () => {
    const quickCheck = describeDayQuickCheck(finished("Romans 5:1"), { correct: 3, total: 3 }, [
      ROMANS,
    ]);
    expect(quickCheck.review[0]?.verseText).toBe(
      "We have peace with God through our Lord Jesus Christ.",
    );
  });

  it("quotes nothing for a verse the day's Scripture doesn't hold", () => {
    const quickCheck = describeDayQuickCheck(finished("Romans 8:1"), { correct: 3, total: 3 }, [
      ROMANS,
    ]);
    expect(quickCheck.review[0]?.verseText).toBeNull();
  });
});
