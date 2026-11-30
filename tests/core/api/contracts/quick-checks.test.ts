import { recalledQuestionSchema } from "@/core/api/contracts";

const QUESTION = {
  id: "00000000-0000-4000-8000-000000009301",
  prompt: "Through whom do we have peace with God?",
  answer: "Jesus",
  chosen: "Law",
  correct: false,
  scripture: false,
  reference: "Romans 5:1",
};

describe("recalledQuestionSchema", () => {
  it("carries why the right answer is right", () => {
    const parsed = recalledQuestionSchema.parse({ ...QUESTION, explanation: "Peace comes by faith." });
    expect(parsed.explanation).toBe("Peace comes by faith.");
  });

  it("takes a question with no reason given", () => {
    expect(recalledQuestionSchema.parse({ ...QUESTION, explanation: null }).explanation).toBeNull();
  });

  it("reads a question from a server that doesn't send a reason as having none", () => {
    expect(recalledQuestionSchema.parse(QUESTION).explanation).toBeNull();
  });

  it("rejects a reason that isn't words", () => {
    expect(recalledQuestionSchema.safeParse({ ...QUESTION, explanation: 42 }).success).toBe(false);
  });
});
