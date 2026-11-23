import { Stack } from "expo-router";

import { headerEntranceLayout } from "@/ui/header-entrance/HeaderEntranceScope";

/**
 * The stack's first page, put underneath whatever a deep link (or a link with
 * `withAnchor`) opens here — so Back always leads to it. The tab bar puts it
 * back for any other link (`stackRootReset`).
 */
export const unstable_settings = { anchor: "index" };

/** Home's own stack, so Plan Detail opens from Home's plan card in Home's tab, as iOS's do. */
export default function HomeLayout() {
  return <Stack screenOptions={{ headerShown: false }} screenLayout={headerEntranceLayout} />;
}
