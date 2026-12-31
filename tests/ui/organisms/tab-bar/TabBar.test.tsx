import { View } from "react-native";
import { render, screen, fireEvent } from "@tests/helpers/render";
import { gradientStopOpacities, type HostElement } from "@tests/helpers/host-elements";
import { useIsFocused, useNavigation, useNavigationContainerRef, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";
import { House, LibraryBig } from "lucide-react-native";

import { lightTheme } from "@/theme/tokens";
import { getFloatingNavBarBottom } from "@/ui/organisms/floatingNavBar";
import { TabBar } from "@/ui/organisms/tab-bar/TabBar";
import type { TabBarProps } from "@/ui/organisms/tab-bar/TabBar";
import {
  TabBarAccessoryProvider,
  useHideTabBarFab,
  useHideTabBar,
  useTabBarHidden,
  useTabBarAccessory,
} from "@/ui/organisms/tab-bar/tab-bar-accessory";
import { TabBarBannerProvider, useTabBarBanner } from "@/ui/organisms/tab-bar/tab-bar-banner";
import { CAPSULE_HEIGHT, FAB_SIZE } from "@/ui/organisms/tab-bar/tab-bar-geometry";
import { SFProBody } from "@/ui/typography/SFProBody";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useIsFocused: jest.fn(),
  useNavigation: jest.fn(),
  useNavigationContainerRef: jest.fn(),
}));

const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const mockNavigate = jest.fn();
const mockFabPress = jest.fn<void, []>();

beforeEach(() => {
  jest.mocked(useIsFocused).mockReturnValue(true);
  stackUnderneath("(tabs)");
  jest
    .mocked(useNavigationContainerRef)
    .mockReturnValue({ dispatch: jest.fn() } as unknown as ReturnType<
      typeof useNavigationContainerRef
    >);
  jest
    .mocked(useRouter)
    .mockReturnValue({ push: mockPush } as unknown as ReturnType<typeof useRouter>);
});

/** The root stack that holds the tabs, with `top` its page on top. */
function stackUnderneath(top: string) {
  const routes = top === "(tabs)" ? [{ name: "(tabs)" }] : [{ name: "(tabs)" }, { name: top }];
  jest.mocked(useNavigation).mockReturnValue({
    getState: () => ({ index: routes.length - 1, routes }),
  });
}

function makeProps(
  activeIndex: number,
  options?: { includeHiddenRoute?: boolean; fab?: TabBarProps["fab"]; onPress?: () => void },
): TabBarProps {
  const routes = [
    { key: "home-key", name: "home" },
    { key: "plans-key", name: "plans" },
    ...(options?.includeHiddenRoute ? [{ key: "settings-key", name: "settings" }] : []),
  ];

  const descriptors = {
    "home-key": {
      options: {
        title: "Home",
        tabBarButtonTestID: "tab-home",
        tabBarIcon: ({ color, size }: { color: string; size: number }) => (
          <House color={color} size={size} />
        ),
      },
    },
    "plans-key": {
      options: {
        title: "Plans",
        tabBarButtonTestID: "tab-plans",
        tabBarIcon: ({ color, size }: { color: string; size: number }) => (
          <LibraryBig color={color} size={size} />
        ),
      },
    },
    ...(options?.includeHiddenRoute
      ? {
          "settings-key": {
            options: {
              title: "Settings",
              tabBarButtonTestID: "tab-settings",
              // Mirrors what Expo Router's `href: null` shortcut unwinds
              // into before a custom `tabBar` sees the descriptor.
              tabBarButton: () => null,
            },
          },
        }
      : {}),
  };

  return {
    state: { index: activeIndex, routes },
    descriptors: descriptors as unknown as TabBarProps["descriptors"],
    emitter: {
      emit: jest.fn().mockReturnValue({ defaultPrevented: false }),
    },
    navigateToTab: mockNavigate,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
    fab: options?.fab ?? { label: "New plan", onPress: mockFabPress },
    ...(options?.onPress ? { onPress: options.onPress } : {}),
  };
}

// The bar starts in its hidden position (opacity 0) and animates in, and the
// Jest Reanimated mock freezes animated styles at that first frame — so these
// assert presence (`toBeOnTheScreen`), not `toBeVisible`.
function stopOpacities(within: HostElement) {
  return gradientStopOpacities(within).flat();
}

describe("TabBar", () => {
  it("is addressable as tab-bar", async () => {
    await render(<TabBar {...makeProps(0)} />);

    expect(screen.getByTestId("tab-bar")).toBeOnTheScreen();
  });

  it("renders a button for every route", async () => {
    await render(<TabBar {...makeProps(0)} />);

    expect(screen.getByTestId("tab-home")).toBeOnTheScreen();
    expect(screen.getByTestId("tab-plans")).toBeOnTheScreen();
  });

  it("navigates to a route when its tab is pressed", async () => {
    await render(<TabBar {...makeProps(0)} />);

    await fireEvent.press(screen.getByTestId("tab-plans"));

    expect(mockNavigate).toHaveBeenCalledWith("plans-key");
  });

  it("renders the floating button", async () => {
    await render(<TabBar {...makeProps(0)} />);

    expect(screen.getByTestId("tab-bar-fab")).toBeOnTheScreen();
  });

  it("labels the FAB with the label the caller gave it", async () => {
    await render(
      <TabBar {...makeProps(0, { fab: { label: "Add something", onPress: jest.fn() } })} />,
    );

    expect(screen.getByTestId("tab-bar-fab")).toHaveAccessibleName("Add something");
  });

  it("calls the caller's FAB action once when the FAB is pressed", async () => {
    await render(<TabBar {...makeProps(0)} />);

    await fireEvent.press(screen.getByTestId("tab-bar-fab"));

    expect(mockFabPress).toHaveBeenCalledTimes(1);
  });

  it("gives the press feedback before running the caller's FAB action", async () => {
    const calls: string[] = [];
    await render(
      <TabBar
        {...makeProps(0, {
          onPress: () => calls.push("feedback"),
          fab: { label: "New plan", onPress: () => calls.push("fab") },
        })}
      />,
    );

    await fireEvent.press(screen.getByTestId("tab-bar-fab"));

    expect(calls).toEqual(["feedback", "fab"]);
  });

  it("does not navigate by itself when the FAB is pressed", async () => {
    await render(<TabBar {...makeProps(0)} />);

    await fireEvent.press(screen.getByTestId("tab-bar-fab"));

    expect(mockPush).not.toHaveBeenCalled();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("does not render a tab for a route hidden via href: null", async () => {
    await render(<TabBar {...makeProps(0, { includeHiddenRoute: true })} />);

    expect(screen.getByTestId("tab-home")).toBeOnTheScreen();
    expect(screen.getByTestId("tab-plans")).toBeOnTheScreen();
    expect(screen.queryByTestId("tab-settings")).toBeNull();
  });

  it("starts in its hidden position so it can animate in", async () => {
    await render(<TabBar {...makeProps(0)} />);

    expect(screen.getByTestId("tab-bar")).toHaveStyle({ opacity: 0 });
  });

  it("keeps its fade where it rests as the bar rises: only the bar moves, the fade only fades", async () => {
    await render(<TabBar {...makeProps(0)} />);

    expect(screen.getByTestId("tab-bar")).toHaveStyle({ transform: [{ translateY: 28 }] });
    expect(screen.getByTestId("tab-bar-tint-place")).toHaveStyle({
      transform: [{ translateY: -28 }],
    });
  });

  it("sits its capsule where every floating bar's goes, centred on the floating button", async () => {
    await render(<TabBar {...makeProps(0)} />);

    // The capsule is 4pt shorter than the button, so its bottom's 2pt above the row's.
    expect(screen.getByTestId("tab-bar")).toHaveStyle({
      paddingBottom: getFloatingNavBarBottom(0) - 2,
    });
  });

  describe("with something over the tabs", () => {
    /** The tabs out of focus, under `top` in the stack that holds them. */
    async function renderUnder(top: string) {
      jest.mocked(useIsFocused).mockReturnValue(false);
      stackUnderneath(top);
      await render(<TabBar {...makeProps(0)} staysUnder={["generation"]} />);
    }

    it("stays where it is under a half sheet, so it's there the moment the sheet slides away", async () => {
      await renderUnder("generation");

      expect(screen.getByTestId("tab-bar")).toHaveStyle({ pointerEvents: "box-none" });
    });

    it("steps away for a full-screen page or modal", async () => {
      await renderUnder("study");

      expect(screen.getByTestId("tab-bar")).toHaveStyle({ pointerEvents: "none" });
    });
  });

  it("lets touches through everywhere but its own controls", async () => {
    await render(<TabBar {...makeProps(0)} />);

    expect(screen.getByTestId("tab-bar")).toHaveStyle({ pointerEvents: "box-none" });
  });

  it("tints what scrolls under it", async () => {
    await render(<TabBar {...makeProps(0)} />);

    expect(screen.getByTestId("tab-bar-tint")).toBeOnTheScreen();
  });

  it("ignores touches while the tabs are covered by another screen", async () => {
    jest.mocked(useIsFocused).mockReturnValue(false);
    await render(<TabBar {...makeProps(0)} />);

    expect(screen.getByTestId("tab-bar")).toHaveStyle({ pointerEvents: "none" });
  });

  it("marks no tab as selected while a route without a tab is focused", async () => {
    await render(<TabBar {...makeProps(2, { includeHiddenRoute: true })} />);

    expect(screen.getByTestId("tab-home")).toHaveProp("accessibilityState", { selected: false });
    expect(screen.getByTestId("tab-plans")).toHaveProp("accessibilityState", { selected: false });
  });

  describe("minimised beside a screen's button", () => {
    function AskingScreen({ onPress }: { onPress: () => void }) {
      useTabBarAccessory({ label: "Continue Day 2", testID: "plan-continue", onPress }, true);
      return null;
    }

    async function renderMinimised(onPress: () => void = () => undefined) {
      return render(
        <TabBarAccessoryProvider>
          <AskingScreen onPress={onPress} />
          <TabBar {...makeProps(1)} />
        </TabBarAccessoryProvider>,
      );
    }

    it("shows the screen's button in the middle, in the bar's own pill", async () => {
      await renderMinimised();

      expect(screen.getByTestId("plan-continue")).toBeOnTheScreen();
      expect(screen.getByText("Continue Day 2")).toBeOnTheScreen();
    });

    it("does what the screen's button does", async () => {
      const onPress = jest.fn();
      await renderMinimised(onPress);

      await fireEvent.press(screen.getByTestId("plan-continue"));

      expect(onPress).toHaveBeenCalledTimes(1);
    });

    it("gathers the tabs into one — the active one — in a circle", async () => {
      await renderMinimised();

      expect(screen.getByTestId("tab-bar-collapsed")).toHaveAccessibleName("Plans");
    });

    it("keeps the floating button where it is", async () => {
      await renderMinimised();

      expect(screen.getByTestId("tab-bar-fab")).toBeOnTheScreen();
    });

    it("fills the active tab's highlight a step darker than the app's soft fill, only a hint of its blue", () => {
      expect(lightTheme.colors.tabActiveBackground).toBe("#ECEDF0");
    });

    it("highlights the gathered tab in a circle, as tall as the open bar's highlight", async () => {
      await renderMinimised();

      expect(screen.getByTestId("tab-bar-collapsed-indicator")).toHaveStyle({
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: lightTheme.colors.tabActiveBackground,
      });
    });

    it("edges the screen's button more heavily than the bar", async () => {
      await renderMinimised();

      expect(screen.getByTestId("plan-continue")).toHaveStyle({
        borderColor: lightTheme.colors.borderStrong,
      });
    });

    describe("once the gathered tab is tapped", () => {
      it("opens the tabs back out, to be pressed again", async () => {
        await renderMinimised();

        await fireEvent.press(screen.getByTestId("tab-bar-collapsed"));
        await fireEvent.press(screen.getByTestId("tab-home"));

        expect(screen.getByTestId("tab-bar-collapsed")).toHaveProp("pointerEvents", "none");
        expect(mockNavigate).toHaveBeenCalledWith("home-key");
      });

      it("goes nowhere itself", async () => {
        await renderMinimised();

        await fireEvent.press(screen.getByTestId("tab-bar-collapsed"));

        expect(mockNavigate).not.toHaveBeenCalled();
      });

      it("keeps the screen's button, raised above the tabs, doing what it does", async () => {
        const onPress = jest.fn();
        await renderMinimised(onPress);

        await fireEvent.press(screen.getByTestId("tab-bar-collapsed"));
        await fireEvent.press(screen.getByTestId("plan-continue"));

        expect(screen.getByText("Continue Day 2")).toBeOnTheScreen();
        expect(onPress).toHaveBeenCalledTimes(1);
      });

      it("gathers again when the screen next asks", async () => {
        function TogglingScreen({ asking }: { asking: boolean }) {
          useTabBarAccessory(
            { label: "Continue Day 2", testID: "plan-continue", onPress: () => undefined },
            asking,
          );
          return null;
        }
        const ui = (asking: boolean) => (
          <TabBarAccessoryProvider>
            <TogglingScreen asking={asking} />
            <TabBar {...makeProps(1)} />
          </TabBarAccessoryProvider>
        );
        const { rerender } = await render(ui(true));

        await fireEvent.press(screen.getByTestId("tab-bar-collapsed"));
        await rerender(ui(false));
        await rerender(ui(true));

        expect(screen.getByTestId("tab-bar-collapsed")).toHaveProp("pointerEvents", "auto");
      });
    });

    it("shows no button, and the tabs as usual, while no screen asks", async () => {
      await render(
        <TabBarAccessoryProvider>
          <TabBar {...makeProps(1)} />
        </TabBarAccessoryProvider>,
      );

      expect(screen.queryByText("Continue Day 2")).toBeNull();
      expect(screen.getByTestId("tab-bar-collapsed")).toHaveProp("pointerEvents", "none");
    });
  });

  describe("with a banner above the tabs", () => {
    function BannerHost({ shown }: { shown: boolean }) {
      useTabBarBanner(shown ? <SFProBody testID="a-banner">Creating your plan</SFProBody> : null);
      return null;
    }

    function AskingScreen() {
      useTabBarAccessory(
        { label: "Continue Day 2", testID: "plan-continue", onPress: () => undefined },
        true,
      );
      return null;
    }

    async function renderWithBanner(options: { shown?: boolean; asking?: boolean } = {}) {
      return render(
        <TabBarAccessoryProvider>
          <TabBarBannerProvider>
            <BannerHost shown={options.shown ?? true} />
            {options.asking && <AskingScreen />}
            <TabBar {...makeProps(1)} />
          </TabBarBannerProvider>
        </TabBarAccessoryProvider>,
      );
    }

    it("shows the banner above the tabs, the bar's full width", async () => {
      await renderWithBanner();

      expect(screen.getByTestId("a-banner")).toBeOnTheScreen();
      expect(screen.getByTestId("tab-bar-banner")).toHaveStyle({
        left: 0,
        right: 0,
        height: CAPSULE_HEIGHT,
      });
    });

    it("slides out from behind the tabs, not over them: drawn beneath the tabs' capsule", async () => {
      await renderWithBanner();

      // Found in the order they're drawn.
      const drawn = screen
        .getAllByTestId(/^tab-bar-(banner|capsule)$/)
        .map((element) => (element.props as { testID: string }).testID);
      expect(drawn).toEqual(["tab-bar-banner", "tab-bar-capsule"]);
    });

    it("shrinks the floating button to the bar's height beside the open tabs", async () => {
      await renderWithBanner();

      expect(screen.getByTestId("tab-bar-fab-slot")).toHaveStyle({
        transform: [{ translateY: 0 }, { scale: CAPSULE_HEIGHT / FAB_SIZE }],
      });
    });

    it("leaves the floating button full size while no banner shows", async () => {
      await renderWithBanner({ shown: false });

      expect(screen.queryByTestId("a-banner")).toBeNull();
      expect(screen.getByTestId("tab-bar-fab-slot")).toHaveStyle({
        transform: [{ translateY: 0 }, { scale: 1 }],
      });
    });

    it("steps aside while a screen's own button is raised above the tabs", async () => {
      await renderWithBanner({ asking: true });

      await fireEvent.press(screen.getByTestId("tab-bar-collapsed"));

      expect(screen.getByTestId("tab-bar-banner")).toHaveProp("pointerEvents", "none");
    });

    it("sits above the gathered tabs and a screen's button beside them", async () => {
      await renderWithBanner({ asking: true });

      expect(screen.getByTestId("a-banner")).toBeOnTheScreen();
      expect(screen.getByTestId("tab-bar-banner")).toHaveProp("pointerEvents", "box-none");
      expect(screen.getByTestId("plan-continue")).toBeOnTheScreen();
    });
  });

  it("is nearly solid beneath the bar, never fully opaque", async () => {
    await render(<TabBar {...makeProps(0)} />);

    const tint = screen.getByTestId("tab-bar-tint", { includeHiddenElements: true });
    expect(Math.max(...stopOpacities(tint))).toBeCloseTo(0.98, 2);
  });

  describe("on a screen that has no use for the floating button", () => {
    function FablessScreen({ asking }: { asking: boolean }) {
      useHideTabBarFab(true);
      useTabBarAccessory(
        { label: "Continue Day 2", testID: "plan-continue", onPress: () => undefined },
        asking,
      );
      return null;
    }

    async function renderFabless(asking = true) {
      return render(
        <TabBarAccessoryProvider>
          <FablessScreen asking={asking} />
          <TabBar {...makeProps(1)} />
        </TabBarAccessoryProvider>,
      );
    }

    it("sends the floating button away — out of reach of touch and VoiceOver as it goes", async () => {
      await renderFabless(false);

      expect(screen.queryByTestId("tab-bar-fab")).toBeNull();
      expect(screen.getByTestId("tab-bar-fab-slot", { includeHiddenElements: true })).toHaveProp(
        "pointerEvents",
        "none",
      );
    });

    it("leaves the tabs as they are", async () => {
      await renderFabless(false);

      expect(screen.getByTestId("tab-home")).toBeOnTheScreen();
    });

    it("lets the tabs take its room: the bar's full width", async () => {
      await renderFabless(false);

      expect(screen.getByTestId("tab-bar-capsule")).toHaveStyle({ marginRight: 0 });
    });
  });

  describe("on a page that runs to the screen's foot", () => {
    function BarlessScreen() {
      useHideTabBar(true);
      return null;
    }

    it("takes touches while no screen asks it away", async () => {
      await render(
        <TabBarAccessoryProvider>
          <TabBar {...makeProps(0)} />
        </TabBarAccessoryProvider>,
      );

      expect(screen.getByTestId("tab-bar")).toHaveStyle({ pointerEvents: "box-none" });
    });

    it("steps away while a screen asks, as it does when the tabs are covered", async () => {
      await render(
        <TabBarAccessoryProvider>
          <BarlessScreen />
          <TabBar {...makeProps(0)} />
        </TabBarAccessoryProvider>,
      );

      expect(screen.getByTestId("tab-bar")).toHaveStyle({ pointerEvents: "none" });
    });

    /** What the tab bar reads: whether a page has asked it away. */
    function HiddenProbe() {
      return <View testID="bar-asked-away" accessibilityLabel={String(useTabBarHidden())} />;
    }

    it("isn't asked away by a screen not yet in view", async () => {
      jest.mocked(useIsFocused).mockReturnValue(false);
      await render(
        <TabBarAccessoryProvider>
          <BarlessScreen />
          <HiddenProbe />
        </TabBarAccessoryProvider>,
      );

      expect(screen.getByTestId("bar-asked-away")).toHaveAccessibleName("false");
    });

    it("is asked away already by a screen laid under a sheet, so it's gone when that's revealed", async () => {
      jest.mocked(useIsFocused).mockReturnValue(false);
      function LaidUnderScreen() {
        useHideTabBar(true, { evenUnseen: true });
        return null;
      }
      await render(
        <TabBarAccessoryProvider>
          <LaidUnderScreen />
          <HiddenProbe />
        </TabBarAccessoryProvider>,
      );

      expect(screen.getByTestId("bar-asked-away")).toHaveAccessibleName("true");
    });
  });
});
