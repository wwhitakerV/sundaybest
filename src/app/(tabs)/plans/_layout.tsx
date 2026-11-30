import { Stack } from "expo-router";

import { opensAtItsFinish } from "@/entities/plan";
import { headerEntranceLayout } from "@/ui/header-entrance/HeaderEntranceScope";

/**
 * The stack's first page, put underneath whatever a deep link (or a link with
 * `withAnchor`) opens here — so Back always leads to it. The tab bar puts it
 * back for any other link (`stackRootReset`).
 */
export const unstable_settings = { anchor: "index" };

/** A plan's overview: its own folder (`[planId]/index.tsx`), so that's its screen's name. */
export const OVERVIEW_SCREEN = "[planId]/index";

export default function PlansLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }} screenLayout={headerEntranceLayout}>
      {/* A finished plan's overview, slipped in under Plan complete, arrives without its push. */}
      <Stack.Screen
        name={OVERVIEW_SCREEN}
        options={({ route }) => ({
          animation: opensAtItsFinish(route.params) ? "none" : "default",
        })}
      />
    </Stack>
  );
}
