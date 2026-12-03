import { Stack } from "expo-router";

import { opensAtItsFinish } from "@/entities/plan";
import { OVERVIEW_SCREEN_IN } from "@/entities/tabs";
import { headerEntranceLayout } from "@/ui/header-entrance/HeaderEntranceScope";

/**
 * The stack's first page, put underneath whatever a deep link (or a link with
 * `withAnchor`) opens here — so Back always leads to it. The tab bar puts it
 * back for any other link (`stackRootReset`).
 */
export const unstable_settings = { anchor: "index" };

export default function PlansLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }} screenLayout={headerEntranceLayout}>
      {/* A finished plan's overview, put under Plan complete once it's up, arrives without its push. */}
      <Stack.Screen
        name={OVERVIEW_SCREEN_IN.plans}
        options={({ route }) => ({
          animation: opensAtItsFinish(route.params) ? "none" : "default",
        })}
      />
    </Stack>
  );
}
