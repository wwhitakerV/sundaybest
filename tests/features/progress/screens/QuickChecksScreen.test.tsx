import { http, HttpResponse } from "msw";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { fireEvent, render, screen, within } from "@tests/helpers/render";
import { useLocalSearchParams, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import type { ApiPlanDetail } from "@/core/api/contracts";
import { quickCheckHref, quickCheckReviewHref } from "@/entities/plan";
import { API_URL } from "@tests/factories/api";
import { aRecalledQuickCheck } from "@tests/factories/api-lists";
import { aPlan, uuid } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import { getFootAboveTabBar } from "@/ui/organisms/frame-edges";
import { QuickChecksScreen } from "@/features/progress/screens/QuickChecksScreen";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useLocalSearchParams: jest.fn(),
  // Shown as the page on top: its tab bar can step away for a search.
  useIsFocused: () => true,
}));

jest.mock("@/core/storage/searches-shown", () =>
  jest.requireActual<object>("@tests/mocks/searches-shown"),
);

const SLOW = { timeout: 10000 };
const mockBack = jest.fn();
const mockPush = jest.fn();

/** Peace: day 1 taken (one missed), day 2's study done, day 3 not open yet. */
const PEACE = aPlan({
  seed: 41,
  lengthDays: 3,
  status: "active",
  completedDays: 1,
  currentDaySteps: ["read", "scripture", "pray"],
  startDate: "2099-01-01",
});
/** Hope: day 1 taken, day 2's study under way. */
const HOPE = aPlan({ seed: 42, lengthDays: 2, status: "active", completedDays: 1 });

function recalled(plan: ApiPlanDetail, dayNumber: number, missed: number, completedAt: string) {
  const seed = plan === PEACE ? 1000 : 2000;
  return aRecalledQuickCheck({
    quizId: plan.days.find((day) => day.dayNumber === dayNumber)?.quickCheckId ?? "",
    planId: plan.id,
    planTitle: plan.title,
    dayNumber,
    reference: "Romans 5:1-5",
    completedAt,
    questions: [0, 1, 2].map((index) => ({
      id: uuid(seed + index),
      prompt: "Asked?",
      answer: "Answer",
      chosen: "Chosen",
      correct: index >= missed,
      scripture: false,
      reference: null,
      explanation: null,
    })),
  });
}

function serve() {
  servePlans([PEACE, HOPE]);
  server.use(
    http.get(`${API_URL}/v1/me/quick-checks`, () =>
      HttpResponse.json({
        quickChecks: [
          recalled(HOPE, 1, 0, "2026-09-22T12:00:00.000Z"),
          recalled(PEACE, 1, 1, "2026-09-20T12:00:00.000Z"),
        ],
      }),
    ),
  );
}

function dayTitle(plan: ApiPlanDetail, dayNumber: number) {
  return plan.days.find((day) => day.dayNumber === dayNumber)?.reading.title ?? "";
}

beforeEach(() => {
  mockBack.mockClear();
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ back: mockBack, push: mockPush } as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

describe("QuickChecksScreen", () => {
  it("heads the list with its picture and what was correct across it", async () => {
    serve();
    await render(<QuickChecksScreen />);

    expect(await screen.findByTestId("quick-checks-caption", undefined, SLOW)).toHaveTextContent(
      "5 of 6 correct · 2 Quick Checks",
    );
    expect(screen.getByLabelText(/across the Bible/)).toBeOnTheScreen();
    expect(screen.getByText("How you did on each day's questions.")).toBeOnTheScreen();
  });

  it("lists every day of each plan, in order, the plan with one ready first", async () => {
    serve();
    await render(<QuickChecksScreen />);

    const peace = await screen.findByTestId(`quick-checks-plan-${PEACE.id}`, undefined, SLOW);
    const rows = within(peace).getAllByTestId(/^quick-checks-day-\d$/);
    expect(rows.map((row) => row.props.testID as string)).toEqual([
      "quick-checks-day-1",
      "quick-checks-day-2",
      "quick-checks-day-3",
    ]);
    const sections = screen.getAllByTestId(/^quick-checks-plan-[0-9a-f-]+$/);
    expect(sections[0]?.props.testID).toBe(`quick-checks-plan-${PEACE.id}`);
  });

  it("opens a day taken on its review", async () => {
    serve();
    await render(<QuickChecksScreen />);

    const peace = await screen.findByTestId(`quick-checks-plan-${PEACE.id}`, undefined, SLOW);
    expect(within(peace).getByTestId("quick-checks-day-1")).toHaveTextContent(/1 missed/);
    await fireEvent.press(within(peace).getByTestId("quick-checks-day-1"));

    expect(mockPush).toHaveBeenCalledWith(quickCheckReviewHref(PEACE.id, 1, false));
  });

  it("calls out a day ready to take, and starts it", async () => {
    serve();
    await render(<QuickChecksScreen />);

    const peace = await screen.findByTestId(`quick-checks-plan-${PEACE.id}`, undefined, SLOW);
    expect(within(peace).getByTestId("quick-checks-day-2")).toHaveTextContent(
      /DAY 2 · READY TO TAKE/,
    );
    await fireEvent.press(within(peace).getByRole("button", { name: "Start" }));

    expect(mockPush).toHaveBeenCalledWith(quickCheckHref(PEACE.id, 2));
  });

  it("shows a day still waiting as it is, without opening it", async () => {
    serve();
    await render(<QuickChecksScreen />);

    const hope = await screen.findByTestId(`quick-checks-plan-${HOPE.id}`, undefined, SLOW);
    const waiting = within(hope).getByTestId("quick-checks-day-2");
    expect(waiting).toHaveTextContent(/DAY 2 · AFTER THE DAY'S STUDY/);
    await fireEvent.press(waiting);
    expect(mockPush).not.toHaveBeenCalled();
    expect(within(hope).getByText(dayTitle(HOPE, 2))).toBeOnTheScreen();
  });

  it("holds only the plan it was opened for, its reviews over Plan complete", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: HOPE.id });
    serve();
    await render(<QuickChecksScreen />);

    const hope = await screen.findByTestId(`quick-checks-plan-${HOPE.id}`, undefined, SLOW);
    expect(screen.queryByTestId(`quick-checks-plan-${PEACE.id}`)).toBeNull();
    await fireEvent.press(within(hope).getByTestId("quick-checks-day-1"));
    expect(mockPush).toHaveBeenCalledWith(quickCheckReviewHref(HOPE.id, 1, true));
  });

  it("says it couldn't load your Quick Checks, with Back", async () => {
    servePlans([PEACE]);
    server.use(
      http.get(`${API_URL}/v1/me/quick-checks`, () =>
        HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 }),
      ),
    );
    await render(<QuickChecksScreen />);

    expect(await screen.findByTestId("quick-checks-load-error", undefined, SLOW)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("says so before any plan's begun", async () => {
    servePlans([]);
    server.use(
      http.get(`${API_URL}/v1/me/quick-checks`, () => HttpResponse.json({ quickChecks: [] })),
    );
    await render(<QuickChecksScreen />);

    expect(await screen.findByText("No Quick Checks yet", undefined, SLOW)).toBeOnTheScreen();
  });

  it("offers a search from ten Quick Checks, not before", async () => {
    serve();
    await render(<QuickChecksScreen />);
    await screen.findByTestId(`quick-checks-plan-${PEACE.id}`, undefined, SLOW);
    expect(screen.queryByRole("button", { name: "Search your Quick Checks" })).toBeNull();
  });

  it("offers a search once there are ten", async () => {
    servePlans([PEACE, HOPE]);
    server.use(
      http.get(`${API_URL}/v1/me/quick-checks`, () =>
        HttpResponse.json({
          quickChecks: Array.from({ length: 10 }, (_, index) => ({
            ...recalled(PEACE, 1, 0, "2026-09-20T12:00:00.000Z"),
            quizId: uuid(3000 + index),
          })),
        }),
      ),
    );
    await render(<QuickChecksScreen />);

    expect(
      await screen.findByRole("button", { name: "Search your Quick Checks" }, SLOW),
    ).toBeOnTheScreen();
  });

  it("ends its last row clear of the tab bar", async () => {
    serve();
    await render(<QuickChecksScreen />);
    await screen.findByTestId("quick-checks-caption", undefined, SLOW);

    const list = screen.getByTestId("quick-checks-screen-scroll");
    const style = StyleSheet.flatten(list.props.contentContainerStyle as StyleProp<ViewStyle>);
    expect(style.paddingBottom).toBeGreaterThanOrEqual(getFootAboveTabBar(0, 0));
  });
});
