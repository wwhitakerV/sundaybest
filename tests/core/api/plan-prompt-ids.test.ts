import { aPlan } from "@tests/factories/api-plans";
import { planPromptIds } from "@/core/api/plan-prompt-ids";

describe("planPromptIds", () => {
  it("lists every day's reflection questions, day by day, in order", () => {
    const plan = aPlan({ seed: 4, lengthDays: 3 });
    const expected = plan.days.flatMap((day) => day.reflectionPrompts.map(({ id }) => id));
    expect(planPromptIds(plan)).toEqual(expected);
    expect(expected.length).toBeGreaterThan(0);
  });
});
