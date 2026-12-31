import { AccessibilityInfo, Keyboard, ScrollView, StyleSheet } from "react-native";
import { act, render, screen, fireEvent, waitFor, within } from "@tests/helpers/render";
import { lucideIcons } from "@tests/helpers/host-elements";
import * as Clipboard from "expo-clipboard";
import { useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";
import { http, HttpResponse } from "msw";

import { errorFeedback, tapFeedback } from "@/core/haptics/haptics";
import { lightTheme } from "@/theme/tokens";
import { getKeyboardDockRoom } from "@/ui/organisms/keyboard-dock-geometry";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { NewPlanScreen } from "@/features/plan-creation/screens/NewPlanScreen";
import { API_URL, aGeneration, aSermon } from "@tests/factories/api";
import { aPlan, summaryOf } from "@tests/factories/api-plans";
import { server } from "@tests/mocks/server";
import { heldOnDevice, rememberOnDevice } from "@tests/mocks/recent-searches";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useIsFocused: () => true,
}));

jest.mock("@/core/haptics/haptics", () => ({
  tapFeedback: jest.fn(),
  selectionFeedback: jest.fn(),
  successFeedback: jest.fn(),
  warningFeedback: jest.fn(),
  errorFeedback: jest.fn(),
}));

// Where a thumbnail sits on the screen: measured by the phone, so said here.
jest.mock("@/ui/measure-on-screen", () => ({
  measureOnScreen: (_view: unknown, told: (place: object) => void) =>
    told({ x: 24, y: 300, width: 240, height: 135 }),
}));

jest.mock("expo-clipboard", () => ({
  getStringAsync: jest.fn(),
  hasStringAsync: jest.fn(() => Promise.resolve(true)),
  hasUrlAsync: jest.fn(() => Promise.resolve(false)),
  addClipboardListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock("@/core/storage/recent-searches", () =>
  jest.requireActual<object>("@tests/mocks/recent-searches"),
);

const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const mockExitModal = jest.fn<void, [unknown]>();
/** The app's own stack under New Plan: by default, the tabs it was opened over. */
const mockUnder = ["(tabs)"];
const LINK = aSermon().canonicalUrl;
const POPULAR_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const FOUND_ID = "9b2f1d1e-3c4a-4b5e-8f6a-1d2c3b4a5e6f";
/** A link, but not to YouTube: it can't be used yet. */
const NOT_YOUTUBE = "https://vimeo.com/123";

beforeEach(() => {
  jest.spyOn(Keyboard, "addListener");
  jest.spyOn(Keyboard, "dismiss");
  server.use(
    http.post(`${API_URL}/v1/sermons/resolve`, () => HttpResponse.json({ sermon: aSermon() })),
    http.post(`${API_URL}/v1/plans`, () =>
      HttpResponse.json({ planId: aGeneration().planId, generationId: aGeneration().id }),
    ),
    http.get(`${API_URL}/v1/plan-generations/current`, () =>
      HttpResponse.json({ generations: [] }),
    ),
    http.get(`${API_URL}/v1/sermons/discover`, () => HttpResponse.json(DISCOVERY)),
    http.get(`${API_URL}/v1/sermons/search`, () =>
      HttpResponse.json({ sermons: [aSermon({ id: FOUND_ID, title: "Grace that saves" })] }),
    ),
  );
  rememberOnDevice([]);
  jest.mocked(useNavigation).mockReturnValue({
    // New Plan never says it's up here: its gallery comes on its own, a beat after it opens.
    addListener: () => () => undefined,
    getParent: () => ({
      addListener: () => () => undefined,
      getState: () => ({
        index: mockUnder.length,
        routes: [...mockUnder, "(plan-creation)"].map((name) => ({ name })),
      }),
      dispatch: mockExitModal,
    }),
  });
  jest
    .mocked(useRouter)
    .mockReturnValue({ push: mockPush } as unknown as ReturnType<typeof useRouter>);
});

const POPULAR = aSermon({
  id: POPULAR_ID,
  title: "The Sower and the Seed",
  church: "Grace Church",
  thumbnailUrl: "https://i.ytimg.com/vi/sower/hqdefault.jpg",
});
/** The gallery's other sermons, newest first: twelve for New, and one left for More. */
const LIBRARY = Array.from({ length: 13 }, (_, n) =>
  aSermon({
    id: `00000000-0000-4000-8000-${String(n + 1).padStart(12, "0")}`,
    title: `Library sermon ${n + 1}`,
    church: n === 0 ? "Hope City" : "Another church",
    thumbnailUrl: `https://i.ytimg.com/vi/library-${n + 1}/hqdefault.jpg`,
  }),
);
const DISCOVERY = {
  trending: ["Tim Keller", "Anxiety"],
  popular: [POPULAR_ID],
  sermons: [...LIBRARY, POPULAR],
};

const openNewPlan = () => render(<NewPlanScreen />);

async function goToLinkPreview(link = LINK) {
  await fireEvent.changeText(screen.getByTestId("find-sermon-input"), link);
  await screen.findByTestId("link-preview-body");
}

/** The keyboard, risen to cover this much of the screen (0: put away), as iOS reports it. */
function keyboardCovers(points: number) {
  const listeners = jest
    .mocked(Keyboard.addListener)
    .mock.calls.filter(([event]) => event === "keyboardWillChangeFrame");
  return act(() => {
    for (const [, listener] of listeners) {
      listener({
        duration: 0,
        easing: "keyboard",
        endCoordinates: { screenX: 0, screenY: 1334 - points, width: 750, height: points },
      });
    }
  });
}

describe("NewPlanScreen", () => {
  it("scrolls the full width, so the day picker's outline is never cut off at the ends", async () => {
    await openNewPlan();

    await goToLinkPreview();
    const scroll = screen.getByTestId("link-preview-scroll");
    // Nothing around it pads it in from the screen's sides.
    expect(screen.getByTestId("new-plan-screen")).not.toHaveStyle({
      paddingHorizontal: PAGE_INSET,
    });
    expect(scroll).not.toHaveStyle({ paddingHorizontal: PAGE_INSET });
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle as object)).toMatchObject({
      paddingHorizontal: PAGE_INSET,
    });
  });

  it("is addressable as new-plan-screen", async () => {
    await openNewPlan();

    expect(screen.getByTestId("new-plan-screen")).toBeVisible();
  });

  it("opens on finding a sermon, with its step context", async () => {
    await openNewPlan();

    expect(screen.getByText("New plan")).toBeVisible();
    expect(screen.getByText("1 of 2")).toBeVisible();
    expect(screen.getByTestId("find-sermon-body")).toBeVisible();
  });

  it("brings only the cards in view first, the rest of each shelf once the page is in", async () => {
    await openNewPlan();
    const id = (n: number) => `new-plan-new-00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

    await screen.findByTestId(id(2));
    expect(screen.queryByTestId(id(3))).toBeNull();
    expect(await screen.findByTestId(id(3), undefined, { timeout: 3000 })).toBeOnTheScreen();
  });

  it("slides up on the gallery's shape at once, its thumbnails coming once it's up", async () => {
    await openNewPlan();
    await screen.findByTestId("new-plan-gallery-shape");

    expect(screen.queryByTestId(`new-plan-popular-${POPULAR_ID}`)).toBeNull();
    expect(await screen.findByTestId(`new-plan-popular-${POPULAR_ID}`)).toBeOnTheScreen();
  });

  describe("the thumbnail zoom", () => {
    it("flies a copy of a tapped thumbnail up to its page, its own slot left empty", async () => {
      await openNewPlan();

      await fireEvent.press(await screen.findByTestId(`new-plan-popular-${POPULAR_ID}`));

      expect(await screen.findByTestId("new-plan-zoom")).toBeOnTheScreen();
      expect(
        screen.getByTestId(`new-plan-popular-${POPULAR_ID}-art`, { includeHiddenElements: true }),
      ).toHaveStyle({ opacity: 0 });
    });

    it("never flies with Reduce Motion on: the page simply fades in", async () => {
      jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
      await openNewPlan();
      await act(() => Promise.resolve());

      await fireEvent.press(await screen.findByTestId(`new-plan-popular-${POPULAR_ID}`));

      await screen.findByTestId("link-preview-sermon");
      expect(screen.queryByTestId("new-plan-zoom")).toBeNull();
    });
  });

  it("fills the slots in view one after another, left to right", async () => {
    await openNewPlan();

    const art = (id: string) =>
      StyleSheet.flatten(
        screen.getByTestId(`${id}-art`, { includeHiddenElements: true }).props.style as object,
      ) as { animationDelay?: number };
    await screen.findByTestId(`new-plan-popular-${POPULAR_ID}`);
    const first = art(`new-plan-popular-${POPULAR_ID}`).animationDelay ?? -1;
    const next = art("new-plan-new-00000000-0000-4000-8000-000000000001").animationDelay ?? -1;
    expect(next).toBeGreaterThan(first);
  });

  it("opens on the sermons, the keyboard down and nothing to press but them", async () => {
    await openNewPlan();

    expect(screen.getByTestId("find-sermon-input")).not.toHaveProp("autoFocus", true);
    expect(screen.queryByText("Continue")).toBeNull();
    expect(screen.queryByTestId("new-plan-screen-dock")).toBeNull();
    expect(screen.queryByTestId("new-plan-screen-panel")).toBeNull();
  });

  describe("the search at the foot", () => {
    it("rests on the keyboard's bar, over the page", async () => {
      await openNewPlan();

      const bar = screen.getByTestId("find-sermon-bar");
      expect(within(bar).getByTestId("find-sermon-input")).toBeVisible();
      expect(
        within(screen.getByTestId("find-sermon-body")).queryByTestId("find-sermon-input"),
      ).toBeNull();
    });

    it("puts the keyboard away with an X beside it, keeping the words", async () => {
      await openNewPlan();
      expect(screen.queryByTestId("find-sermon-keyboard-close")).toBeNull();

      await keyboardCovers(300);
      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "grace");
      await fireEvent.press(screen.getByTestId("find-sermon-keyboard-close"));

      expect(Keyboard.dismiss).toHaveBeenCalledTimes(1);
      await keyboardCovers(0);
      expect(screen.queryByTestId("find-sermon-keyboard-close")).toBeNull();
      expect(screen.getByDisplayValue("grace")).toBeVisible();
    });

    it("steps away with the gallery once a sermon's open", async () => {
      await openNewPlan();
      await goToLinkPreview();

      expect(screen.queryByTestId("find-sermon-bar")).toBeNull();
    });
  });

  it("opens the link's sermon when Paste is pressed", async () => {
    jest.mocked(Clipboard.getStringAsync).mockResolvedValue(LINK);
    await openNewPlan();

    await fireEvent.press(await screen.findByTestId("find-sermon-input-paste-button"));

    expect(await screen.findByTestId("link-preview-sermon")).toBeVisible();
  });

  it("offers Paste only while something's copied", async () => {
    jest.mocked(Clipboard.hasStringAsync).mockResolvedValueOnce(false);
    await openNewPlan();
    await act(() => Promise.resolve());

    expect(screen.queryByTestId("find-sermon-input-paste-button")).toBeNull();
  });

  describe("Paste with no link copied", () => {
    it("says how to get one just above the field, its edge left as it is", async () => {
      jest.mocked(Clipboard.getStringAsync).mockResolvedValue("");
      await openNewPlan();

      await fireEvent.press(await screen.findByTestId("find-sermon-input-paste-button"));

      const notice = await screen.findByTestId("new-plan-nothing-to-paste");
      expect(within(notice).getByText("No link to paste yet")).toBeVisible();
      for (const step of [
        "Open the sermon in YouTube",
        "Tap Share, then Copy link",
        "Come back and tap Paste",
      ]) {
        expect(within(notice).getByText(step)).toHaveStyle({
          color: lightTheme.colors.onControlPrimary,
        });
      }
      expect(notice).toHaveStyle({ backgroundColor: lightTheme.colors.controlPrimary });
      expect(screen.getByTestId("find-sermon-input-field")).not.toHaveStyle({
        borderColor: lightTheme.colors.incorrect,
      });
    });

    it("steps aside as the sermons are scrolled", async () => {
      jest.mocked(Clipboard.getStringAsync).mockResolvedValue("");
      await openNewPlan();
      await fireEvent.press(await screen.findByTestId("find-sermon-input-paste-button"));
      await screen.findByTestId("new-plan-nothing-to-paste");

      await fireEvent(screen.getByTestId("find-sermon-scroll"), "scrollBeginDrag");

      expect(screen.queryByTestId("new-plan-nothing-to-paste")).toBeNull();
    });
  });

  it("ends with the sermons: no how-to under them", async () => {
    await openNewPlan();
    await screen.findByTestId("new-plan-more-section");

    expect(screen.queryByText("How to copy a link")).toBeNull();
  });

  describe("a link that won't work", () => {
    async function pasteBadLink() {
      await openNewPlan();
      await screen.findByTestId("new-plan-popular-section");
      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), NOT_YOUTUBE);
    }

    it("says why just above the field, the gallery still there", async () => {
      await pasteBadLink();

      const bar = screen.getByTestId("find-sermon-bar");
      expect(within(bar).getByText("For now, paste a YouTube sermon link.")).toBeVisible();
      expect(screen.getByTestId("new-plan-link-notice")).toHaveStyle({
        backgroundColor: lightTheme.colors.controlPrimary,
      });
      expect(screen.getByTestId("new-plan-popular-section")).toBeOnTheScreen();
      expect(errorFeedback).toHaveBeenCalledTimes(1);
    });

    it("offers no Try again, since it would only fail again", async () => {
      await pasteBadLink();

      expect(screen.queryByTestId("new-plan-link-retry")).toBeNull();
    });

    it("turns the field's edge amber — never the brand red — until it's changed", async () => {
      await pasteBadLink();
      expect(screen.getByTestId("find-sermon-input-field")).toHaveStyle({
        borderColor: lightTheme.colors.incorrect,
      });

      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), `${NOT_YOUTUBE}5`);

      expect(screen.queryByTestId("new-plan-link-notice")).toBeNull();
      expect(screen.getByTestId("find-sermon-input-field")).not.toHaveStyle({
        borderColor: lightTheme.colors.incorrect,
      });
    });
  });

  describe("a link being looked up", () => {
    it("shows a sermon's shape above the field, leaving the gallery where it is", async () => {
      server.use(http.post(`${API_URL}/v1/sermons/resolve`, () => new Promise(() => {})));
      await openNewPlan();
      await screen.findByTestId("new-plan-popular-section");

      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), LINK);

      expect(await screen.findByTestId("new-plan-link-checking")).toBeOnTheScreen();
      expect(screen.getByTestId("new-plan-popular-section")).toBeOnTheScreen();
    });

    it("can be tried again when it couldn't be reached", async () => {
      // Down past the client's own one retry, until the connection's back.
      let online = false;
      server.use(
        http.post(`${API_URL}/v1/sermons/resolve`, () =>
          online ? HttpResponse.json({ sermon: aSermon() }) : HttpResponse.error(),
        ),
      );
      await openNewPlan();
      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), LINK);
      const retry = await screen.findByTestId("new-plan-link-retry");

      online = true;
      await fireEvent.press(retry);

      expect(await screen.findByTestId("link-preview-sermon")).toBeVisible();
    });

    it("never takes over once the field holds something else", async () => {
      let answer = () => {};
      server.use(
        http.post(`${API_URL}/v1/sermons/resolve`, async () => {
          await new Promise<void>((resolve) => {
            answer = resolve;
          });
          return HttpResponse.json({ sermon: aSermon() });
        }),
      );
      await openNewPlan();
      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), LINK);
      await screen.findByTestId("new-plan-link-checking");

      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "grace");
      await act(async () => {
        answer();
        await Promise.resolve();
      });

      expect(await screen.findByText("Grace that saves")).toBeVisible();
      expect(screen.queryByTestId("link-preview-body")).toBeNull();
    });
  });

  it("checks a link typed by hand on the keyboard's Search key, not before", async () => {
    await openNewPlan();
    const input = screen.getByTestId("find-sermon-input");
    const typed = "youtu.be/v";
    for (let length = 1; length <= typed.length; length += 1) {
      await fireEvent.changeText(input, typed.slice(0, length));
    }
    expect(screen.queryByTestId("new-plan-link-checking")).toBeNull();

    await fireEvent(input, "submitEditing");

    expect(await screen.findByTestId("link-preview-sermon")).toBeVisible();
  });

  it("dismisses the whole modal when Close is pressed", async () => {
    await openNewPlan();

    await fireEvent.press(screen.getByTestId("find-sermon-close-button"));

    expect(mockExitModal).toHaveBeenCalledTimes(1);
  });

  it("shows the link's sermon on Link Preview, in place rather than navigating", async () => {
    await openNewPlan();

    await goToLinkPreview();

    expect(screen.getByText("2 of 2")).toBeVisible();
    expect(screen.getByText(aSermon().title)).toBeVisible();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("says when a plan of the chosen length would end", async () => {
    await openNewPlan();
    await goToLinkPreview();

    await fireEvent.press(screen.getByTestId("link-preview-days-3"));

    expect(screen.getByText("3 DAYS · ENDS WEDNESDAY")).toBeVisible();
    expect(screen.getByTestId("link-preview-days-3")).toBeSelected();
  });

  it("steps back to finding a sermon when Back is pressed", async () => {
    await openNewPlan();
    await goToLinkPreview();

    await fireEvent.press(screen.getByTestId("link-preview-back-button"));

    expect(await screen.findByTestId("find-sermon-body")).toBeVisible();
    expect(mockExitModal).not.toHaveBeenCalled();
  });

  it("gives the very same gallery back, to touch and to VoiceOver", async () => {
    await openNewPlan();
    await screen.findByTestId("new-plan-popular-section");
    const gallery = screen.getByTestId("find-sermon-scroll");
    await fireEvent.press(screen.getByTestId(`new-plan-popular-${POPULAR_ID}`));
    await screen.findByTestId("link-preview-sermon");

    await fireEvent.press(screen.getByTestId("link-preview-back-button"));

    await waitFor(() => expect(screen.queryByTestId("link-preview-body")).toBeNull());
    // Never unmounted, so its scroll and its shelves' are where they were.
    expect(screen.getByTestId("find-sermon-scroll")).toBe(gallery);
    expect(screen.getByTestId("find-sermon-layer")).toHaveProp("pointerEvents", "auto");
    expect(screen.getByTestId("new-plan-popular-section")).toBeVisible();
  });

  it("starts the results at their top, and the gallery too once the search is cleared", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
    await openNewPlan();
    expect(scrollTo).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "gr");
    await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "grace");
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ y: 0, animated: false });

    await fireEvent.press(screen.getByTestId("find-sermon-input-clear"));
    expect(scrollTo).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("find-sermon-input")).toHaveDisplayValue("");
  });

  it("ends the page clear of the search, and of the keyboard while it's up", async () => {
    await openNewPlan();
    const foot = () =>
      StyleSheet.flatten(
        screen.getByTestId("find-sermon-scroll").props.contentContainerStyle as object,
      );
    expect(foot()).toMatchObject({ paddingBottom: getKeyboardDockRoom(0, 0) });

    await keyboardCovers(300);

    expect(foot()).toMatchObject({ paddingBottom: getKeyboardDockRoom(0, 300) });
  });

  it("closes New Plan when Create my plan is pressed, leaving the build to the generation bar", async () => {
    await openNewPlan();
    await goToLinkPreview();

    await fireEvent.press(screen.getByTestId("link-preview-create-plan-button"));

    expect(mockExitModal).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("puts sparkles on Create my plan", async () => {
    await openNewPlan();
    await goToLinkPreview();

    expect(
      lucideIcons("sparkles", screen.getByTestId("link-preview-create-plan-button")),
    ).toHaveLength(1);
  });

  it("asks for a search or a YouTube link in its one field", async () => {
    await openNewPlan();

    expect(screen.getByPlaceholderText("Search or paste a YouTube link")).toBeVisible();
    expect(screen.queryByTestId("new-plan-search-instead")).toBeNull();
    expect(screen.queryByTestId("new-plan-paste-instead")).toBeNull();
  });

  it("offers Paste in the empty field, and the clear once something's typed", async () => {
    await openNewPlan();
    await screen.findByTestId("find-sermon-input-paste-button");
    expect(screen.getByTestId("find-sermon-input-paste-button")).toBeVisible();

    await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "grace");

    expect(screen.queryByTestId("find-sermon-input-paste-button")).toBeNull();
    expect(screen.getByTestId("find-sermon-input-clear")).toBeVisible();
  });

  describe("before anything's typed", () => {
    it("lists the reader's recent searches from this phone", async () => {
      rememberOnDevice(["tim keller", "grace"]);
      await openNewPlan();

      const recent = await screen.findByTestId("new-plan-recent");
      expect(within(recent).getByText("tim keller")).toBeVisible();
      expect(within(recent).getByText("grace")).toBeVisible();
    });

    it("leaves Recent out when nothing's been searched", async () => {
      await openNewPlan();

      await screen.findByTestId("new-plan-trending");
      expect(screen.queryByTestId("new-plan-recent")).toBeNull();
    });

    it("clears the recent searches, on the phone too", async () => {
      rememberOnDevice(["grace"]);
      await openNewPlan();

      await fireEvent.press(await screen.findByTestId("new-plan-recent-clear"));

      await waitFor(() => expect(screen.queryByTestId("new-plan-recent")).toBeNull());
      expect(heldOnDevice()).toEqual([]);
    });

    it("searches a recent search again when it's tapped", async () => {
      rememberOnDevice(["grace"]);
      await openNewPlan();

      await fireEvent.press(await screen.findByTestId("new-plan-recent-grace"));

      expect(screen.getByDisplayValue("grace")).toBeVisible();
      expect(await screen.findByText("Grace that saves")).toBeVisible();
    });

    it("shows what others are searching", async () => {
      await openNewPlan();

      const trending = await screen.findByTestId("new-plan-trending");
      expect(within(trending).getByText("Tim Keller")).toBeVisible();
      expect(within(trending).getByText("Anxiety")).toBeVisible();
    });

    it("searches a trending term when it's tapped", async () => {
      await openNewPlan();

      await fireEvent.press(await screen.findByTestId("new-plan-trending-Anxiety"));

      expect(screen.getByDisplayValue("Anxiety")).toBeVisible();
    });

    it("shows the gallery's sermons as their thumbnails alone", async () => {
      await openNewPlan();

      const card = await screen.findByTestId(`new-plan-popular-${POPULAR_ID}`);
      expect(within(card).queryByText("The Sower and the Seed")).toBeNull();
      expect(within(card).queryByText("Grace Church")).toBeNull();
      expect(card).toHaveProp("accessibilityLabel", "The Sower and the Seed, Grace Church");
    });

    it("shelves the most built as Popular, the newest as New, and the rest in More", async () => {
      await openNewPlan();

      const popular = await screen.findByTestId("new-plan-popular-section");
      expect(within(popular).getByText("Popular")).toBeVisible();
      const fresh = screen.getByTestId("new-plan-new-section");
      expect(within(fresh).getByText("New")).toBeVisible();
      expect(within(fresh).getByTestId(`new-plan-new-${LIBRARY[0]!.id}`)).toBeVisible();
      const more = screen.getByTestId("new-plan-more-section");
      expect(within(more).getByTestId(`new-plan-more-${LIBRARY[12]!.id}`)).toBeVisible();
    });

    it("shows every sermon in the gallery once, the whole of it there once the page is in", async () => {
      await openNewPlan();
      const cardsOf = (id: string) =>
        ["for-you", "popular", "new", "more"].flatMap((shelf) =>
          screen.queryAllByTestId(`new-plan-${shelf}-${id}`),
        );

      await waitFor(
        () => {
          for (const sermon of [...LIBRARY, POPULAR]) expect(cardsOf(sermon.id)).toHaveLength(1);
        },
        { timeout: 3000 },
      );
    });

    it("offers sermons from the churches of the reader's own plans For you", async () => {
      server.use(
        http.get(`${API_URL}/v1/plans`, () =>
          HttpResponse.json({ plans: [summaryOf(aPlan({ church: "Hope City" }))] }),
        ),
      );
      await openNewPlan();

      const forYou = await screen.findByTestId("new-plan-for-you-section");
      expect(within(forYou).getByText("For you")).toBeVisible();
      expect(within(forYou).getByTestId(`new-plan-for-you-${LIBRARY[0]!.id}`)).toBeVisible();
    });

    it("never takes For you from a sample plan's church", async () => {
      server.use(
        http.get(`${API_URL}/v1/plans`, () =>
          HttpResponse.json({ plans: [summaryOf(aPlan({ church: "Hope City", isSample: true }))] }),
        ),
      );
      await openNewPlan();

      await screen.findByTestId("new-plan-popular-section");
      expect(screen.queryByTestId("new-plan-for-you-section")).toBeNull();
    });

    it("offers sermons the reader's recent searches name For you", async () => {
      rememberOnDevice(["Library sermon 13"]);
      await openNewPlan();

      const forYou = await screen.findByTestId("new-plan-for-you-section");
      expect(within(forYou).getByTestId(`new-plan-for-you-${LIBRARY[12]!.id}`)).toBeVisible();
    });

    it("leaves For you out for a reader with no plans or searches", async () => {
      await openNewPlan();

      await screen.findByTestId("new-plan-popular-section");
      expect(screen.queryByTestId("new-plan-for-you-section")).toBeNull();
    });

    it("opens a thumbnail's sermon in one tap, the keyboard put away", async () => {
      await openNewPlan();

      await fireEvent.press(await screen.findByTestId(`new-plan-popular-${POPULAR_ID}`));

      expect(Keyboard.dismiss).toHaveBeenCalled();
      expect(tapFeedback).toHaveBeenCalledTimes(1);
      const sermon = await screen.findByTestId("link-preview-sermon");
      expect(within(sermon).getByText("The Sower and the Seed")).toBeVisible();
      expect(screen.getByTestId("link-preview-sermon-folio")).toHaveTextContent(/^GRACE CHURCH/);
    });

    it("keeps the gallery in place behind the sermon's page, out of touch and VoiceOver", async () => {
      await openNewPlan();
      await fireEvent.press(await screen.findByTestId(`new-plan-popular-${POPULAR_ID}`));
      await screen.findByTestId("link-preview-sermon");

      expect(screen.queryByTestId("new-plan-popular-section")).toBeNull();
      expect(
        screen.getByTestId("new-plan-popular-section", { includeHiddenElements: true }),
      ).toBeOnTheScreen();
      expect(screen.getByTestId("find-sermon-layer", { includeHiddenElements: true })).toHaveProp(
        "pointerEvents",
        "none",
      );
    });

    it("shows the gallery's shape while it's on its way", async () => {
      server.use(http.get(`${API_URL}/v1/sermons/discover`, () => new Promise(() => {})));
      await openNewPlan();

      expect(await screen.findByTestId("new-plan-gallery-skeleton")).toBeOnTheScreen();
    });

    it("leaves trending and the gallery out when they can't be had, and still searches", async () => {
      server.use(http.get(`${API_URL}/v1/sermons/discover`, () => HttpResponse.error()));
      await openNewPlan();

      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "grace");

      expect(await screen.findByText("Grace that saves")).toBeVisible();
      expect(screen.queryByTestId("new-plan-trending")).toBeNull();
      expect(screen.queryByTestId("new-plan-popular-section")).toBeNull();
      expect(screen.queryByTestId("new-plan-gallery-skeleton")).toBeNull();
    });
  });

  describe("once words are typed", () => {
    it("shows what they find in place of the landing", async () => {
      await openNewPlan();
      await screen.findByTestId("new-plan-trending");

      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "grace");

      expect(await screen.findByText("Grace that saves")).toBeVisible();
      expect(screen.queryByTestId("new-plan-trending")).toBeNull();
    });

    it("opens a sermon it found in one tap, remembering the search on the phone", async () => {
      await openNewPlan();
      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "Grace");

      await fireEvent.press(await screen.findByTestId(`sermon-search-results-${FOUND_ID}`));

      await screen.findByTestId("link-preview-sermon");
      expect(heldOnDevice()).toEqual(["Grace"]);
    });

    it("still has the words and what they found on the way back", async () => {
      await openNewPlan();
      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), "Grace");
      await fireEvent.press(await screen.findByTestId(`sermon-search-results-${FOUND_ID}`));
      await screen.findByTestId("link-preview-sermon");

      await fireEvent.press(screen.getByTestId("link-preview-back-button"));

      expect(await screen.findByDisplayValue("Grace")).toBeVisible();
      expect(screen.getByTestId(`sermon-search-results-${FOUND_ID}`)).toBeVisible();
    });

    it("never takes a link as a search", async () => {
      await openNewPlan();

      await fireEvent.changeText(screen.getByTestId("find-sermon-input"), LINK);

      expect(screen.queryByTestId("sermon-search-results")).toBeNull();
    });
  });
});
