import { useEffect, useReducer, useRef, useState } from "react";
import { Keyboard } from "react-native";

import type { PlanLength } from "@/types/domain";
import { useModalSession } from "@/hooks/use-modal-session";
import { readClipboardText } from "@/core/clipboard/read-clipboard-text";
import { useClipboardHasSomething } from "@/core/clipboard/use-clipboard-has-something";
import { useCreatePlanMutation, useResolveSermonMutation } from "@/core/api/plan-queries";
import { useUserSettingsQuery } from "@/core/api/reader-queries";
import { isApiError } from "@/core/api/api-error";
import { announce } from "@/core/accessibility/announce";
import { errorFeedback, selectionFeedback, tapFeedback } from "@/core/haptics/haptics";
import { lookUpSermon } from "../data/look-up-sermon";
import type { SermonSearchResult } from "../data/search-sermons";
import {
  getNewPlanStepIndex,
  initialNewPlanState,
  newPlanReducer,
  type CheckedLink,
} from "../logic/new-plan-flow";
import {
  checkSermonLink,
  isLinkArrival,
  looksLikeLink,
  NO_LINK_TO_PASTE,
} from "../logic/sermon-link";
import { useNewPlanLanding } from "./use-new-plan-landing";
import { useSermonSearch } from "./use-sermon-search";

/** The app's own screens New Plan opens straight over, in one movement — and leaves with. */
const OPENED_OVER = ["study", "generation"] as const;

/**
 * New Plan backed by the real SundayBest API: one field that searches or
 * takes a link, the gallery before anything's typed, the sermon's own page a
 * tap away, then one server-side generation job. Asking for the plan closes New Plan at
 * once; the generation bar above the tabs follows the build from there.
 */
export function useNewPlanFlow() {
  // Opened over a finished study (Plan complete's Add a sermon) or the generation sheet
  // (Choose another), leaving takes that with it, in the one slide down.
  const session = useModalSession({ alsoLeaving: OPENED_OVER });
  const settingsQuery = useUserSettingsQuery();
  const resolveSermon = useResolveSermonMutation();
  const createPlan = useCreatePlanMutation();

  const defaults = settingsQuery.data?.settings;
  const [state, dispatch] = useReducer(
    newPlanReducer,
    {
      days: defaults?.defaultPlanLength ?? 5,
      quickCheck: defaults?.quickCheckByDefault ?? true,
    },
    initialNewPlanState,
  );

  const landing = useNewPlanLanding();
  // Paste is offered only while something's copied to paste.
  const canPaste = useClipboardHasSomething();
  // A link is checked, never searched.
  const isLink = looksLikeLink(state.query);
  // Still on behind the sermon's page, so what it found is there on the way out and back.
  const search = useSermonSearch(state.query, !isLink);

  // The preview stays drawn while it fades out after Back; a fresh start clears it.
  const [shownChecked, setShownChecked] = useState<CheckedLink | null>(null);
  if (state.step === "preview" && state.checked !== shownChecked) {
    setShownChecked(state.checked);
  }

  const stepIndex = getNewPlanStepIndex(state);

  // Counts what the reader does with the field: typing, checking, opening a sermon, leaving. A
  // look-up or a paste that comes back to a later count has been moved on from, and is dropped.
  const latest = useRef(0);
  const moveOn = () => (latest.current += 1);
  useEffect(() => () => void (latest.current += 1), []);
  // New Plan closes on the first press; one more on its way down makes no second plan.
  const asked = useRef(false);

  /** Looks a link up, then opens its sermon; an answer the field has moved on from is dropped. */
  async function checkLink(query: string) {
    const check = moveOn();
    const reject = (why: { message: string; canRetry: boolean }) => {
      if (check !== latest.current) return;
      dispatch({ type: "linkRejected", check, ...why });
      errorFeedback();
      announce(why.message);
    };

    dispatch({ type: "linkChecking", check });
    const result = checkSermonLink(query);
    if (!result.valid) {
      reject({ message: result.message, canRetry: false });
      return;
    }

    Keyboard.dismiss();
    try {
      const { sermon } = await resolveSermon.mutateAsync({ url: result.url });
      dispatch({
        type: "linkAccepted",
        check,
        checked: { sermonId: sermon.id, sermon: lookUpSermon(sermon) },
      });
    } catch (cause) {
      reject(explainResolveError(cause));
    }
  }

  /** A link that lands whole is checked at once; one typed by hand waits for the Search key. */
  function changeQuery(query: string) {
    moveOn();
    dispatch({ type: "queryChanged", query });
    if (isLinkArrival(state.query, query)) void checkLink(query);
  }

  /** Opens a sermon's page, from the gallery or a search, the keyboard put away. */
  function openSermon({ id, sermon }: SermonSearchResult) {
    if (state.step !== "find") return;
    moveOn();
    Keyboard.dismiss();
    tapFeedback();
    // A sermon found by searching keeps its search among the recent ones.
    landing.remember(state.query);
    dispatch({ type: "sermonOpened", checked: { sermonId: id, sermon } });
  }

  /**
   * Asks for the plan. Nothing waits on the server: the request carries on in
   * the query client after New Plan closes, and the generation bar shows it —
   * building, or failed to start, with a retry.
   */
  function createMyPlan() {
    if (state.step !== "preview" || asked.current) return;
    asked.current = true;
    tapFeedback();
    createPlan.mutate({
      sermonId: state.checked.sermonId,
      lengthDays: state.days,
      quickCheckEnabled: state.quickCheck,
    });
    session.exit();
  }

  return {
    state,
    stepIndex,
    shownChecked,
    link: state.step === "find" ? state.link : null,
    isLink,
    canPaste,
    landing,
    searchResults: search.results,
    searchStatus: search.status,
    submitSearch: () => {
      if (isLink) {
        // Already being looked up: one request is enough.
        if (state.step === "find" && state.link.status !== "checking") void checkLink(state.query);
        return;
      }
      search.submit();
      landing.remember(state.query);
    },
    changeQuery,
    retryLink: () => void checkLink(state.query),
    openSermon,
    paste: async () => {
      const since = latest.current;
      const copied = await readClipboardText();
      if (since !== latest.current) return;
      if (looksLikeLink(copied)) {
        changeQuery(copied);
        return;
      }
      // Nothing copied, or something that isn't a link: never searched for, just said.
      dispatch({ type: "pasteFoundNoLink" });
      errorFeedback();
      announce(`${[NO_LINK_TO_PASTE.title, ...NO_LINK_TO_PASTE.steps].join(". ")}.`);
    },
    browse: () => dispatch({ type: "browsed" }),
    leading: () => {
      if (state.step === "find") session.exit();
      else dispatch({ type: "back" });
    },
    createMyPlan,
    pickDays: (days: PlanLength) => {
      if (state.step === "preview" && days !== state.days) selectionFeedback();
      dispatch({ type: "daysPicked", days });
    },
    setQuickCheck: (quickCheck: boolean) => {
      if (state.step === "preview" && quickCheck !== state.quickCheck) selectionFeedback();
      dispatch({ type: "quickCheckSet", quickCheck });
    },
  };
}

/** Why a link couldn't be looked up, and whether asking again could work. */
function explainResolveError(cause: unknown): { message: string; canRetry: boolean } {
  const unsure = {
    message: "We couldn’t check that video. Try again in a moment.",
    canRetry: true,
  };
  if (!isApiError(cause)) return unsure;

  switch (cause.code) {
    case "SERMON_UNSUPPORTED":
      return { message: "For now, paste a YouTube sermon link.", canRetry: false };
    case "SERMON_UNAVAILABLE":
      return {
        message: "We couldn’t open that video. Make sure it’s public and try again.",
        canRetry: true,
      };
    default:
      return cause.kind === "network" || cause.kind === "timeout"
        ? {
            message: "We couldn’t reach the sermon right now. Check your connection and try again.",
            canRetry: true,
          }
        : unsure;
  }
}
