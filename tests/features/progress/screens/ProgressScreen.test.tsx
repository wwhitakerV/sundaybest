import { http, HttpResponse } from "msw";
import { render, screen, fireEvent, waitFor, within } from "@tests/helpers/render";
import { useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";
import type * as React from "react";
import type * as ReactNative from "react-native";

import { API_URL } from "@tests/factories/api";
import { aPlan } from "@tests/factories/api-plans";
import { aRecalledQuickCheck } from "@tests/factories/api-lists";
import { PROGRESS_NOW, serveProgress } from "@tests/factories/api-progress";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import { tapFeedback } from "@/core/haptics/haptics";
import { ProgressScreen } from "@/features/progress/screens/ProgressScreen";
import { lightTheme } from "@/theme/tokens";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  // Progress is shown: its plan's planet is read as it comes on screen.
  useIsFocused: () => true,
}));

// The film's motion is simply there, so it opens and closes at once.
jest.mock("@/core/accessibility/use-reduce-motion", () => ({
  useReduceMotion: () => true,
  useReduceMotionSetting: () => true,
}));
jest.mock("@/core/haptics/haptics", () => ({
  ...jest.requireActual<object>("@/core/haptics/haptics"),
  tapFeedback: jest.fn(),
}));
jest.mock("@/ui/organisms/tab-bar/tab-bar-accessory", () => ({
  ...jest.requireActual<object>("@/ui/organisms/tab-bar/tab-bar-accessory"),
  useHideTabBar: jest.fn(),
}));
// Where the planet's room sits on the screen: measured by the phone, so said here.
jest.mock("@/features/progress/components/measure-place", () => ({
  measurePlace: (_view: unknown, told: (place: object) => void) =>
    told({ x: 0, y: 0, width: 390, height: 360 }),
}));
// The planet is drawn on the GPU: here a plain view, counting how many times one is made.
let mockPlanetsMade = 0;
jest.mock("@/features/progress/components/PlanObject", () => {
  const { useEffect } = jest.requireActual<typeof React>("react");
  const { View: Stand } = jest.requireActual<typeof ReactNative>("react-native");
  return {
    PlanObject: () => {
      useEffect(() => {
        mockPlanetsMade += 1;
      }, []);
      return <Stand testID="plan-object" />;
    },
  };
});

const mockPush = jest.fn<void, [ExpoRouter.Href]>();

/** Progress featuring one plan, its planet's room laid out. */
async function showPlan() {
  serveProgress({}, {});
  servePlans([aPlan({ seed: 2, title: "Break the Cycle" })]);
  await render(<ProgressScreen />);
  const room = await screen.findByTestId("progress-plan-feature-room", undefined, {
    timeout: 10000,
  });
  await fireEvent(room, "layout", { nativeEvent: { layout: { width: 390, height: 360 } } });
  // Your story's room under it, measured too: the button is drawn there, over the planet.
  await fireEvent(screen.getByTestId("progress-plan-explore-foot"), "layout", {
    nativeEvent: { layout: { width: 390, height: 22 } },
  });
}

// "Today" is Wednesday 23 September 2026; eight passages have been finished in all.

/** Progress, once what the reader has gathered has arrived — with no plan to feature. */
async function openProgress(week: Parameters<typeof serveProgress>[1] = {}) {
  const asked = serveProgress({}, week);
  servePlans([]);
  await render(<ProgressScreen />);
  await screen.findByTestId("progress-rows", undefined, { timeout: 10000 });
  return asked;
}

beforeEach(() => {
  jest.useFakeTimers({ now: PROGRESS_NOW, advanceTimers: true });
  mockPush.mockClear();
  mockPlanetsMade = 0;
  jest.mocked(tapFeedback).mockClear();
  jest.mocked(useHideTabBar).mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ push: mockPush } as unknown as ReturnType<typeof useRouter>);
});

afterEach(() => {
  jest.useRealTimers();
});

describe("ProgressScreen", () => {
  it("is addressable as progress-screen", async () => {
    await openProgress();

    expect(screen.getByTestId("progress-screen")).toBeOnTheScreen();
  });

  it("is headed Progress.", async () => {
    await openProgress();

    expect(screen.getByRole("header", { name: "Progress." })).toBeVisible();
  });

  it("counts what's been studied in all, on The Word's row", async () => {
    await openProgress();

    expect(screen.getByTestId("progress-row-word")).toHaveTextContent(
      "8 passagesThe Word · 1 book",
    );
  });

  it("opens The Word from its row", async () => {
    await openProgress();

    await fireEvent.press(screen.getByTestId("progress-row-word"));

    expect(mockPush).toHaveBeenCalledWith("/progress/word");
  });

  it("opens What you covered over Progress from Your story, never leaving Progress", async () => {
    await showPlan();

    await fireEvent.press(screen.getByTestId("progress-plan-explore"));

    expect(await screen.findByTestId("what-you-covered")).toBeOnTheScreen();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("draws Your story over the planet, so a broken-open planet's pieces never cover it", async () => {
    await showPlan();
    await screen.findByTestId("progress-story-layer");

    // Drawn in order: what comes later in the tree is painted over what comes before it.
    const order = screen.container
      .queryAll((node) => typeof node.props.testID === "string")
      .map((node) => node.props.testID as string);
    expect(order.indexOf("progress-story-layer")).toBeGreaterThan(
      order.indexOf("progress-planet-layer"),
    );
    expect(
      within(screen.getByTestId("progress-story-layer")).getByTestId("progress-plan-explore"),
    ).toBeOnTheScreen();
  });

  it("puts Your story away while the film is open", async () => {
    await showPlan();

    await fireEvent.press(await screen.findByTestId("progress-plan-explore"));
    await screen.findByTestId("what-you-covered");

    expect(screen.queryByTestId("progress-plan-explore")).toBeNull();
  });

  it("opens What you covered from a tap on the planet itself, kept from VoiceOver", async () => {
    await showPlan();

    const planet = await screen.findByTestId("progress-planet-press", {
      includeHiddenElements: true,
    });
    expect(planet).toHaveProp("accessibilityElementsHidden", true);
    await fireEvent.press(planet);

    expect(await screen.findByTestId("what-you-covered")).toBeOnTheScreen();
  });

  it("opens What you covered once, however quickly Your story is tapped twice", async () => {
    await showPlan();
    const story = screen.getByTestId("progress-plan-explore");

    await fireEvent.press(story);
    await fireEvent.press(story);

    expect(tapFeedback).toHaveBeenCalledTimes(1);
  });

  it("keeps the very same planet through the film, opening to closing: never a copy", async () => {
    await showPlan();
    await screen.findByTestId("plan-object", { includeHiddenElements: true });

    await fireEvent.press(screen.getByTestId("progress-plan-explore"));
    await fireEvent.press(await screen.findByTestId("film-close-button"));
    await waitFor(() => expect(screen.queryByTestId("what-you-covered")).toBeNull());

    expect(screen.getByTestId("plan-object", { includeHiddenElements: true })).toBeOnTheScreen();
    expect(mockPlanetsMade).toBe(1);
  });

  it("grows the planet from its top, pinned where it sits on Progress", async () => {
    await showPlan();

    expect(
      await screen.findByTestId("progress-planet-layer", { includeHiddenElements: true }),
    ).toHaveStyle({ transformOrigin: "top" });
  });

  it("asks the tab bar away while the film is open, and back once it's closed", async () => {
    await showPlan();

    await fireEvent.press(screen.getByTestId("progress-plan-explore"));
    await screen.findByTestId("what-you-covered");
    expect(useHideTabBar).toHaveBeenLastCalledWith(true);

    await fireEvent.press(screen.getByTestId("film-close-button"));
    await waitFor(() => expect(useHideTabBar).toHaveBeenLastCalledWith(false));
  });

  it("heads its rows as Progress totals", async () => {
    await openProgress();

    expect(screen.getByTestId("progress-rows-heading")).toHaveTextContent("PROGRESS TOTALS");
  });

  it("sets its totals' heading in ink", async () => {
    await openProgress();

    expect(screen.getByTestId("progress-rows-heading")).toHaveStyle({
      color: lightTheme.colors.text,
    });
  });

  it("sets its totals apart from the plan above, 12pt more than the page's gap", async () => {
    await openProgress();

    expect(screen.getByTestId("progress-totals")).toHaveStyle({ marginTop: 12 });
  });

  it("counts no Quick Checks, at zero, before any is taken", async () => {
    await openProgress();

    expect(screen.getByTestId("progress-row-quickCheck")).toHaveTextContent(
      "0 Quick ChecksNone taken yet",
    );
  });

  it("counts the Quick Checks taken and how much was remembered", async () => {
    serveProgress({}, { summary: { passageCount: 8, bookCount: 1, right: 3, missed: 1 } });
    server.use(
      http.get(`${API_URL}/v1/me/quick-checks`, () =>
        HttpResponse.json({ quickChecks: [aRecalledQuickCheck()] }),
      ),
    );
    servePlans([]);
    await render(<ProgressScreen />);

    expect(
      await screen.findByText("1 Quick Check", undefined, { timeout: 10000 }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("progress-row-quickCheck")).toHaveTextContent(/3 of 4 remembered/);
  });

  it("says so, with a way to try again, when the week can't be loaded", async () => {
    serveProgress();
    servePlans([]);
    server.use(
      http.get(`${API_URL}/v1/me/week`, () =>
        HttpResponse.json({ error: { code: "unavailable" } }, { status: 503 }),
      ),
    );
    await render(<ProgressScreen />);

    expect(await screen.findByTestId("progress-load-error", {}, { timeout: 10000 })).toBeVisible();
  });
});
