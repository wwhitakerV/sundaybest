import { useEffect, useMemo, useState, type ReactNode } from "react";
import { hideAsync, preventAutoHideAsync, setOptions } from "expo-splash-screen";
import { QueryClientProvider } from "@tanstack/react-query";

import { ApiProvider } from "@/core/api/ApiProvider";
import { initializePinning } from "@/core/api/pinning/pinning";
import { createQueryClient } from "@/core/api/query-client";
import { env } from "@/core/config/env";
import { registerStartOver } from "@/core/dev-menu/start-over";
import { useAppFonts } from "@/core/fonts/use-app-fonts";
import { AppStoreProvider } from "@/core/store/AppStoreProvider";
import { LaunchSplashCoordinator } from "./LaunchSplashCoordinator";
import { LaunchWarmup } from "./LaunchWarmup";
import { LegacyPreferencesBridge } from "./LegacyPreferencesBridge";
import { OfflineCacheHydrator, type OfflineCacheHydratorProps } from "./OfflineCacheHydrator";
import { OfflineSyncProvider } from "./OfflineSyncProvider";
import { ServerPreferences } from "./ServerPreferences";

// The native splash is the only visible launch state. React renders behind it
// until LaunchSplashCoordinator confirms the initial destination/data are ready.
void preventAutoHideAsync();
setOptions({ duration: 260, fade: true });

export type AppProvidersProps = {
  children: ReactNode;
  /** Hidden behind the native splash while fonts/security are loading. */
  fallback?: ReactNode;
  /** The device cache, already read: tests pass one so the tree mounts on the first frame. */
  offlineCache?: OfflineCacheHydratorProps["preloaded"];
  /**
   * The launch's warm-up (`LaunchWarmup`), on unless told otherwise: tests of
   * one page turn it off, so each states only the requests that page makes.
   */
  warmup?: boolean;
};

/** Single place every app-wide provider gets mounted. */
export function AppProviders({
  children,
  fallback = null,
  offlineCache,
  warmup = true,
}: AppProvidersProps) {
  const queryClient = useMemo(() => createQueryClient(), []);
  const { loaded, error } = useAppFonts();
  const fontsReady = loaded || error !== null;
  // Development builds: "Start over as a new reader", in the developer menu (ADR 0035).
  useEffect(registerStartOver, []);

  if (!fontsReady) return fallback;

  return (
    <NativeSecurityBootstrap fallback={fallback}>
      <QueryClientProvider client={queryClient}>
        <OfflineCacheHydrator {...(offlineCache && { preloaded: offlineCache })}>
          <ApiProvider>
            <OfflineSyncProvider>
              <ServerPreferences>
                <AppStoreProvider>
                  <LegacyPreferencesBridge />
                  {warmup && <LaunchWarmup />}
                  <LaunchSplashCoordinator>{children}</LaunchSplashCoordinator>
                </AppStoreProvider>
              </ServerPreferences>
            </OfflineSyncProvider>
          </ApiProvider>
        </OfflineCacheHydrator>
      </QueryClientProvider>
    </NativeSecurityBootstrap>
  );
}

type SecurityState =
  { status: "checking" } | { status: "ready" } | { status: "failed"; error: Error };

/**
 * Activates native transport security before any API provider is mounted.
 * Development intentionally skips pinning; preview/production fail closed.
 */
function NativeSecurityBootstrap({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
}) {
  const [state, setState] = useState<SecurityState>(() =>
    env.variant === "development" ? { status: "ready" } : { status: "checking" },
  );

  useEffect(() => {
    if (env.variant === "development") return;

    let active = true;
    void initializePinning(env.variant, env.apiUrl)
      .then(() => {
        if (active) setState({ status: "ready" });
      })
      .catch(async (cause: unknown) => {
        // The coordinator is intentionally not mounted until security is ready,
        // so a startup failure would otherwise leave the native splash covering
        // Expo Router's error boundary forever. Hide it before surfacing the
        // render error.
        await hideAsync().catch(() => undefined);
        if (!active) return;
        setState({
          status: "failed",
          error: cause instanceof Error ? cause : new Error("Native security startup failed"),
        });
      });

    return () => {
      active = false;
    };
  }, []);

  if (state.status === "failed") throw state.error;
  if (state.status !== "ready") return fallback;
  return children;
}
