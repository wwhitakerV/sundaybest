import { useEffect, useRef, useState } from "react";
import { useSharedValue, type SharedValue } from "react-native-reanimated";

import { motion } from "@/theme";

/**
 * Whether a planet already open when it's shown is in view (0 or 1, for
 * `openEntrance`): nothing of it shows until it's `ready` (its look), it's
 * `known` whether motion is reduced, and nothing `held` it (its cross, never
 * shown without); then it's simply there, at full strength, never fading in.
 * If its look hasn't come by `enterWaitMs`, it comes in anyway, drawn as it
 * is, and says so (`onLate`) — so it's never left unseen.
 * Shown another open planet (`waitFor`) or made ready and then not, it
 * waits again. A
 * planet not already `open` (closed, or breaking open as it's watched) is
 * simply there.
 */
export function useOpenEntrance(input: {
  open: boolean;
  ready: boolean;
  known: boolean;
  onLate?: () => void;
  /** Which planet it is: shown another, it waits its own while, ready or not. */
  waitFor?: string;
  /** Waited for however long it takes: what it must never be shown without. */
  held?: boolean;
}): SharedValue<number> {
  const { open, ready, known, onLate, waitFor = "", held = false } = input;
  const shown = useSharedValue(open ? 0 : 1);
  const [late, setLate] = useState(false);
  // Made ready, shown again, or another planet shown: the next one waits its own while.
  const now = `${String(open)}|${String(ready)}|${waitFor}`;
  const [was, setWas] = useState(now);
  if (was !== now) {
    setWas(now);
    setLate(false);
  }
  // The latest word on what's missing, read as the wait ends: its wait isn't begun again for it.
  const said = useRef(onLate);
  useEffect(() => {
    said.current = onLate;
  }, [onLate]);
  // Held, it isn't coming in when the wait ends, so nothing's said to be late.
  const waiting = open && known && !ready && !late && !held;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setLate(true);
      said.current?.();
    }, motion.planObject.enterWaitMs);
    return () => clearTimeout(timer);
  }, [waiting]);

  const stage = !open ? "there" : (ready || late) && known && !held ? "entering" : "waiting";
  useEffect(() => {
    // Ready, it's simply there: no fade — its pieces are drawn live until their images come.
    shown.set(stage === "waiting" ? 0 : 1);
  }, [shown, stage]);
  return shown;
}
