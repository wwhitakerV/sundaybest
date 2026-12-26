import type { SermonPreview } from "../data/search-sermons";
import type { PlanLength } from "@/types/domain";

/** A sermon to make a plan from: the one tapped, or the one a link points to. */
export type CheckedLink = { sermonId: string; sermon: SermonPreview };

/** A link in the field: nothing asked yet, none to paste, being looked up, or why it can't be used. */
export type LinkStatus =
  | { status: "idle" }
  | { status: "nothingToPaste" }
  | { status: "checking"; check: number }
  | {
      status: "failed";
      message: string;
      /** The link may well be fine (no connection): asking again could work. */
      canRetry: boolean;
    };

type Shared = {
  /** New Plan's one field: words to search, or a link (`looksLikeLink`), never stored as which. */
  query: string;
  days: PlanLength;
  quickCheck: boolean;
};

/**
 * Where New Plan is: finding a sermon (browsing, searching, or pasting its
 * link, all in one field), or on the sermon's own page. Tapping a sermon
 * opens its page: that page is the confirmation, and Back undoes it.
 */
export type NewPlanState =
  | ({ step: "find"; link: LinkStatus } & Shared)
  | ({ step: "preview"; checked: CheckedLink } & Shared);

/** A link's answers name the look-up they're for, so one that comes late changes nothing. */
export type NewPlanEvent =
  | { type: "queryChanged"; query: string }
  | { type: "sermonOpened"; checked: CheckedLink }
  | { type: "pasteFoundNoLink" }
  | { type: "browsed" }
  | { type: "linkChecking"; check: number }
  | { type: "linkRejected"; check: number; message: string; canRetry: boolean }
  | { type: "linkAccepted"; check: number; checked: CheckedLink }
  | { type: "back" }
  | { type: "daysPicked"; days: PlanLength }
  | { type: "quickCheckSet"; quickCheck: boolean };

const IDLE: LinkStatus = { status: "idle" };

/** A fresh start: an empty field, and the reader's plan defaults. */
export function initialNewPlanState(defaults: {
  days: PlanLength;
  quickCheck: boolean;
}): NewPlanState {
  return { step: "find", query: "", link: IDLE, ...defaults };
}

/** Whether this look-up's answer is still the one waited for. */
function isAwaiting(state: NewPlanState, check: number): boolean {
  return state.step === "find" && state.link.status === "checking" && state.link.check === check;
}

/** New Plan's legal moves. Anything not possible from where it is changes nothing. */
export function newPlanReducer(state: NewPlanState, event: NewPlanEvent): NewPlanState {
  const { query, days, quickCheck } = state;

  switch (event.type) {
    case "queryChanged":
      return state.step === "find" ? { ...state, query: event.query, link: IDLE } : state;
    case "sermonOpened":
      return state.step === "find"
        ? { step: "preview", checked: event.checked, query, days, quickCheck }
        : state;
    case "pasteFoundNoLink":
      return state.step === "find" ? { ...state, link: { status: "nothingToPaste" } } : state;
    case "browsed":
      // Back to the sermons: how to copy a link has been said. A link in the field keeps its say.
      return state.step === "find" && state.link.status === "nothingToPaste"
        ? { ...state, link: IDLE }
        : state;
    case "linkChecking":
      return state.step === "find"
        ? { ...state, link: { status: "checking", check: event.check } }
        : state;
    case "linkRejected":
      return state.step === "find" && isAwaiting(state, event.check)
        ? {
            ...state,
            link: { status: "failed", message: event.message, canRetry: event.canRetry },
          }
        : state;
    case "linkAccepted":
      return isAwaiting(state, event.check)
        ? { step: "preview", checked: event.checked, query, days, quickCheck }
        : state;
    case "back":
      return state.step === "preview"
        ? { step: "find", link: IDLE, query, days, quickCheck }
        : state;
    case "daysPicked":
      return state.step === "preview" ? { ...state, days: event.days } : state;
    case "quickCheckSet":
      return state.step === "preview" ? { ...state, quickCheck: event.quickCheck } : state;
  }
}

/** The step's place in `NEW_PLAN_STEPS`. */
export function getNewPlanStepIndex(state: NewPlanState): 0 | 1 {
  return state.step === "find" ? 0 : 1;
}
