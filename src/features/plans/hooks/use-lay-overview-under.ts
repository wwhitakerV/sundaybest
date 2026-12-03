import { useNavigation } from "expo-router";
import { CommonActions, type NavigationState } from "expo-router/react-navigation";
import { useEffect } from "react";

import { OPEN_FINISH_PARAM, parsePlanParams, type ReopenedFrom } from "@/entities/plan";
import { OVERVIEW_SCREEN_IN } from "@/entities/tabs";

type TransitionEnd = (event: { data?: { closing?: boolean } | undefined }) => void;
type Listens = { addListener: (type: "transitionEnd", listener: TransitionEnd) => () => void };

/** What's asked of navigation here: Plan complete's page, the study's route above it, a dispatch. */
type Navigation = Listens & {
  getParent: () => (Listens & { getState: () => NavigationState }) | undefined;
  dispatch: (action: ReturnType<typeof CommonActions.reset> & { target: string }) => void;
};

type Route = NavigationState["routes"][number];

/** A route's own navigator's state, whole, if it's been opened. */
function stateOf(route: Route | undefined): NavigationState | undefined {
  const state = route?.state;
  return state && state.stale === false ? state : undefined;
}

/** The stack a done plan was reopened from, in the app's top stack: Plans' own, or its search's. */
function stackOf(top: NavigationState, from: ReopenedFrom): NavigationState | undefined {
  if (from === "plan-search") return stateOf(top.routes.find(({ name }) => name === "plan-search"));
  const tabs = stateOf(top.routes.find(({ name }) => name === "(tabs)"));
  return stateOf(tabs?.routes.find(({ name }) => name === "plans"));
}

/**
 * A Plan complete reopened from a list (`reopenedFrom`) lays its plan's
 * overview in the stack it was opened from, under itself, once it's fully up
 * — it rises over full screen, so the page under it stays live. Laid with no
 * animation (`OPEN_FINISH_PARAM`), and by a reset of that stack, never a
 * push, which would bring the stack forward and close Plan complete: so its
 * close lands on the overview, already there. Once only; nothing for a plan
 * finished in its study.
 */
export function useLayOverviewUnder(planId: string, from: ReopenedFrom | null): void {
  const navigation: Navigation = useNavigation();
  useEffect(() => {
    const study = navigation.getParent();
    if (!from || !study) return;
    // Told it's up by the study's sheet or by Plan complete's own page, whichever says first.
    const up: TransitionEnd = (event) => {
      if (event.data?.closing !== false) return;
      stop();
      const stack = stackOf(study.getState(), from);
      if (!stack) return;
      const overview = {
        name: OVERVIEW_SCREEN_IN[from],
        params: { planId, ...OPEN_FINISH_PARAM },
      };
      // Already there (laid before, Plan complete shown again): never a second.
      const top = stack.routes.at(-1);
      if (top?.name === overview.name && parsePlanParams(top.params)?.planId === planId) {
        return;
      }
      navigation.dispatch({
        ...CommonActions.reset({
          ...stack,
          index: stack.routes.length,
          routes: [...stack.routes, overview],
        }),
        target: stack.key,
      });
    };
    const offs = [
      study.addListener("transitionEnd", up),
      navigation.addListener("transitionEnd", up),
    ];
    const stop = () => offs.forEach((off) => off());
    return stop;
  }, [navigation, planId, from]);
}
