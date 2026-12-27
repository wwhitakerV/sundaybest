import { act, fireEvent, render, screen, waitFor } from "@tests/helpers/render";
import { State } from "react-native-gesture-handler";
import { fireGestureHandler, getByGestureTestId } from "react-native-gesture-handler/jest-utils";
import type * as ExpoRouter from "expo-router";
import { useEffect } from "react";

import { aPlan } from "@tests/factories/api-plans";
import { delay, http, HttpResponse } from "msw";
import { API_URL } from "@tests/factories/api";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import { FilmOverlay } from "@/features/progress/components/film/FilmOverlay";
import { useFilmStage, type FilmStage } from "@/features/progress/hooks/use-film-stage";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useIsFocused: () => true,
}));
// Its motion simply there: it opens and closes at once.
jest.mock("@/core/accessibility/use-reduce-motion", () => ({
  useReduceMotion: () => true,
  useReduceMotionSetting: () => true,
}));

const onClose = jest.fn();
const onTabBarAway = jest.fn();
const PLAN = aPlan({ seed: 6, title: "Break the Cycle", lengthDays: 5 });
const PLACE = { x: 0, y: 200, width: 390, height: 360 };

/** The stage the film was given, kept for a test to read. */
const given: { stage: FilmStage | null } = { stage: null };

/** The film over Progress, as Progress holds it: its stage kept by Progress. */
function Film({ planId }: { planId: string }) {
  const stage = useFilmStage();
  useEffect(() => {
    given.stage = stage;
  });
  return (
    <FilmOverlay
      planId={planId}
      stage={stage}
      place={PLACE}
      onClose={onClose}
      onTabBarAway={onTabBarAway}
    />
  );
}

async function openFilm(planId = PLAN.id) {
  servePlans([PLAN]);
  await render(<Film planId={planId} />);
}

beforeEach(() => {
  onClose.mockClear();
});

describe("FilmOverlay", () => {
  it("opens on the plan's name, typed in under the planet", async () => {
    await openFilm();

    expect(
      await screen.findByLabelText("Break the Cycle", undefined, { timeout: 10000 }),
    ).toBeOnTheScreen();
  });

  it("centres the plan's name under the planet", async () => {
    await openFilm();

    expect(
      await screen.findByTestId("film-opening-title", undefined, { timeout: 10000 }),
    ).toHaveStyle({ justifyContent: "center" });
  });

  it("tells the story a line to a screen, each under its day's number and title", async () => {
    await openFilm();
    // Built ahead of its time, so hidden while the plan's name is still on screen.
    const first = await screen.findByTestId(
      "film-line-day-1-0",
      { includeHiddenElements: true },
      { timeout: 10000 },
    );

    expect(first).toHaveTextContent(/^DAY 1 · /);
    expect(first).toHaveTextContent(/Day 1 was about the worries you keep to yourself\.$/);
  });

  it("says the story is a sample while developing", async () => {
    await openFilm();

    expect(
      await screen.findByTestId("film-sample", undefined, { timeout: 10000 }),
    ).toBeOnTheScreen();
  });

  it("draws the flood its colour pours in as", async () => {
    await openFilm();

    expect(
      await screen.findByTestId("film-flood", undefined, { timeout: 10000 }),
    ).toBeOnTheScreen();
  });

  it("pours its flood out of the planet while the film's still on its way", async () => {
    servePlans([PLAN]);
    server.use(http.get(`${API_URL}/v1/plans/:planId`, () => delay("infinite")));
    await render(<Film planId={PLAN.id} />);

    expect(screen.getByTestId("film-flood")).toBeOnTheScreen();
  });

  it("sets the plan's name at the foot of the screen", async () => {
    await openFilm();

    expect(await screen.findByTestId("film-opening", undefined, { timeout: 10000 })).toHaveStyle({
      justifyContent: "flex-end",
    });
  });

  it("closes from its X, back into the planet, once however many times it's tapped", async () => {
    await openFilm();
    const close = await screen.findByTestId("film-close-button", undefined, { timeout: 10000 });

    await fireEvent.press(close);
    await fireEvent.press(close);

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("says so, with the way back to Progress, for a plan that isn't there", async () => {
    await openFilm("00000000-0000-4000-8000-00000000dead");

    await fireEvent.press(
      await screen.findByTestId("what-you-covered-not-found-action", undefined, { timeout: 10000 }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("takes Progress's planet out of sight over the page saying a plan isn't there", async () => {
    await openFilm("00000000-0000-4000-8000-00000000dead");
    await screen.findByTestId("what-you-covered-not-found", undefined, { timeout: 10000 });

    expect(given.stage?.covered.get()).toBe(true);
  });

  it("offers to try again, beside the way out, when the plan couldn't be reached", async () => {
    servePlans([PLAN]);
    server.use(
      http.get(`${API_URL}/v1/plans/:planId`, () =>
        HttpResponse.json({ error: { code: "unavailable" } }, { status: 503 }),
      ),
    );
    await render(<Film planId={PLAN.id} />);

    expect(
      await screen.findByTestId("what-you-covered-unreachable-action", undefined, {
        timeout: 10000,
      }),
    ).toBeOnTheScreen();
  });

  describe("tapped through", () => {
    /** A tap at `x`, `y` on the screen. */
    async function tapAt(x: number, y: number) {
      await screen.findByTestId("what-you-covered", undefined, { timeout: 10000 });
      await act(() =>
        fireGestureHandler(getByGestureTestId("film-tap"), [
          { state: State.BEGAN, x, y },
          { state: State.ACTIVE, x, y },
          { state: State.END, x, y },
        ]),
      );
    }
    const now = () => given.stage?.time.get() ?? 0;

    it("goes on to the next scene from a tap on the right", async () => {
      await openFilm();
      await tapAt(0, 0);
      const before = now();

      await tapAt(300, 500);

      expect(now()).toBeGreaterThan(before);
    });

    it("goes back a scene from a tap on the left", async () => {
      await openFilm();
      await tapAt(300, 500);
      const forward = now();

      await tapAt(40, 500);

      expect(now()).toBeLessThan(forward);
    });

    it("leaves a tap along the top to the close and bars", async () => {
      await openFilm();
      await tapAt(0, 0);
      const before = now();

      await tapAt(300, 20);

      expect(now()).toBe(before);
    });
  });
});
