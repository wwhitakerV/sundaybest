import { AccessibilityInfo } from "react-native";
import { render, screen, waitFor } from "@tests/helpers/render";

import { LaunchStage } from "@/features/launch-intro";
import { SFProBody } from "@/ui/typography/SFProBody";
import { lightTheme } from "@/theme/tokens";

// The launch has landed on Home: the page under the intro is the one to reveal once it's ready.
jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("expo-router"),
  usePathname: () => "/home",
}));

function reduceMotion(answer: boolean | "unanswered") {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockReturnValue(answer === "unanswered" ? new Promise(() => {}) : Promise.resolve(answer));
}

/**
 * The page underneath takes a moment to be ready (the reader, their plans and settings),
 * longer in a busy parallel run: these wait for it, under a test limit that allows for that.
 */
const READY_WAIT_MS = 8000;

/** The movie is drawn for the eye alone: VoiceOver never meets it, so it's found among the hidden. */
const HIDDEN = { includeHiddenElements: true };
const TEST_LIMIT_MS = 15_000;

afterEach(() => {
  jest.restoreAllMocks();
});

/** The launch, over a page standing in for Home or Welcome. */
async function launch() {
  await render(
    <LaunchStage>
      <SFProBody>The page</SFProBody>
    </LaunchStage>,
  );
}

describe("LaunchStage", () => {
  it("covers the app in white from its first frame, so the page underneath stays hidden", async () => {
    reduceMotion("unanswered");

    await launch();

    expect(screen.getByTestId("launch-intro-cover")).toHaveStyle({
      backgroundColor: lightTheme.colors.launchPage,
    });
  });

  it("takes every touch while it plays", async () => {
    reduceMotion("unanswered");

    await launch();

    expect(screen.getByTestId("launch-intro")).not.toHaveProp("pointerEvents", "none");
  });

  it("starts nothing until it knows whether Reduce Motion is on", async () => {
    reduceMotion("unanswered");

    await launch();

    expect(screen.queryByTestId("launch-intro-paint-movie", HIDDEN)).toBeNull();
    expect(screen.queryByTestId("launch-intro-fade")).toBeNull();
  });

  it("plays the paint intro's movie", async () => {
    reduceMotion(false);

    await launch();

    expect(await screen.findByTestId("launch-intro-paint-movie", HIDDEN)).toBeOnTheScreen();
  });

  it("keeps the app covered in the page's colour under the intro until the screen is full white", async () => {
    reduceMotion(false);

    await launch();

    expect(await screen.findByTestId("launch-intro-page-colour", HIDDEN)).toHaveStyle({
      backgroundColor: lightTheme.colors.launchPage,
      opacity: 1,
    });
  });

  it("keeps the page underneath invisible while the intro covers it, so it can never show early", async () => {
    reduceMotion(false);

    await launch();

    expect(await screen.findByTestId("launch-intro-paint-movie", HIDDEN)).toBeOnTheScreen();
    expect(screen.getByTestId("launch-stage-page")).toHaveStyle({ opacity: 0 });
  });

  it(
    "shows the page as the Reduce Motion fade begins",
    async () => {
      reduceMotion(true);

      await launch();

      await waitFor(() => expect(screen.getByText("The page")).toBeVisible(), {
        timeout: READY_WAIT_MS,
      });
    },
    TEST_LIMIT_MS,
  );

  it(
    "with Reduce Motion on, plays nothing: it fades away to the page once that's ready",
    async () => {
      reduceMotion(true);

      await launch();

      // The page underneath takes a moment to be ready: the reader, their plans and settings.
      await waitFor(() => expect(screen.queryByTestId("launch-intro")).toBeNull(), {
        timeout: READY_WAIT_MS,
      });
      expect(screen.queryByTestId("launch-intro-paint-movie", HIDDEN)).toBeNull();
    },
    TEST_LIMIT_MS,
  );
});
