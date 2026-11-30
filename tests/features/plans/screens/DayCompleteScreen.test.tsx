import { render, screen, fireEvent, within } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { PROGRESS_NOW, PROGRESS_TODAY, serveProgress } from "@tests/factories/api-progress";
import { servePlans } from "@tests/mocks/plans-api";
import { holdRequests } from "@tests/mocks/hold-requests";
import { planCompleteHref } from "@/entities/plan";
import { tapFeedback } from "@/core/haptics/haptics";
import { DayCompleteScreen } from "@/features/plans/screens/DayCompleteScreen";

jest.mock("@/core/haptics/haptics");
const mockGlide = jest.fn<void, [number, number]>();
jest.mock("@/hooks/use-scroll-glide", () => ({ useScrollGlide: () => mockGlide }));

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn<{ planId: string; day: string }, []>(),
  useIsFocused: () => true,
}));

const mockReplace = jest.fn<void, [ExpoRouter.Href]>();
const mockNavigate = jest.fn<void, [ExpoRouter.Href]>();
const mockExitSession = jest.fn<void, [unknown]>();

/** Three days: day 1 just finished, days 2 and 3 to go. */
const STILL_PRAYING = aPlan({
  seed: 2,
  title: "Still Praying",
  lengthDays: 3,
  completedDays: 1,
  startDate: PROGRESS_TODAY,
  about: {
    overview: ["Prayer keeps going when answers wait."],
    scripturesReferenced: [],
    keyTakeaways: ["Keep asking."],
  },
});
/** One day: finishing it finished the plan. */
const TEMPTATION = aPlan({
  seed: 3,
  title: "Overcome Temptation",
  lengthDays: 1,
  status: "completed",
});

/** Day Complete for this plan's day, once it has what it shows. */
async function renderDayComplete(plan = STILL_PRAYING, dayNumber = 1) {
  servePlans([STILL_PRAYING, TEMPTATION]);
  // Today's study makes a two-day run.
  serveProgress();
  jest.mocked(useLocalSearchParams).mockReturnValue({ planId: plan.id, day: String(dayNumber) });
  await render(<DayCompleteScreen />);
  await screen.findByTestId("day-complete-done-button");
}

beforeEach(() => {
  jest.useFakeTimers({ now: PROGRESS_NOW, advanceTimers: true });
  mockReplace.mockClear();
  mockNavigate.mockClear();
  mockExitSession.mockClear();
  jest.mocked(useNavigation).mockReturnValue({
    getParent: () => ({
      getState: () => ({ index: 1, routes: [{ name: "(tabs)" }, { name: "study" }] }),
      dispatch: mockExitSession,
    }),
  });
  jest.mocked(useRouter).mockReturnValue({
    replace: mockReplace,
    navigate: mockNavigate,
  } as unknown as ReturnType<typeof useRouter>);
});

afterEach(() => {
  jest.useRealTimers();
});

// The page's words fade in after its opening; Jest's Reanimated stand-in fixes a style as it
// first renders, so what follows the opening is checked as on the page.
describe("DayCompleteScreen", () => {
  it("says so for a day it can't find, with the way out of the session", async () => {
    servePlans([STILL_PRAYING]);
    serveProgress();
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: STILL_PRAYING.id, day: "6" });
    await render(<DayCompleteScreen />);

    expect(
      await screen.findByRole("header", { name: "This day isn't here" }, { timeout: 10000 }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("day-complete-done-button")).toBeNull();
    await fireEvent.press(screen.getByTestId("day-complete-not-found-action"));
    expect(mockExitSession).toHaveBeenCalledTimes(1);
  });

  it("opens on its planet alone: nothing else shows while the day's on its way", async () => {
    servePlans([STILL_PRAYING]);
    serveProgress();
    holdRequests();
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: STILL_PRAYING.id, day: "1" });
    await render(<DayCompleteScreen />);

    expect(screen.getByRole("header", { name: "Day 1 done" })).not.toBeVisible();
    expect(screen.getByTestId("day-complete-content-pending")).toBeOnTheScreen();
  });

  it("can't be scrolled until its dock is up", async () => {
    await renderDayComplete();

    expect(screen.getByTestId("day-complete-screen-scroll").props.scrollEnabled).toBe(false);
  });

  it("offers a replay of its whole opening while developing", async () => {
    await renderDayComplete();

    expect(screen.getByRole("button", { name: "Replay the opening" })).toBeOnTheScreen();
  });

  it("no longer shows the planet's measuring control", async () => {
    await renderDayComplete();

    expect(screen.queryByTestId("planet-measure")).toBeNull();
  });

  it("is addressable as day-complete-screen", async () => {
    await renderDayComplete();

    expect(screen.getByTestId("day-complete-screen")).toBeOnTheScreen();
  });

  it("names the day done and the day's study on its first screen", async () => {
    await renderDayComplete();

    expect(screen.getByRole("header", { name: "Day 1 done" })).toBeOnTheScreen();
    expect(screen.getByText(STILL_PRAYING.days[0]!.reading.title)).toBeOnTheScreen();
  });

  it("no longer names the plan under the day done", async () => {
    await renderDayComplete();

    expect(within(screen.getByTestId("day-complete-hero")).queryByText("Still Praying")).toBeNull();
  });

  it("keeps the sermon's artwork out of its first screen", async () => {
    await renderDayComplete();

    expect(within(screen.getByTestId("day-complete-hero")).queryByTestId(/sermon/)).toBeNull();
  });

  it("opens the day in review with the sermon, before the passage", async () => {
    await renderDayComplete();

    const heads = within(screen.getByTestId("day-complete-review")).getAllByRole("header");
    expect(heads[0]).toHaveTextContent("THE SERMON");
    expect(heads[1]).toHaveTextContent("THE PASSAGE");
  });

  it("names the sermon in a section of its own, in the day in review", async () => {
    await renderDayComplete();

    const section = screen.getByTestId("day-complete-sermon");
    expect(within(section).getByRole("header", { name: "THE SERMON" })).toBeOnTheScreen();
    expect(within(section).getByText(STILL_PRAYING.sermon.title)).toBeOnTheScreen();
    expect(within(section).getByText(STILL_PRAYING.sermon.church!)).toBeOnTheScreen();
  });

  it("opens About this plan from the sermon's row", async () => {
    await renderDayComplete();

    await fireEvent.press(screen.getByTestId("day-complete-sermon-row"));

    expect(screen.getByTestId("plan-overview-about-sheet")).toBeOnTheScreen();
  });

  it("offers sharing the plan in About this plan, but not resetting it", async () => {
    await renderDayComplete();

    await fireEvent.press(screen.getByTestId("day-complete-sermon-row"));

    expect(screen.getByRole("button", { name: "Share this plan" })).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-overview-action-reset")).toBeNull();
  });

  it("no longer shows the week", async () => {
    await renderDayComplete();

    expect(screen.queryByTestId("day-complete-week")).toBeNull();
  });

  it("offers today in review beside Done", async () => {
    await renderDayComplete();

    expect(screen.getByRole("button", { name: "TODAY IN REVIEW" })).toBeOnTheScreen();
  });

  it("taps as today in review takes the reader down to it", async () => {
    await renderDayComplete();
    await fireEvent.press(screen.getByTestId("day-complete-cue-cue"));
    expect(tapFeedback).toHaveBeenCalledTimes(1);
  });

  it("glides one screen down, to where the first screen ends", async () => {
    await renderDayComplete();
    await fireEvent(screen.getByTestId("day-complete-hero"), "layout", {
      nativeEvent: { layout: { x: 0, y: 100, width: 380, height: 700 } },
    });
    await fireEvent.press(screen.getByTestId("day-complete-cue-cue"));
    expect(mockGlide).toHaveBeenCalledWith(0, 700);
  });

  it("sets the day's review below as sections, its passage first", async () => {
    await renderDayComplete();

    expect(screen.getByRole("header", { name: "THE PASSAGE" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "UP NEXT" })).toBeOnTheScreen();
  });

  it("looks ahead to the next day's reading and when", async () => {
    await renderDayComplete();

    expect(screen.getByTestId("day-complete-up-next")).toBeOnTheScreen();
    expect(screen.getByText("Day 2 reading")).toBeOnTheScreen();
    expect(screen.getByText("Opens tomorrow · Reminder at 6:30 AM")).toBeOnTheScreen();
  });

  it("looks ahead to nothing after a plan's last day", async () => {
    await renderDayComplete(TEMPTATION);

    expect(screen.queryByTestId("day-complete-up-next")).toBeNull();
  });

  it("offers one button, Done, whatever the day", async () => {
    await renderDayComplete(TEMPTATION);

    expect(screen.getByTestId("day-complete-done-button")).toBeOnTheScreen();
    expect(screen.getByText("Done")).toBeOnTheScreen();
    expect(screen.queryByTestId("day-complete-quick-check-button")).toBeNull();
    expect(screen.queryByTestId("day-complete-back-button")).toBeNull();
  });

  it("slides the study away on Done, back to where it was started", async () => {
    await renderDayComplete();

    await fireEvent.press(screen.getByTestId("day-complete-done-button"));

    expect(mockExitSession).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("goes on to Plan Complete on Done when the day finished the plan", async () => {
    await renderDayComplete(TEMPTATION);

    await fireEvent.press(screen.getByTestId("day-complete-done-button"));

    expect(mockReplace).toHaveBeenCalledWith(planCompleteHref(TEMPTATION.id));
  });
});
