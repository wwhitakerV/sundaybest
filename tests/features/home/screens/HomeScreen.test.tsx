import { act, render, screen, fireEvent, waitFor, within } from "@tests/helpers/render";
import { useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { holdRequests } from "@tests/mocks/hold-requests";
import { studyHref } from "@/entities/plan";
import { addDevMenuItem } from "@/core/dev-menu/dev-menu";
import { openShareSheet } from "@/core/sharing/share-sheet";
import { HomeScreen } from "@/features/home/screens/HomeScreen";
import { ScrollToTopProvider, useScrollToTop } from "@/ui/organisms/status-bar/scroll-to-top";
import { forgetLikedVerses } from "@tests/mocks/liked-verses";
import { forgetMomentsSeen } from "@tests/mocks/moments-seen";
import { lightTheme } from "@/theme/tokens";
import { flags } from "@/core/config/flags";
import * as tabBarAccessory from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { space } from "@/theme";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { ScrollView, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

jest.mock("@/core/storage/liked-verses", () =>
  jest.requireActual<object>("@tests/mocks/liked-verses"),
);

// Whether the welcome's been had lives in the device database: here, in memory.
jest.mock("@/core/storage/moments-seen", () =>
  jest.requireActual<object>("@tests/mocks/moments-seen"),
);

// The developer menu's items, kept so a test can pick one, as a shake of the phone does.
jest.mock("@/core/dev-menu/dev-menu", () => ({
  ...jest.requireActual<object>("@/core/dev-menu/dev-menu"),
  addDevMenuItem: jest.fn(),
}));

jest.mock("@/core/sharing/share-sheet", () => ({
  openShareSheet: jest.fn(() => Promise.resolve()),
  snapshotPng: jest.fn(() => Promise.resolve(null)),
}));

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  // Home's shown — so the status bar may follow its plan bar.
  useIsFocused: () => true,
}));

// Each test waits up to 10s for Home's plans (see `renderHome`); a full
// parallel run can take one past Jest's 5s default.
jest.setTimeout(20_000);

const mockPush = jest.fn<void, [ExpoRouter.Href]>();

/** "Today I Choose to Be a Blessing", under way: six days, day 1 done, day 2 today. */
const ACTIVE = aPlan({
  seed: 1,
  title: "Today I Choose to Be a Blessing",
  church: "VOUS Church",
  lengthDays: 6,
  completedDays: 1,
  thumbnailColors: ["#3d403f", "#1f5a6e", "#1c1d20"],
});
/** A plan the reader has finished. */
const FINISHED = aPlan({ seed: 2, title: "Break the Cycle", status: "completed", lengthDays: 7 });
/** The sample, for a reader with none of their own. */
const SAMPLE = aPlan({
  seed: 9,
  title: "The Church Must Not Partner with the World",
  status: "ready",
  isSample: true,
  lengthDays: 5,
});

/** Home, once these plans have arrived. */
/**
 * A shipped build: no state preview, so the header carries its date. (Tests
 * run as a development build, where the preview takes the date's place.)
 */
function shippedBuild() {
  const real = flags.isEnabled.bind(flags);
  jest
    .spyOn(flags, "isEnabled")
    .mockImplementation((flag) => flag !== "homePreviews" && real(flag));
}

afterEach(() => jest.restoreAllMocks());

async function renderHome(plans: Parameters<typeof servePlans>[0] = [ACTIVE, FINISHED, SAMPLE]) {
  servePlans(plans);
  await render(<HomeScreen />);
  await waitFor(() => expect(screen.queryByTestId("home-content-pending")).toBeNull(), {
    timeout: 10000,
  });
}

beforeEach(() => {
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ push: mockPush } as unknown as ReturnType<typeof useRouter>);
});

describe("HomeScreen", () => {
  it("is addressable as home-tab-screen", async () => {
    servePlans([ACTIVE]);
    await render(<HomeScreen />);

    expect(screen.getByTestId("home-tab-screen")).toBeVisible();
  });

  it("shows the wordmark", async () => {
    servePlans([ACTIVE]);
    await render(<HomeScreen />);

    expect(screen.getByLabelText("SundayBest")).toBeVisible();
  });

  it("shows its plans' shape while they're on their way", async () => {
    servePlans([ACTIVE]);
    holdRequests();
    await render(<HomeScreen />);

    expect(screen.getByTestId("home-content-pending")).toBeOnTheScreen();
  });

  it("lets its content scroll up over the fixed header, not under it", async () => {
    servePlans([ACTIVE]);
    await render(<HomeScreen />);

    // A scroll view clips its content to its own frame unless told not to;
    // unclipped, content scrolled past its top keeps drawing over the header.
    expect(screen.getByTestId("home-tab-scroll")).toHaveStyle({ overflow: "visible" });
  });

  it("leaves a let-go scroll free, with nowhere to snap to", async () => {
    servePlans([ACTIVE]);
    await render(<HomeScreen />);

    expect(screen.getByTestId("home-tab-scroll").props.snapToOffsets).toBeUndefined();
  });

  describe("for a newcomer, with no plans of their own", () => {
    /** Home for a newcomer: the welcome, once the phone has said whether it's been seen. */
    async function renderWelcome() {
      forgetMomentsSeen();
      servePlans([SAMPLE]);
      await render(<HomeScreen />);
      return screen.findByTestId("home-onboarding", undefined, { timeout: 10000 });
    }

    it("gives them one page of words: no hero and no verse", async () => {
      await renderWelcome();

      expect(screen.queryByTestId("home-tab-start-here")).toBeNull();
      expect(screen.queryByTestId("home-verse")).toBeNull();
    });

    it("says what SundayBest is, and what a day of it holds", async () => {
      const page = within(await renderWelcome());

      expect(
        page.getByLabelText("Turn the sermons you love into daily Bible studies."),
      ).toBeOnTheScreen();
      expect(
        page.getByLabelText(
          "Read the teaching. Explore the Scripture. Reflect on what matters. Make time for prayer.",
        ),
      ).toBeOnTheScreen();
    });

    it("never guesses when they heard the sermon", async () => {
      await renderWelcome();

      expect(screen.queryByText(/last Sunday/i)).toBeNull();
    });

    it("has its button, Add your first sermon, under its words", async () => {
      await renderWelcome();

      expect(
        screen.getByTestId("home-tab-add-sermon-button", { includeHiddenElements: true }),
      ).toHaveAccessibleName("Add your first sermon");
      const order = screen
        .getAllByTestId(/^home-(onboarding-words|tab-add-sermon-button)$/, {
          includeHiddenElements: true,
        })
        .map((element) => String(element.props.testID));
      expect(order).toEqual(["home-onboarding-words", "home-tab-add-sermon-button"]);
    });

    it("opens New Plan when Add your first sermon is pressed", async () => {
      await renderWelcome();

      await fireEvent.press(
        screen.getByTestId("home-tab-add-sermon-button", { includeHiddenElements: true }),
      );

      expect(mockPush).toHaveBeenCalledWith("/(plan-creation)/paste-sermon");
    });

    it("offers our ready-made plans instead", async () => {
      await renderWelcome();

      expect(
        screen.getByTestId("home-onboarding-samples", { includeHiddenElements: true }),
      ).toHaveTextContent("Or try one of ours");
    });

    it("is the whole screen: the tab bar steps away", async () => {
      const hide = jest.spyOn(tabBarAccessory, "useHideTabBar");
      await renderWelcome();

      expect(hide).toHaveBeenLastCalledWith(true);
    });
  });

  describe("with plans, but none under way", () => {
    it("shows the start hero in the plan's place, on the brand's red", async () => {
      await renderHome([FINISHED]);

      expect(screen.getByTestId("home-tab-start-here")).toHaveStyle({
        backgroundColor: lightTheme.colors.accent,
        paddingTop: 52,
        paddingBottom: 40,
      });
      expect(screen.queryByTestId("home-onboarding")).toBeNull();
    });

    it("sets its words in white on the red, its button white", async () => {
      await renderHome([FINISHED]);

      const hero = within(screen.getByTestId("home-tab-start-here"));
      expect(hero.getByText("Turn a sermon into daily study")).toHaveStyle({
        color: lightTheme.colors.inkOnDark,
      });
      expect(screen.getByTestId("home-tab-add-sermon-button")).toHaveStyle({
        backgroundColor: lightTheme.colors.background,
      });
    });

    it("says where they are, and how to begin", async () => {
      await renderHome([FINISHED]);

      const hero = within(screen.getByTestId("home-tab-start-here"));
      expect(hero.getByText("START HERE")).toBeVisible();
      expect(hero.getByText("Search for it, or paste its link.")).toBeVisible();
    });

    it("navigates to New Plan when Add a sermon is pressed", async () => {
      await renderHome([FINISHED]);

      await fireEvent.press(screen.getByTestId("home-tab-add-sermon-button"));

      expect(mockPush).toHaveBeenCalledWith("/(plan-creation)/paste-sermon");
    });

    it("keeps the tab bar", async () => {
      const hide = jest.spyOn(tabBarAccessory, "useHideTabBar");
      await renderHome([FINISHED]);

      expect(hide).toHaveBeenLastCalledWith(false);
    });
  });

  describe("with a plan under way", () => {
    it("features it at the top", async () => {
      await renderHome();

      expect(screen.getByTestId("home-featured-study")).toBeOnTheScreen();
      expect(screen.queryByTestId("home-tab-start-here")).toBeNull();
    });

    it("puts the plan in context: where it stands, and its title", async () => {
      await renderHome();

      expect(screen.getByTestId("home-featured-day")).toHaveTextContent("DAY 2 OF 6");
      expect(screen.getByTestId("home-featured-title")).toHaveTextContent(
        "Today I Choose to Be a Blessing",
      );
    });

    it("says what today's study is, and about how long it takes", async () => {
      await renderHome();

      expect(screen.getByTestId("home-featured-today")).toHaveTextContent(
        "Today: Day 2 reading · 9 min",
      );
    });

    it("continues with today's day from its button", async () => {
      await renderHome();

      await fireEvent.press(screen.getByTestId("home-tab-continue-button"));

      expect(mockPush).toHaveBeenCalledWith(studyHref(ACTIVE.id, 2));
    });

    it("opens the plan from its artwork and words, saying where the plan stands", async () => {
      await renderHome();

      expect(screen.getByTestId("home-tab-active-plan")).toHaveAccessibleName(
        "Today I Choose to Be a Blessing, day 2 of 6",
      );
    });

    it("keeps the plan bar ready at rest, but out of the way — taking no taps", async () => {
      await renderHome();

      expect(screen.getByTestId("home-tab-plan-bar")).toHaveProp("pointerEvents", "none");
      expect(screen.getByTestId("home-tab-plan-bar")).toHaveTextContent(/Day 2/);
    });

    it("shows the day the server says the plan is on", async () => {
      await renderHome([aPlan({ seed: 1, title: ACTIVE.title, lengthDays: 6, completedDays: 2 })]);

      expect(screen.getByTestId("home-featured-day")).toHaveTextContent("DAY 3 OF 6");
      expect(screen.getByTestId("home-tab-continue-button")).toHaveAccessibleName(/Continue/);
      expect(screen.getByTestId("home-tab-active-plan")).toHaveAccessibleName(
        "Today I Choose to Be a Blessing, day 3 of 6",
      );
    });
  });

  it("lets the date give way before the masthead when the header is tight", async () => {
    shippedBuild();
    servePlans([ACTIVE]);
    await render(<HomeScreen />);

    expect(await screen.findByTestId("home-tab-date")).toHaveStyle({ flexShrink: 1 });
  });

  it("dates its header beside the masthead, as 09.30.26 in the mono", async () => {
    shippedBuild();
    servePlans([ACTIVE]);
    await render(<HomeScreen />);

    expect(screen.getByTestId("home-tab-date")).toHaveTextContent(/^\d{2}\.\d{2}\.\d{2}$/);
    expect(screen.getByTestId("home-tab-date")).toHaveStyle(lightTheme.typography.headerDate);
  });
});

describe("HomeScreen's verse of the day", () => {
  // Monday 19 October 2026: Colossians 3:13.
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-10-19T10:00:00"), advanceTimers: true });
    jest.mocked(openShareSheet).mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const card = () => screen.getByTestId("home-verse");

  it("sits below the plan card", async () => {
    await renderHome();

    const order = screen
      .getAllByTestId(/^home-(featured-study|verse)$/)
      .map((element) => String(element.props.testID));
    expect(order).toEqual(["home-featured-study", "home-verse"]);
  });

  it("names itself in red, with no paint: the wordmark's is the page's one stroke", async () => {
    await renderHome();

    expect(within(card()).getByText("Verse of the day")).toHaveStyle({
      color: lightTheme.colors.accent,
    });
    expect(screen.queryByTestId("home-verse-content-label")).toBeNull();
  });

  it("shows the verse, where it's from, and the day it's for", async () => {
    await renderHome();

    expect(within(card()).getByText(/^Bear with one another and forgive/)).toBeOnTheScreen();
    expect(within(card()).getByText("Colossians 3:13 · BSB")).toBeOnTheScreen();
    expect(within(card()).getByText("Monday, October 19")).toBeOnTheScreen();
  });

  it("closes on the day's line, beneath its heart and share", async () => {
    await renderHome();

    const caption = "Forgive without pretending the trust was never broken.";
    expect(within(card()).queryByText(caption)).toBeNull();
    expect(within(screen.getByTestId("home-verse-caption")).getByText(caption)).toBeOnTheScreen();
    const order = screen
      .getAllByTestId(/^home-verse-(actions|caption)$/)
      .map((element) => String(element.props.testID));
    expect(order).toEqual(["home-verse-actions", "home-verse-caption"]);
  });

  it("stands well apart from the plan card above it", async () => {
    await renderHome();

    expect(screen.getByTestId("home-verse-section")).toHaveStyle({ marginTop: space[28] });
  });

  it("sits on the page as part of it, with no card or edge around it", async () => {
    await renderHome();

    expect(card()).not.toHaveStyle({ borderWidth: 1 });
    expect(card()).not.toHaveStyle({ backgroundColor: lightTheme.colors.surface });
  });

  it("is itself a way to share it, named for that", async () => {
    await renderHome();

    expect(card()).toHaveProp("accessibilityRole", "button");
    expect(card()).toHaveAccessibleName("Verse of the day, Colossians 3:13. Share");
  });

  it("opens iOS's share sheet with the verse when it's tapped", async () => {
    await renderHome();

    await fireEvent.press(card());

    await waitFor(() =>
      expect(openShareSheet).toHaveBeenCalledWith({
        message: expect.stringContaining("Colossians 3:13 (BSB)") as string,
        png: null,
      }),
    );
  });

  it("has a heart and a share beneath it, side by side", async () => {
    await renderHome();

    const actions = within(screen.getByTestId("home-verse-actions"));
    expect(actions.getByRole("button", { name: "Like" })).toBeOnTheScreen();
    expect(actions.getByRole("button", { name: "Share" })).toBeOnTheScreen();
  });

  it("shares from its share button", async () => {
    await renderHome();

    await fireEvent.press(screen.getByRole("button", { name: "Share" }));

    await waitFor(() => expect(openShareSheet).toHaveBeenCalledTimes(1));
  });

  it("is liked with its heart, which then says so", async () => {
    forgetLikedVerses();
    await renderHome();
    const heart = () => screen.getByTestId("home-verse-actions-like");
    await waitFor(() => expect(heart()).not.toBeSelected());

    await fireEvent.press(heart());

    await waitFor(() => expect(heart()).toBeSelected());
  });

  it("draws its share card off the screen, signed with the wordmark, unseen by VoiceOver", async () => {
    await renderHome();

    // Hidden from VoiceOver, so found only when hidden elements are asked for.
    const share = screen.getByTestId("home-verse-share-card", { includeHiddenElements: true });
    expect(share).toHaveProp("accessibilityElementsHidden", true);
    expect(share).toHaveProp("importantForAccessibility", "no-hide-descendants");
    expect(
      within(share).getByTestId("home-verse-share-card-wordmark", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("home-verse-share-card")).toBeNull();
  });

  it("keeps its share card wholly past the screen's edge, the page's inset and all", async () => {
    await renderHome();

    const share = screen.getByTestId("home-verse-share-card", { includeHiddenElements: true });
    const { left, width } = StyleSheet.flatten(share.props.style as StyleProp<ViewStyle>) as {
      left: number;
      width: number;
    };
    expect(left + width).toBeLessThanOrEqual(-PAGE_INSET);
  });
});

describe("HomeScreen and the status bar", () => {
  afterEach(() => jest.restoreAllMocks());

  it("scrolls Home back to its top when the status bar is tapped, as iOS's does", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
    let tapBar: () => void = () => undefined;
    function Bar() {
      tapBar = useScrollToTop();
      return null;
    }
    servePlans([ACTIVE, FINISHED, SAMPLE]);
    await render(
      <ScrollToTopProvider>
        <HomeScreen />
        <Bar />
      </ScrollToTopProvider>,
    );
    await waitFor(() => expect(screen.queryByTestId("home-content-pending")).toBeNull(), {
      timeout: 10000,
    });

    await act(() => tapBar());

    expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
  });
});

describe("HomeScreen's state preview (development builds)", () => {
  /** Picks a Home state from the developer menu, as a shake of the phone does. */
  async function pick(name: string) {
    const item = jest
      .mocked(addDevMenuItem)
      .mock.calls.find(([title]) => title === `Home: ${name}`);
    await act(() => item?.[1]());
  }

  afterEach(async () => {
    await pick("Real data");
  });

  it("offers each of Home's states in the developer menu", async () => {
    await renderHome();

    const titles = jest.mocked(addDevMenuItem).mock.calls.map(([title]) => title);
    expect(titles).toEqual(expect.arrayContaining(["Home: Real data", "Home: Loading"]));
  });

  it("shows Home loading when that's picked", async () => {
    await renderHome();

    await pick("Loading");

    expect(screen.getByTestId("home-content-pending")).toBeOnTheScreen();
  });

  it("shows Home's load error when that's picked", async () => {
    await renderHome();

    await pick("Couldn't load");

    expect(screen.getByTestId("home-load-error")).toBeOnTheScreen();
  });
});
