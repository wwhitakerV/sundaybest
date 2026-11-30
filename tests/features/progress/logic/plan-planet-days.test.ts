import { planPlanetDays } from "@/features/progress/logic/plan-planet-days";
import { aPlan } from "@tests/factories/api-plans";

describe("planPlanetDays", () => {
  const plan = aPlan({ completedDays: 1, lengthDays: 2 });
  const first = plan.days[0];
  const written = (id: string) =>
    id === first?.reflectionPrompts[0]?.id ? "Waiting is the work." : "";

  it("grows a day by the steps finished on it, and its Quick Check once it's finished", () => {
    const [day] = planPlanetDays(plan, written);
    const quickCheck = first?.quickCheck?.status === "completed" ? ["quickCheck"] : [];
    expect(day?.done).toEqual([...(first?.progress.completedSteps ?? []), ...quickCheck]);
  });

  it("writes a day's title, references and what was written for it", () => {
    const [day] = planPlanetDays(plan, written);
    expect(day).toMatchObject({
      day: 1,
      title: first?.reading.title,
      references: first?.scriptureReferences.map(({ reference }) => reference),
      reflections: ["Waiting is the work."],
    });
  });

  it("leaves out answers never written", () => {
    expect(planPlanetDays(plan, written)[1]?.reflections).toEqual([]);
  });

  it("knows which days have a Quick Check", () => {
    expect(planPlanetDays(plan, written)[0]?.hasQuickCheck).toBe(first?.quickCheck !== null);
  });
});
