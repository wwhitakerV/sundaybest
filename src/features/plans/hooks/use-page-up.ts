import { useNavigation } from "expo-router";
import { useEffect, useState } from "react";

type TransitionEnd = (event: { data?: { closing?: boolean } | undefined }) => void;
type Listens = { addListener: (type: "transitionEnd", listener: TransitionEnd) => () => void };

/** What's asked of navigation here: this page, and the sheet it may be in. */
type Navigation = Listens & { getParent: () => Listens | undefined };

/**
 * Whether this page has fully come in: told by the sheet it's in, once that's
 * up, or by the page itself, pushed inside it — whichever says first. Stays
 * up once it is.
 */
export function usePageUp(): boolean {
  const navigation: Navigation = useNavigation();
  const [up, setUp] = useState(false);
  useEffect(() => {
    const ended: TransitionEnd = (event) => {
      if (event.data?.closing === false) setUp(true);
    };
    const offs = [navigation.addListener("transitionEnd", ended)];
    const sheet = navigation.getParent();
    if (sheet) offs.push(sheet.addListener("transitionEnd", ended));
    return () => offs.forEach((off) => off());
  }, [navigation]);
  return up;
}
