import { delay, http, HttpResponse } from "msw";
import { fireEvent, render, screen, waitFor } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import type { ApiPlanDetail } from "@/core/api/contracts";
import { quickCheckHref, studyHref } from "@/entities/plan";
import { API_URL } from "@tests/factories/api";
import { aRecalledQuickCheck } from "@tests/factories/api-lists";
import { aPlan, aQuizSession } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import { QuickCheckReviewScreen } from "@/features/progress/screens/QuickCheckReviewScreen";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";

jest.mock("@/ui/organisms/tab-bar/tab-bar-accessory", () => ({
  ...jest.requireActual<object>("@/ui/organisms/tab-bar/tab-bar-accessory"),
  useHideTabBar: jest.fn(),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn(),
  // Shown as the page on top, as a pushed page is: its tab bar steps away.
  useIsFocused: () => true,
}));

const SLOW = { timeout: 10000 };
const mockBack = jest.fn();
const mockPush = jest.fn();

/** Peace with God: day 2 taken, one missed. */
const PEACE = aPlan({ seed: 11, lengthDays: 3, status: "active", completedDays: 2 });

function dayOf(plan: ApiPlanDetail, dayNumber: number) {
  const day = plan.days.find((candidate) => candidate.dayNumber === dayNumber);
  if (!day?.quickCheckId) throw new Error(`no Quick Check on day ${dayNumber}`);
  return day;
}

/** Day 2's Quick Check finished, one missed — or, `partway`, a retake left unfinished. */
function serve({ partway = false }: { partway?: boolean } = {}) {
  const retakes: string[] = [];
  servePlans([PEACE], {
    quizzes: {
      [dayOf(PEACE, 2).quickCheckId ?? ""]: partway
        ? aQuizSession(PEACE, 2, { status: "inProgress", answered: 1 })
        : aQuizSession(PEACE, 2, { status: "completed", answered: 3, wrong: [2] }),
    },
  });
  server.use(
    http.get(`${API_URL}/v1/me/quick-checks`, () =>
      HttpResponse.json({
        quickChecks: [
          aRecalledQuickCheck({
            quizId: dayOf(PEACE, 2).quickCheckId ?? "",
            planId: PEACE.id,
            planTitle: PEACE.title,
            dayNumber: 2,
          }),
        ],
      }),
    ),
    http.post(`${API_URL}/v1/quizzes/:quizId/retakes`, ({ params }) => {
      retakes.push(String(params.quizId));
      return HttpResponse.json(aQuizSession(PEACE, 2));
    }),
  );
  return { retakes };
}

beforeEach(() => {
  mockBack.mockClear();
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ back: mockBack, push: mockPush } as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useNavigation).mockReturnValue({ setOptions: jest.fn() });
  jest.mocked(useLocalSearchParams).mockReturnValue({ planId: PEACE.id, day: "2" });
});

describe("QuickCheckReviewScreen", () => {
  it("heads the day with its plan, its passage, its title and its score", async () => {
    serve();
    await render(<QuickCheckReviewScreen />);

    const day = dayOf(PEACE, 2);
    expect(
      await screen.findByTestId("quick-check-review-day-title", undefined, SLOW),
    ).toHaveTextContent(day.reading.title);
    expect(screen.getByTestId("quick-check-review-folio")).toHaveTextContent(PEACE.title, {
      exact: false,
    });
    expect(screen.getByTestId("quick-check-review-day-head")).toHaveTextContent(
      `DAY 2 · ${day.scriptureReference.reference.toUpperCase()}`,
    );
    expect(
      await screen.findByTestId("quick-check-review-day-score", undefined, SLOW),
    ).toHaveTextContent("2 correct · 1 missed");
  });

  it("reviews every question of the day, in order", async () => {
    serve();
    await render(<QuickCheckReviewScreen />);

    const entries = await screen.findAllByTestId(
      /^quick-check-review-results-question-[0-9a-f-]+$/,
      undefined,
      SLOW,
    );
    expect(entries).toHaveLength(3);
  });

  it("retakes the day, opening its Quick Check afresh", async () => {
    const { retakes } = serve();
    await render(<QuickCheckReviewScreen />);
    await screen.findByTestId("quick-check-review-day-score", undefined, SLOW);

    await fireEvent.press(screen.getByRole("button", { name: "Retake Day 2" }));

    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(quickCheckHref(PEACE.id, 2)));
    expect(retakes).toEqual([dayOf(PEACE, 2).quickCheckId]);
  });

  it("says plainly when the day asked for isn't there, with a way back", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: PEACE.id });
    serve();
    await render(<QuickCheckReviewScreen />);

    expect(
      await screen.findByTestId("quick-check-review-not-found", undefined, SLOW),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("says it couldn't load, with Back beside Try again", async () => {
    servePlans([PEACE]);
    server.use(
      http.get(`${API_URL}/v1/me/quick-checks`, () =>
        HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 }),
      ),
    );
    await render(<QuickCheckReviewScreen />);

    expect(
      await screen.findByRole("header", { name: "Couldn't load this Quick Check" }, SLOW),
    ).toBeVisible();
  });

  it("waits on the day's Quick Check before offering anything", async () => {
    serve();
    server.use(
      http.get(`${API_URL}/v1/quizzes/:quizId/attempt`, async () => {
        await delay("infinite");
      }),
    );
    await render(<QuickCheckReviewScreen />);

    expect(
      await screen.findByTestId("quick-check-review-pending", undefined, SLOW),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("quick-check-review-partway")).toBeNull();
    expect(screen.queryByTestId("quick-check-review-dock-button")).toBeNull();
  });

  it("goes on with a retake left part-way, without starting another", async () => {
    const { retakes } = serve({ partway: true });
    await render(<QuickCheckReviewScreen />);

    expect(
      await screen.findByTestId("quick-check-review-partway", undefined, SLOW),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Continue Day 2" }));

    expect(mockPush).toHaveBeenCalledWith(quickCheckHref(PEACE.id, 2));
    expect(retakes).toEqual([]);
  });

  it("opens the study of a day not taken yet", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: PEACE.id, day: "3" });
    serve();
    await render(<QuickCheckReviewScreen />);

    expect(
      await screen.findByTestId("quick-check-review-not-taken", undefined, SLOW),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Open Day 3" }));

    expect(mockPush).toHaveBeenCalledWith(studyHref(PEACE.id, 3));
  });

  it("says when the day's Quick Check couldn't load, with Try again", async () => {
    serve();
    server.use(
      http.get(`${API_URL}/v1/quizzes/:quizId/attempt`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    await render(<QuickCheckReviewScreen />);

    expect(
      await screen.findByTestId("quick-check-review-review-error", undefined, SLOW),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Try again" })).toBeOnTheScreen();
  });

  it("steps the tab bar away, so nothing sits under it", async () => {
    serve();
    await render(<QuickCheckReviewScreen />);

    await screen.findByTestId("quick-check-review-day-score", undefined, SLOW);
    expect(useHideTabBar).toHaveBeenCalledWith(true);
  });
});
