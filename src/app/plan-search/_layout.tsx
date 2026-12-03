import { Stack } from "expo-router";

import { statusBarLayout } from "@/features/status-bar";
import { opensAtItsFinish } from "@/entities/plan";
import { OVERVIEW_SCREEN_IN } from "@/entities/tabs";
import { headerEntranceLayout } from "@/ui/header-entrance/HeaderEntranceScope";

/**
 * Plans' search is a full-screen modal with its own stack: a plan found opens
 * on top of the results — and the Settings pages its More menu leads to on
 * top of it — so Back returns to the search, as iOS's does.
 */
export const unstable_settings = { anchor: "index" };

export default function PlanSearchLayout() {
  // A full-screen modal covers the app's status bar, so its stack draws its own (ADR 0032).
  return (
    <Stack
      screenOptions={{ headerShown: false }}
      screenLayout={headerEntranceLayout}
      layout={statusBarLayout}
    >
      {/* A finished plan's overview, put under Plan complete once it's up, arrives without its push. */}
      <Stack.Screen
        name={OVERVIEW_SCREEN_IN["plan-search"]}
        options={({ route }) => ({
          animation: opensAtItsFinish(route.params) ? "none" : "default",
        })}
      />
    </Stack>
  );
}
