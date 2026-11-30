import { render, screen, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { Text } from "react-native";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";

import { AppProviders } from "@/core/providers/AppProviders";
import { API_URL } from "@tests/factories/api";
import { aPlan } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";

jest.mock("expo-font", () => ({
  useFonts: jest.fn(),
}));

jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn().mockResolvedValue(true),
  hideAsync: jest.fn().mockResolvedValue(undefined),
  setOptions: jest.fn(),
}));

const mockUseFonts = jest.mocked(useFonts);
const mockHideAsync = jest.mocked(SplashScreen.hideAsync);

// A plain stand-in, not the real LoadingScreen — this file tests AppProviders'
// own fallback-vs-children logic in isolation. LoadingScreen has its own test.
const fallback = <Text>loading</Text>;

describe("AppProviders", () => {
  it("renders children once fonts have loaded", async () => {
    mockUseFonts.mockReturnValue([true, null]);

    await render(
      <AppProviders fallback={fallback} offlineCache={[]}>
        <Text>ready</Text>
      </AppProviders>,
    );

    expect(screen.getByText("ready")).toBeVisible();
  });

  it("renders the fallback instead of children while fonts are still loading", async () => {
    mockUseFonts.mockReturnValue([false, null]);

    await render(
      <AppProviders fallback={fallback}>
        <Text>ready</Text>
      </AppProviders>,
    );

    expect(screen.queryByText("ready")).toBeNull();
    expect(screen.getByText("loading")).toBeVisible();
  });

  it("does not hide the splash screen while fonts are still loading", async () => {
    mockUseFonts.mockReturnValue([false, null]);

    await render(
      <AppProviders fallback={fallback}>
        <Text>ready</Text>
      </AppProviders>,
    );

    expect(mockHideAsync).not.toHaveBeenCalled();
  });

  /**
   * A font that fails to load must not hold the app back — it renders anyway
   * rather than trapping the user behind a permanent loading screen. (Hiding
   * the splash is `LaunchSplashCoordinator`'s job, once launch data is in.)
   */
  it("renders children even if a font failed to load", async () => {
    mockUseFonts.mockReturnValue([false, new Error("font file missing")]);

    await render(
      <AppProviders fallback={fallback} offlineCache={[]}>
        <Text>ready</Text>
      </AppProviders>,
    );

    expect(screen.getByText("ready")).toBeVisible();
  });

  it("warms the cache at launch, before any page asks (LaunchWarmup)", async () => {
    mockUseFonts.mockReturnValue([true, null]);
    servePlans([aPlan({ seed: 1 })]);
    let wordAsked = 0;
    server.use(
      http.get(`${API_URL}/v1/me/word`, () => {
        wordAsked += 1;
        return HttpResponse.json({ translation: "ESV", passages: [] });
      }),
      http.get(`${API_URL}/v1/me/week`, () => new Promise<never>(() => {})),
      http.get(`${API_URL}/v1/me/reflections`, () => HttpResponse.json({ prompts: [] })),
      http.get(`${API_URL}/v1/me/quick-checks`, () => HttpResponse.json({ quickChecks: [] })),
    );

    await render(
      <AppProviders fallback={fallback} offlineCache={[]}>
        <Text>ready</Text>
      </AppProviders>,
    );

    await waitFor(() => expect(wordAsked).toBeGreaterThan(0));
  });
});
