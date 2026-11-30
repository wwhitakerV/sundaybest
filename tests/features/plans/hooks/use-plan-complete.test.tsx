import { act, renderHook, waitFor } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import * as haptics from "@/core/haptics/haptics";
import { countReflectionAnswers } from "@/core/storage/reflection-answers";
import { NEW_PLAN_HREF, planPageHref } from "@/entities/plan";
import { usePlanComplete } from "@/features/plans/hooks/use-plan-complete";

// The tab the reader is in, under the study they're finishing.

jest.mock("@/core/haptics/haptics", () => ({
  tapFeedback: jest.fn(),
  selectionFeedback: jest.fn(),
  successFeedback: jest.fn(),
  warningFeedback: jest.fn(),
  errorFeedback: jest.fn(),
}));

// Notes live on the device only; the count is all Plan Complete reads.
jest.mock("@/core/storage/reflection-answers", () => ({ countReflectionAnswers: jest.fn() }));

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn(),
  // Plan complete is shown: its plan's planet is read as it comes on screen.
  useIsFocused: () => true,
}));

const mockNavigate = jest.fn<void, [ExpoRouter.Href]>();
const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const mockExitSession = jest.fn<void, [unknown]>();

/** Seven days done; every Quick Check right but two answers on day 1. */
const FINISHED = (() => {
  const plan = aPlan({ seed: 4, title: "Break the Cycle", status: "completed", lengthDays: 7 });
  return {
    ...plan,
    days: plan.days.map((day) =>
      day.dayNumber === 1 && day.quickCheck
        ? { ...day, quickCheck: { ...day.quickCheck, correctCount: 1 } }
        : day,
    ),
  };
})();

async function renderPlanComplete(params: Record<string, string> = { planId: FINISHED.id }) {
  servePlans([FINISHED]);
  jest.mocked(useLocalSearchParams).mockReturnValue(params);
  const view = await renderHook(() => usePlanComplete());
  await waitFor(() => expect(view.result.current.loading).toBe(false), { timeout: 10000 });
  return view;
}

beforeEach(() => {
  jest.mocked(countReflectionAnswers).mockResolvedValue(5);
  jest.mocked(useNavigation).mockReturnValue({
    // The study, over the tab it was opened from.
    getParent: () => ({
      getState: () => ({ index: 1, routes: [{ name: "(tabs)" }, { name: "study" }] }),
      dispatch: mockExitSession,
    }),
  });
  jest
    .mocked(useRouter)
    .mockReturnValue({ navigate: mockNavigate, push: mockPush } as unknown as ReturnType<
      typeof useRouter
    >);
});

describe("usePlanComplete", () => {
  it("finds nothing for a plan the server doesn't have", async () => {
    const { result } = await renderPlanComplete({
      planId: "00000000-0000-4000-8000-00000000dead",
    });

    expect(result.current.found).toBe(false);
  });

  it("finds nothing when the params aren't a plan", async () => {
    servePlans([FINISHED]);
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    const { result } = await renderHook(() => usePlanComplete());

    expect(result.current.found).toBe(false);
    await waitFor(() => expect(result.current.loading).toBe(true));
  });

  it("says what the plan gathered, as Progress's rows do, for this plan only", async () => {
    const { result } = await renderPlanComplete();
    const passages = new Set(
      FINISHED.days.flatMap((day) => day.scriptureReferences.map(({ reference }) => reference)),
    ).size;

    expect(result.current).toMatchObject({
      found: true,
      rows: {
        word: expect.stringMatching(new RegExp(`^${passages} passages? across`)) as unknown,
        words: "5 reflections, kept on this phone",
        quickCheck: "19 correct · 2 to revisit",
      },
    });
  });

  it("names the plan and its church", async () => {
    const { result } = await renderPlanComplete();

    expect(result.current).toMatchObject({ title: "Break the Cycle", church: "VOUS CHURCH" });
  });

  it("opens the plan's own The Word over Plan complete", async () => {
    const { result } = await renderPlanComplete();

    await act(() => {
      if (result.current.found) result.current.rows.onOpenWord();
    });

    expect(mockPush).toHaveBeenCalledWith(planPageHref(FINISHED.id, "word"));
  });

  it("counts the notes to the plan's own questions", async () => {
    await renderPlanComplete();

    const asked = jest.mocked(countReflectionAnswers).mock.calls[0]?.[1];
    expect(asked).toEqual(
      FINISHED.days.flatMap((day) => day.reflectionPrompts.map(({ id }) => id)),
    );
  });

  it("slides the study down on close, back to where it was started", async () => {
    const { result } = await renderPlanComplete();

    await act(() => result.current.close());

    expect(mockExitSession).toHaveBeenCalledWith({ type: "POP", payload: { count: 1 } });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("opens New Plan over Plan complete on addSermon, in one movement", async () => {
    const { result } = await renderPlanComplete();

    await act(() => {
      if (result.current.found) result.current.addSermon();
    });

    expect(mockPush).toHaveBeenCalledWith(NEW_PLAN_HREF);
    expect(mockExitSession).not.toHaveBeenCalled();
  });
});

describe("usePlanComplete haptics", () => {
  it("taps as Add sermon is pressed", async () => {
    const { result } = await renderPlanComplete();

    await act(() => {
      if (result.current.found) result.current.addSermon();
    });

    expect(haptics.tapFeedback).toHaveBeenCalledTimes(1);
  });

  it("gives nothing as Close slides the study away", async () => {
    const { result } = await renderPlanComplete();

    await act(() => result.current.close());

    expect(haptics.tapFeedback).not.toHaveBeenCalled();
  });
});
