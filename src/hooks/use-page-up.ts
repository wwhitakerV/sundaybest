import { useNavigation } from "expo-router";
import { useEffect, useState } from "react";

type TransitionEnd = (event: { data?: { closing?: boolean } | undefined }) => void;
type Listens = { addListener: (type: "transitionEnd", listener: TransitionEnd) => () => void };

/** What's asked of navigation here: this page, and the sheet it may be in. */
export type PageNavigation = Listens & { getParent: () => Listens | undefined };

/**
 * Whether this page has fully come in: told by the sheet it's in, once that's
 * up, or by the page itself, pushed inside it — whichever says first. Stays
 * up once it is. With `atMost`, it's up by then anyway, so what waits on it
 * never waits for good (a transition that's never told, Reduce Motion).
 */
export function usePageUp(options: { atMost?: number } = {}): boolean {
  const navigation: PageNavigation = useNavigation();
  return usePageUpOf(navigation, options);
}

/** `usePageUp`, for a page whose navigation is in hand (a navigator's `screenLayout`). */
export function usePageUpOf(
  navigation: PageNavigation,
  { atMost }: { atMost?: number } = {},
): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const ended: TransitionEnd = (event) => {
      if (event.data?.closing === false) setUp(true);
    };
    const offs = [navigation.addListener("transitionEnd", ended)];
    const sheet = navigation.getParent();
    if (sheet) offs.push(sheet.addListener("transitionEnd", ended));
    const timer = atMost === undefined ? null : setTimeout(() => setUp(true), atMost);
    return () => {
      offs.forEach((off) => off());
      if (timer) clearTimeout(timer);
    };
  }, [navigation, atMost]);
  return up;
}
