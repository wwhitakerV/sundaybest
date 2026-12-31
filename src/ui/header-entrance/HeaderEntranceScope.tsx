import { useContext, useState, type ReactNode } from "react";

import { usePageUpOf, type PageNavigation } from "@/hooks/use-page-up";

import {
  HeaderArrivalContext,
  HeaderEntranceContext,
  type HeaderEntrance,
} from "./header-entrance";

export type HeaderEntranceScopeProps = {
  /** The screen's route key, as a navigator's `screenLayout` receives it. */
  routeKey: string;
  /**
   * Made as it was arrived at (opened on top): its buttons' first entrance is
   * that arrival's, so the report of it — which can come late — never brings
   * them in a second time, unless it says they're simply there.
   */
  arrivedOnMount?: boolean;
  /** Its page slides up into view (the first of a stack opened on top): its buttons wait for it. */
  slidesUp?: boolean;
  /** That page has finished arriving. */
  up?: boolean;
  children: ReactNode;
};

type Tracked = HeaderEntrance & { seen: number | undefined };

/**
 * Wraps one screen (a navigator's `screenLayout`) and decides how its header
 * buttons come in. New buttons start their entrance by default; each time
 * `HeaderArrivalProvider` reports an arrival at this screen, they come in
 * afresh — animated, or just there for a switch between tab roots. That
 * report lands before the screen is drawn, inside the entrance's opening
 * delay, so a cancelled entrance never shows. Arrivals elsewhere leave it be.
 * A page that slides up keeps its buttons waiting until it's up, so their
 * entrance plays where it's seen, not on the way.
 */
export function HeaderEntranceScope({
  routeKey,
  arrivedOnMount = false,
  slidesUp = false,
  up = true,
  children,
}: HeaderEntranceScopeProps) {
  const arrival = useContext(HeaderArrivalContext);
  const [tracked, setTracked] = useState<Tracked>({ seen: undefined, arrivals: 0, animate: true });
  // A new arrival here: adjusted during render, React's way of updating
  // state from what came before.
  if (arrival.routeKey === routeKey && arrival.count !== tracked.seen) {
    // Its first, told after its buttons began coming in as it appeared: that entrance was it.
    const alreadyIn = arrivedOnMount && tracked.seen === undefined && arrival.animate;
    setTracked(
      alreadyIn
        ? { ...tracked, seen: arrival.count }
        : { seen: arrival.count, arrivals: tracked.arrivals + 1, animate: arrival.animate },
    );
  }

  return (
    <HeaderEntranceContext.Provider
      value={{
        arrivals: tracked.arrivals,
        animate: tracked.animate,
        waiting: slidesUp && !up && tracked.animate,
      }}
    >
      {children}
    </HeaderEntranceContext.Provider>
  );
}

/** A navigator's `screenLayout` that puts each of its screens in a `HeaderEntranceScope`. */
export function headerEntranceLayout({
  route,
  navigation,
  children,
}: {
  route: { key: string };
  navigation: ScreenNavigation;
  children: ReactNode;
}) {
  return (
    <ArrivedOnMount navigation={navigation} routeKey={route.key}>
      {children}
    </ArrivedOnMount>
  );
}

/** What's asked of a screen's navigation here. */
type ScreenNavigation = PageNavigation & {
  isFocused: () => boolean;
  getState: () => { routes: readonly unknown[] };
};

/** The longest a slide-up page's buttons wait for it to say it's up. */
const UP_AT_MOST = 700;

/**
 * Whether its screen was in focus as it was made — opened on top — read once,
 * as it's made; and whether it slides up into view: opened on top as the
 * first page of its own stack, inside another (New Plan, the Study, Plan
 * complete), not pushed within one.
 */
function ArrivedOnMount({
  navigation,
  routeKey,
  children,
}: {
  navigation: ScreenNavigation;
  routeKey: string;
  children: ReactNode;
}) {
  const [arrived] = useState(() => navigation.isFocused());
  const [slidesUp] = useState(
    () =>
      arrived && navigation.getState().routes.length === 1 && navigation.getParent() !== undefined,
  );
  const up = usePageUpOf(navigation, { atMost: UP_AT_MOST });
  return (
    <HeaderEntranceScope routeKey={routeKey} arrivedOnMount={arrived} slidesUp={slidesUp} up={up}>
      {children}
    </HeaderEntranceScope>
  );
}
