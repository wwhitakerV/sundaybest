import { render, screen } from "@tests/helpers/render";
import { studyDayContent } from "@tests/factories/study";

import { StudyEnterProvider } from "@/features/plans/components/StudyEnter";
import { StudyStepBody } from "@/features/plans/components/StudyStepBody";
import type { StudyStepKey } from "@/features/plans/logic/study-steps";
import { motion } from "@/theme";

async function renderStep(stepKey: StudyStepKey, withProvider = true) {
  const body = (
    <StudyStepBody
      stepKey={stepKey}
      page={0}
      content={studyDayContent()}
      answerFor={() => ""}
      onAnswerChange={jest.fn()}
      onChangeTranslation={jest.fn()}
    />
  );
  return render(
    withProvider ? <StudyEnterProvider still={false}>{body}</StudyEnterProvider> : body,
  );
}

describe("StudyStepBody", () => {
  // A step's kicker comes first only when it counts something the tracker doesn't (Reflect's question).
  it.each([
    ["read", [1, 2]],
    ["scripture", [1, 2]],
    ["reflect", [0, 1, 2]],
    ["pray", [1, 2]],
  ] as const)("brings every part of the %s step in, one after another", async (step, orders) => {
    await renderStep(step);

    for (const order of orders) {
      expect(screen.getByTestId(`study-enter-${order}`)).toHaveStyle({
        animationDuration: motion.pageEnter.durationMs,
        animationDelay: order * motion.pageEnter.staggerMs,
      });
    }
  });

  it.each(["read", "scripture", "pray"] as const)(
    "brings in no kicker on the %s step: there's nothing the tracker doesn't count",
    async (step) => {
      await renderStep(step);

      expect(screen.queryByTestId("study-enter-0")).toBeNull();
    },
  );

  it("shows a step as it is outside the Daily Study", async () => {
    await renderStep("read", false);

    expect(screen.getByText("Grace is received")).toBeVisible();
    expect(screen.queryByTestId("study-enter-0")).toBeNull();
  });
});
