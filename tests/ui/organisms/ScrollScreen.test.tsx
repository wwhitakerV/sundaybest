import { ScrollView, StyleSheet } from "react-native";
import type * as ExpoRouter from "expo-router";
import { act, fireEvent, render, screen, waitFor } from "@tests/helpers/render";
import { gradientStopOpacities, type HostElement } from "@tests/helpers/host-elements";

import { SFProBody } from "@/ui/typography/SFProBody";
import { EDGE_FADE, GRADUAL_FADE } from "@/ui/organisms/frame-edges";
import {
  getFloatingNavBarBottom,
  getFloatingNavBarTintHeight,
} from "@/ui/organisms/floatingNavBar";
import { PAGE_INSET, PAGE_TOP } from "@/ui/organisms/Screen";
import { edgeFade } from "@/theme";
import { useFrameClearance } from "@/ui/organisms/ScrollFrame";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { TabBarAccessoryProvider, useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { ScrollToTopProvider, useScrollToTop } from "@/ui/organisms/status-bar/scroll-to-top";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useIsFocused: () => true,
}));

async function renderPage(extra: { feedback?: boolean } = {}) {
  return render(
    <ScrollScreen
      testID="a-page"
      header={<SFProBody>The header</SFProBody>}
      footer={<SFProBody>The footer</SFProBody>}
      {...(extra.feedback && { feedback: <SFProBody>The verdict</SFProBody> })}
      overlay={<SFProBody>The overlay</SFProBody>}
      contentStyle={{ paddingBottom: 16 }}
    >
      <SFProBody>The content</SFProBody>
    </ScrollScreen>,
  );
}

async function layOut(testID: string, height: number) {
  await fireEvent(screen.getByTestId(testID), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 390, height } },
  });
}

function stopOpacities(within: HostElement) {
  return gradientStopOpacities(within).flat();
}

describe("ScrollScreen", () => {
  it("can't be scrolled while it's locked", async () => {
    await render(
      <ScrollScreen testID="a-page" locked>
        <SFProBody>The content</SFProBody>
      </ScrollScreen>,
    );
    expect(screen.getByTestId("a-page-scroll").props.scrollEnabled).toBe(false);
  });

  it("scrolls freely when it isn't locked", async () => {
    await renderPage();
    expect(screen.getByTestId("a-page-scroll").props.scrollEnabled).not.toBe(false);
  });

  it("shows its header, content, footer, and overlay", async () => {
    await renderPage();

    for (const text of ["The header", "The content", "The footer", "The overlay"]) {
      expect(screen.getByText(text)).toBeVisible();
    }
  });

  it("runs its scroll view the screen's full width, with no side inset around it", async () => {
    await renderPage();

    expect(screen.getByTestId("a-page-scroll")).not.toHaveStyle({ paddingHorizontal: PAGE_INSET });
  });

  it("puts the page inset on the scroll's content", async () => {
    await renderPage();

    const content = StyleSheet.flatten(
      screen.getByTestId("a-page-scroll").props.contentContainerStyle as object,
    );
    expect(content).toMatchObject({ paddingHorizontal: PAGE_INSET, paddingBottom: 16 });
  });

  it("floats its header over the top of the scroll, inset like the content", async () => {
    await renderPage();

    expect(screen.getByTestId("a-page-header")).toHaveStyle({
      position: "absolute",
      top: 0,
      paddingHorizontal: PAGE_INSET,
    });
  });

  it("backs its header with the page, fading out below it, before it's even measured", async () => {
    await renderPage();

    expect(
      screen.getByTestId("a-page-header-backdrop", { includeHiddenElements: true }),
    ).toHaveStyle({ position: "absolute", top: 0, bottom: -EDGE_FADE });
  });

  it("starts its content clear of the header and its fade", async () => {
    await renderPage();
    await layOut("a-page-header", 100);

    expect(screen.getByTestId("a-page-top-clearance")).toHaveStyle({ height: 100 + EDGE_FADE });
  });

  it("starts its content at the page top when there is no header", async () => {
    await render(
      <ScrollScreen testID="a-page">
        <SFProBody>The content</SFProBody>
      </ScrollScreen>,
    );

    expect(screen.getByTestId("a-page-top-clearance")).toHaveStyle({ height: PAGE_TOP });
  });

  it("puts its footer in the dock, where the tab bar's pill sits", async () => {
    await renderPage();

    expect(screen.getByTestId("a-page-dock")).toHaveStyle({ bottom: getFloatingNavBarBottom(0) });
    expect(screen.getByTestId("a-page-dock")).toContainElement(screen.getByText("The footer"));
  });

  it("ends its content clear of the dock and its fade", async () => {
    await renderPage();

    expect(screen.getByTestId("a-page-bottom-clearance")).toHaveStyle({
      height: getFloatingNavBarTintHeight(getFloatingNavBarBottom(0)),
    });
  });

  it("shows a verdict panel in the dock's place, pinned to the screen's bottom", async () => {
    await renderPage({ feedback: true });

    expect(screen.queryByTestId("a-page-dock")).toBeNull();
    expect(screen.getByTestId("a-page-panel")).toHaveStyle({ position: "absolute", bottom: 0 });
    expect(screen.getByText("The verdict")).toBeVisible();
  });

  describe("under the tab bar", () => {
    const edge = () => screen.getByTestId("a-page-bottom-edge", { includeHiddenElements: true });

    function Page({ barAway = false }: { barAway?: boolean }) {
      useHideTabBar(barAway);
      return (
        <ScrollScreen testID="a-page">
          <SFProBody>The content</SFProBody>
        </ScrollScreen>
      );
    }

    it("leaves the foot's fade to the bar, so there's only ever one", async () => {
      await render(
        <TabBarAccessoryProvider>
          <Page />
        </TabBarAccessoryProvider>,
      );

      expect(edge()).toHaveStyle({ opacity: 0 });
    });

    it("draws its own once the bar's stepped away", async () => {
      await render(
        <TabBarAccessoryProvider>
          <Page barAway />
        </TabBarAccessoryProvider>,
      );

      await waitFor(() => expect(edge()).toHaveStyle({ opacity: 1 }));
    });
  });

  it("scrolls all the way down once a verdict's measured, and never without one", async () => {
    const scrollToEnd = jest.fn();
    const scrollRef = { current: null as ScrollView | null };
    const page = (verdict: boolean) => (
      <ScrollScreen
        testID="a-page"
        scrollRef={scrollRef}
        {...(verdict && { feedback: <SFProBody>The verdict</SFProBody> })}
      >
        <SFProBody>The content</SFProBody>
      </ScrollScreen>
    );
    const aFrame = () =>
      act(() => new Promise<void>((done) => requestAnimationFrame(() => done())));
    const { rerender } = await render(page(false));
    scrollRef.current = { scrollToEnd } as unknown as ScrollView;
    await aFrame();
    expect(scrollToEnd).not.toHaveBeenCalled();

    await rerender(page(true));
    await layOut("a-page-panel", 220);
    await aFrame();

    expect(scrollToEnd).toHaveBeenCalledWith({ animated: true });
  });

  it("fades the bottom edge above the home indicator when nothing is at the foot", async () => {
    await render(
      <ScrollScreen testID="a-page">
        <SFProBody>The content</SFProBody>
      </ScrollScreen>,
    );

    expect(screen.getByTestId("a-page-bottom-fade", { includeHiddenElements: true })).toHaveStyle({
      height: EDGE_FADE,
    });
  });

  it("lets the page show faintly through its header, at the edges' lighter peak", async () => {
    await renderPage();

    const backdrop = screen.getByTestId("a-page-header-backdrop", { includeHiddenElements: true });
    expect(
      screen.getByTestId("a-page-header-backdrop-solid", { includeHiddenElements: true }),
    ).toHaveStyle({ opacity: edgeFade.peak });
    // The gradient picks up exactly where the solid block leaves off: no seam.
    expect(stopOpacities(backdrop)[0]).toBe(edgeFade.peak);
  });

  it("can keep its header fully solid, for a page that asks", async () => {
    await render(
      <ScrollScreen testID="a-page" header={<SFProBody>The header</SFProBody>} solidHeader>
        <SFProBody>The content</SFProBody>
      </ScrollScreen>,
    );

    expect(
      screen.getByTestId("a-page-header-backdrop-solid", { includeHiddenElements: true }),
    ).toHaveStyle({ opacity: 1 });
  });

  it("ends a page with nothing at its foot on the same lighter peak", async () => {
    await render(
      <ScrollScreen testID="a-page">
        <SFProBody>The content</SFProBody>
      </ScrollScreen>,
    );

    const fade = screen.getByTestId("a-page-bottom-fade", { includeHiddenElements: true });
    expect(Math.max(...stopOpacities(fade))).toBe(edgeFade.peak);
  });

  describe("with a gradual header fade", () => {
    async function renderGradual() {
      return render(
        <ScrollScreen
          testID="a-page"
          header={<SFProBody>The header</SFProBody>}
          headerFade="gradual"
        >
          <SFProBody>The content</SFProBody>
        </ScrollScreen>,
      );
    }

    it("keeps the fade inside the header's block, as room at its foot", async () => {
      await renderGradual();

      expect(screen.getByTestId("a-page-header")).toHaveStyle({ paddingBottom: GRADUAL_FADE });
    });

    it("ends the fade at the header's bottom edge, content starting there", async () => {
      await renderGradual();
      await layOut("a-page-header", 160);

      expect(
        screen.getByTestId("a-page-header-backdrop", { includeHiddenElements: true }),
      ).toHaveStyle({ bottom: 0 });
      expect(screen.getByTestId("a-page-top-clearance")).toHaveStyle({ height: 160 });
    });
  });

  describe("with a soft header fade", () => {
    it("ends the header at its last row, the fade running 10pt past it", async () => {
      await render(
        <ScrollScreen
          testID="a-page"
          header={<SFProBody>The header</SFProBody>}
          headerFade={{ kind: "soft", reach: 36 }}
        >
          <SFProBody>The content</SFProBody>
        </ScrollScreen>,
      );
      await layOut("a-page-header", 150);

      expect(screen.getByTestId("a-page-header")).not.toHaveStyle({ paddingBottom: GRADUAL_FADE });
      expect(
        screen.getByTestId("a-page-header-backdrop", { includeHiddenElements: true }),
      ).toHaveStyle({ bottom: -10 });
      expect(screen.getByTestId("a-page-top-clearance")).toHaveStyle({ height: 160 });
    });
  });
});

describe("ScrollScreen with a hero under its header", () => {
  /** Shows the room the frame tells a hero to leave for the header. */
  function HeroRoom() {
    const { heroTop } = useFrameClearance();
    return <SFProBody testID="hero-room">{String(heroTop)}</SFProBody>;
  }

  async function renderHeroPage(props: {
    headerBackdrop?: boolean;
    onScroll?: (y: number) => void;
  }) {
    return render(
      <ScrollScreen
        testID="a-page"
        heroUnderHeader
        header={<SFProBody>The header</SFProBody>}
        {...props}
      >
        <HeroRoom />
      </ScrollScreen>,
    );
  }

  it("starts its content at the very top, under the status bar and header", async () => {
    await renderHeroPage({});
    await layOut("a-page-header", 100);

    expect(screen.getByTestId("a-page-top-clearance")).toHaveStyle({ height: 0 });
  });

  it("tells the hero how much room the header takes, so its words start below it", async () => {
    await renderHeroPage({});
    await layOut("a-page-header", 100);

    expect(screen.getByTestId("hero-room")).toHaveTextContent("100");
  });

  it("hides the header's backdrop while the hero is under it", async () => {
    await renderHeroPage({ headerBackdrop: false });

    expect(
      screen.queryByTestId("a-page-header-backdrop", { includeHiddenElements: true }),
    ).toBeNull();
  });

  it("brings the backdrop back once the page is under the header", async () => {
    await renderHeroPage({ headerBackdrop: true });

    expect(
      screen.getByTestId("a-page-header-backdrop", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
  });

  it("says how far it has scrolled", async () => {
    const onScroll = jest.fn<void, [number]>();
    await renderHeroPage({ onScroll });

    await fireEvent.scroll(screen.getByTestId("a-page-scroll"), {
      nativeEvent: { contentOffset: { x: 0, y: 120 } },
    });

    expect(onScroll).toHaveBeenCalledWith(120);
  });
});

describe("ScrollScreen, fixed", () => {
  async function renderFixed() {
    await render(
      <ScrollScreen testID="page" fixed>
        <SFProBody>A page that fits the screen</SFProBody>
      </ScrollScreen>,
    );
    return screen.getByTestId("page-scroll");
  }

  it("is no scroller at all, so it can never grow past the screen with what's in it", async () => {
    expect((await renderFixed()).type).not.toBe("RCTScrollView");
  });

  it("fills the room between its ends, for a part of it to take what's left", async () => {
    expect(await renderFixed()).toHaveStyle({ flex: 1 });
  });

  it("keeps the page inset at its sides", async () => {
    expect(await renderFixed()).toHaveStyle({ paddingHorizontal: PAGE_INSET });
  });
});

describe("ScrollScreen and the status bar", () => {
  afterEach(() => jest.restoreAllMocks());

  it("scrolls back to its top when the status bar is tapped, as iOS's does", async () => {
    const scrollTo = jest.spyOn(ScrollView.prototype, "scrollTo");
    let tapBar: () => void = () => undefined;
    function Bar() {
      tapBar = useScrollToTop();
      return null;
    }
    await render(
      <ScrollToTopProvider>
        <ScrollScreen testID="a-page">
          <SFProBody>The content</SFProBody>
        </ScrollScreen>
        <Bar />
      </ScrollToTopProvider>,
    );

    await act(() => tapBar());

    expect(scrollTo).toHaveBeenCalledWith({ y: 0, animated: true });
  });
});

describe("ScrollScreen's scroller", () => {
  it("hands its scroller to a page that scrolls itself to a part of it", async () => {
    const scrollRef = { current: null as ScrollView | null };
    await render(
      <ScrollScreen testID="a-page" scrollRef={scrollRef}>
        <SFProBody>The content</SFProBody>
      </ScrollScreen>,
    );

    expect(scrollRef.current).not.toBeNull();
  });
});

describe("ScrollScreen's overlay", () => {
  function TopRoom({ testID }: { testID: string }) {
    const { top } = useFrameClearance();
    return <SFProBody testID={testID}>{String(top)}</SFProBody>;
  }

  it("keeps clear of the top as the page's content does: for a heading held there", async () => {
    await render(
      <ScrollScreen
        testID="a-page"
        header={<SFProBody>The header</SFProBody>}
        overlay={<TopRoom testID="overlay-room" />}
      >
        <TopRoom testID="content-room" />
      </ScrollScreen>,
    );
    await layOut("a-page-header", 100);

    const content = screen.getByTestId("content-room");
    expect(content).not.toHaveTextContent("0", { exact: true });
    expect(screen.getByTestId("overlay-room")).toHaveTextContent(String(content.props.children));
  });
});

describe("ScrollScreen's motion", () => {
  it("tells the page when a finger starts moving it", async () => {
    const onScrollBeginDrag = jest.fn<void, []>();
    await render(
      <ScrollScreen testID="a-page" scrollMotion={{ onScrollBeginDrag }}>
        <SFProBody>Content</SFProBody>
      </ScrollScreen>,
    );

    await fireEvent(screen.getByTestId("a-page-scroll"), "scrollBeginDrag");

    expect(onScrollBeginDrag).toHaveBeenCalled();
  });

  it("draws a held heading under its header, so the header and its Back stay on top", async () => {
    await render(
      <ScrollScreen
        testID="a-page"
        header={<SFProBody>The header</SFProBody>}
        held={<SFProBody testID="held">The held heading</SFProBody>}
      >
        <SFProBody>The content</SFProBody>
      </ScrollScreen>,
    );

    // Drawn in order, so what comes later sits on top: the held heading before the header.
    const drawn = screen.toJSON() as unknown as { children: unknown[] };
    const ids: string[] = [];
    const walk = (node: unknown) => {
      if (!node || typeof node !== "object") return;
      const element = node as { props?: { testID?: string }; children?: unknown[] };
      if (element.props?.testID) ids.push(element.props.testID);
      element.children?.forEach(walk);
    };
    walk(drawn);
    expect(ids.indexOf("held")).toBeGreaterThan(-1);
    expect(ids.indexOf("held")).toBeLessThan(ids.indexOf("a-page-header"));
  });
});
