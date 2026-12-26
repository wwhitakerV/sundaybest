import { Alert } from "react-native";
import { act, renderHook, waitFor } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { http, HttpResponse } from "msw";

import { API_URL } from "@tests/factories/api";
import { aPlan } from "@tests/factories/api-plans";
import { server } from "@tests/mocks/server";
import { servePlans } from "@tests/mocks/plans-api";
import * as haptics from "@/core/haptics/haptics";
import { countReflectionAnswers } from "@/core/storage/reflection-answers";
import { planPageHref } from "@/entities/plan";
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
// A reset clears this plan's answers on the phone too.
jest.mock("@/core/storage/reflection-answers", () => ({
  countReflectionAnswers: jest.fn(),
  deleteReflectionAnswers: jest.fn(() => Promise.resolve()),
}));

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
  const seen = servePlans([FINISHED]);
  jest.mocked(useLocalSearchParams).mockReturnValue(params);
  const view = await renderHook(() => usePlanComplete());
  await waitFor(() => expect(view.result.current.loading).toBe(false), { timeout: 10000 });
  return Object.assign(view, { seen });
}

/** Asks for the reset and answers the question with `answer`. */
async function resetAnswering(
  result: Awaited<ReturnType<typeof renderPlanComplete>>["result"],
  answer: "Reset" | "Cancel",
) {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
  await act(() => {
    if (result.current.found) result.current.reset();
  });
  const buttons = alert.mock.calls[0]?.[2] ?? [];
  await act(() => buttons.find((button) => button.text === answer)?.onPress?.());
  return alert;
}

beforeEach(() => {
  jest.mocked(countReflectionAnswers).mockResolvedValue(5);
  jest.mocked(useNavigation).mockReturnValue({
    addListener: () => () => undefined,
    // The study, over the tab it was opened from.
    getParent: () => ({
      getState: () => ({ index: 1, routes: [{ name: "(tabs)" }, { name: "study" }] }),
      dispatch: mockExitSession,
      addListener: () => () => undefined,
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

    const taken = FINISHED.days.filter((day) => (day.quickCheck?.correctCount ?? null) !== null);

    expect(result.current).toMatchObject({
      found: true,
      rows: {
        word: { title: `${passages} passages` },
        words: { title: "5 reflections", line: "Your words · on this phone" },
        quickCheck: {
          title: `${taken.length} Quick Check${taken.length === 1 ? "" : "s"}`,
          line: "19 of 21 remembered",
        },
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

  it("asks before resetting the plan, as resetting it can't be undone", async () => {
    const { result, seen } = await renderPlanComplete();

    const alert = await resetAnswering(result, "Cancel");

    expect(alert).toHaveBeenCalledWith(
      "Reset this plan?",
      "Your progress, answers, and quiz scores will be cleared. The plan itself stays.",
      expect.any(Array),
    );
    expect(seen.some(({ path }) => path.endsWith("/reset"))).toBe(false);
    expect(mockExitSession).not.toHaveBeenCalled();
  });

  it("resets the plan once it's asked, then closes onto where it was opened", async () => {
    const { result, seen } = await renderPlanComplete();

    await resetAnswering(result, "Reset");

    await waitFor(() =>
      expect(seen).toContainEqual(
        expect.objectContaining({ method: "POST", path: `/v1/plans/${FINISHED.id}/reset` }),
      ),
    );
    await waitFor(() =>
      expect(mockExitSession).toHaveBeenCalledWith({ type: "POP", payload: { count: 1 } }),
    );
  });

  it("says the reset couldn't be done, and stays, when the server can't be reached", async () => {
    const { result } = await renderPlanComplete();
    server.use(
      http.post(`${API_URL}/v1/plans/:planId/reset`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );

    const alert = await resetAnswering(result, "Reset");

    await waitFor(() =>
      expect(alert).toHaveBeenCalledWith("Couldn't reset this plan", expect.any(String)),
    );
    expect(haptics.errorFeedback).toHaveBeenCalledTimes(1);
    expect(mockExitSession).not.toHaveBeenCalled();
  });

  it("doesn't ask again while a reset is out", async () => {
    const { result, seen } = await renderPlanComplete();
    server.use(
      http.post(`${API_URL}/v1/plans/:planId/reset`, async ({ request }) => {
        seen.push({ method: request.method, path: new URL(request.url).pathname } as never);
        await new Promise(() => {});
      }),
    );

    const alert = await resetAnswering(result, "Reset");
    await waitFor(() => expect(seen.some(({ path }) => path.endsWith("/reset"))).toBe(true));
    await act(() => {
      if (result.current.found) result.current.reset();
    });

    expect(alert).toHaveBeenCalledTimes(1);
  });
});

describe("usePlanComplete haptics", () => {
  it("taps as the reset is confirmed", async () => {
    const { result } = await renderPlanComplete();

    await resetAnswering(result, "Reset");

    expect(haptics.tapFeedback).toHaveBeenCalledTimes(1);
  });

  it("gives nothing as Close slides the study away", async () => {
    const { result } = await renderPlanComplete();

    await act(() => result.current.close());

    expect(haptics.tapFeedback).not.toHaveBeenCalled();
  });
});
