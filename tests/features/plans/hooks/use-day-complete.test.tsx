import { http, HttpResponse } from "msw";
import { act, renderHook, waitFor } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { API_URL, aReminder } from "@tests/factories/api";
import { aPlan, aQuizSession } from "@tests/factories/api-plans";
import { PROGRESS_NOW, PROGRESS_TODAY, serveProgress } from "@tests/factories/api-progress";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import * as haptics from "@/core/haptics/haptics";
import { planCompleteHref } from "@/entities/plan";
import { useDayComplete } from "@/features/plans/hooks/use-day-complete";

// The tab the reader is in, under the study they're finishing.

jest.mock("@/core/haptics/haptics", () => ({
  tapFeedback: jest.fn(),
  selectionFeedback: jest.fn(),
  successFeedback: jest.fn(),
  warningFeedback: jest.fn(),
  errorFeedback: jest.fn(),
}));

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn(),
  // The finish page is shown: its plan's planet is read as it comes on screen.
  useIsFocused: () => true,
}));

const mockNavigate = jest.fn<void, [ExpoRouter.Href]>();
const mockReplace = jest.fn<void, [ExpoRouter.Href]>();
const mockExitSession = jest.fn<void, [unknown]>();

/** Three days, started today: day 1 just finished, day 2 opening tomorrow. */
const STILL_PRAYING = aPlan({
  seed: 2,
  title: "Still Praying",
  lengthDays: 3,
  completedDays: 1,
  startDate: PROGRESS_TODAY,
});
/** One day, just finished — and with it, the plan. */
const TEMPTATION = aPlan({
  seed: 3,
  title: "Overcome Temptation",
  lengthDays: 1,
  status: "completed",
});

/** Day Complete for this plan's day, once its plan, progress and reminder have arrived. */
async function renderDayComplete(plan = STILL_PRAYING, day = "1") {
  servePlans([STILL_PRAYING, TEMPTATION]);
  serveProgress();
  jest.mocked(useLocalSearchParams).mockReturnValue({ planId: plan.id, day });
  const view = await renderHook(() => useDayComplete());
  await waitFor(() => expect(view.result.current.loading).toBe(false));
  return view;
}

beforeEach(() => {
  jest.useFakeTimers({ now: PROGRESS_NOW, advanceTimers: true });
  jest.mocked(useNavigation).mockReturnValue({
    // The study, over the tab it was opened from.
    getParent: () => ({
      getState: () => ({ index: 1, routes: [{ name: "(tabs)" }, { name: "study" }] }),
      dispatch: mockExitSession,
    }),
  });
  jest.mocked(useRouter).mockReturnValue({
    navigate: mockNavigate,
    replace: mockReplace,
  } as unknown as ReturnType<typeof useRouter>);
});

afterEach(() => {
  jest.useRealTimers();
});

describe("useDayComplete", () => {
  it("finds nothing for a plan the server doesn't have", async () => {
    servePlans([STILL_PRAYING]);
    serveProgress();
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ planId: "00000000-0000-4000-8000-00000000dead", day: "1" });
    const { result } = await renderHook(() => useDayComplete());

    await waitFor(() => expect(result.current.error).not.toBeNull(), { timeout: 10000 });
    expect(result.current.found).toBe(false);
  });

  it("finds nothing for a day the plan doesn't have", async () => {
    servePlans([STILL_PRAYING]);
    serveProgress();
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: STILL_PRAYING.id, day: "6" });
    const { result } = await renderHook(() => useDayComplete());

    await waitFor(() => expect(result.current.error).not.toBeNull(), { timeout: 10000 });
    expect(result.current.found).toBe(false);
  });

  it("names the day just finished", async () => {
    const { result } = await renderDayComplete();

    expect(result.current).toMatchObject({ found: true, dayNumber: 1 });
  });

  it("draws the plan's planet, with what the day grew playing", async () => {
    const { result } = await renderDayComplete();

    await waitFor(() => expect(result.current.found && result.current.planet).toBeTruthy(), {
      timeout: 5000,
    });
    expect(result.current.found && result.current.planet?.grownFrom).toBeDefined();
  });

  it("keeps the shell whole on the day that finishes the plan: it breaks on Plan complete", async () => {
    const { result } = await renderDayComplete(TEMPTATION);

    await waitFor(() => expect(result.current.found && result.current.planet).toBeTruthy(), {
      timeout: 5000,
    });
    expect(result.current.found && result.current.planet?.opened).toBe(0);
  });

  it("looks ahead to the next day's reading, at the reminder's time", async () => {
    const { result } = await renderDayComplete();

    expect(result.current).toMatchObject({
      upNext: { title: "Day 2 reading", when: "Opens tomorrow · Reminder at 6:30 AM" },
    });
  });

  it("says only when it opens when the daily reminder is off", async () => {
    servePlans([STILL_PRAYING]);
    serveProgress();
    server.use(
      http.get(`${API_URL}/v1/me/reminders`, () =>
        HttpResponse.json({ reminders: [aReminder({ enabled: false })] }),
      ),
    );
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: STILL_PRAYING.id, day: "1" });
    const { result } = await renderHook(() => useDayComplete());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current).toMatchObject({
      upNext: { title: "Day 2 reading", when: "Opens tomorrow" },
    });
  });

  it("looks ahead to nothing after a plan's last day", async () => {
    const { result } = await renderDayComplete(TEMPTATION);

    expect(result.current).toMatchObject({ found: true, upNext: null });
  });

  it("no longer offers the old ways on", async () => {
    const { result } = await renderDayComplete();

    for (const gone of ["nextDay", "studyNextDay", "toPlans", "toHome", "takeQuickCheck"]) {
      expect(result.current).not.toHaveProperty(gone);
    }
  });

  it("slides the study down on done, back to where it was started", async () => {
    const { result } = await renderDayComplete();

    await act(() => {
      if (result.current.found) result.current.done();
    });

    expect(mockExitSession).toHaveBeenCalledWith({ type: "POP", payload: { count: 1 } });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("goes on to Plan Complete on done, when that day finished the plan", async () => {
    const { result } = await renderDayComplete(TEMPTATION);

    await act(() => {
      if (result.current.found) result.current.done();
    });

    expect(mockReplace).toHaveBeenCalledWith(planCompleteHref(TEMPTATION.id));
    expect(mockExitSession).not.toHaveBeenCalled();
  });
});

describe("useDayComplete haptics", () => {
  it("gives nothing as it's done", async () => {
    const { result } = await renderDayComplete();

    await act(() => {
      if (result.current.found) result.current.done();
    });

    expect(haptics.tapFeedback).not.toHaveBeenCalled();
  });
});

describe("useDayComplete's Quick Check", () => {
  /** Day 1 of Still Praying with its Quick Check finished, its second question missed. */
  async function finishedQuickCheck() {
    const quizId = STILL_PRAYING.days[0]?.quickCheckId ?? "";
    servePlans([STILL_PRAYING, TEMPTATION], {
      quizzes: {
        [quizId]: aQuizSession(STILL_PRAYING, 1, { status: "completed", answered: 3, wrong: [2] }),
      },
    });
    serveProgress();
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: STILL_PRAYING.id, day: "1" });
    const view = await renderHook(() => useDayComplete());
    await waitFor(() => expect(view.result.current.loading).toBe(false));
    const { result } = view;
    await waitFor(() => expect(result.current.found && result.current.quickCheck).toBeTruthy());
    const current = result.current;
    if (!current.found || !current.quickCheck) throw new Error("its Quick Check should be there");
    return current.quickCheck;
  }

  it("reviews the questions in the order they were asked", async () => {
    const quickCheck = await finishedQuickCheck();
    expect(quickCheck.review.map((item) => item.number)).toEqual(["01", "02", "03"]);
  });

  it("is headed simply Quick Check", async () => {
    const quickCheck = await finishedQuickCheck();
    expect(quickCheck.head).toBe("QUICK CHECK");
  });

  it("gives its score in words", async () => {
    const quickCheck = await finishedQuickCheck();
    expect(quickCheck.score).toBe("2 correct · 1 missed");
  });

  it("marks each question, in order, for the capsule", async () => {
    const quickCheck = await finishedQuickCheck();
    expect(quickCheck.dots.map((dot) => dot.correct)).toEqual([true, false, true]);
  });
});
