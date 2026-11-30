import { renderHook, waitFor } from "@tests/helpers/render";
import type * as ExpoRouter from "expo-router";

import type { ApiPlanDetail } from "@/core/api/contracts/plans";
import { usePlanPlanet, type PlanPlanetOptions } from "@/features/progress/hooks/use-plan-planet";
import { aPlan } from "@tests/factories/api-plans";
import { forgetPlanetsSeen, markPlanetSeen, planetsSeen } from "@tests/mocks/planets-seen";

let mockFocused = true;
jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useIsFocused: () => mockFocused,
}));
jest.mock("@/core/storage/reflection-answers", () =>
  jest.requireActual<object>("@tests/mocks/reflection-answers"),
);
jest.mock("@/core/storage/planets-seen", () =>
  jest.requireActual<object>("@tests/mocks/planets-seen"),
);

const STUDYING = aPlan({ seed: 1, completedDays: 1, lengthDays: 3 });
const OTHER = aPlan({ seed: 2, completedDays: 1, lengthDays: 3 });
const FINISHED = aPlan({ seed: 3, status: "completed", lengthDays: 2 });
/** How the studying plan looked before its first day was begun. */
const BEFORE_STUDYING = { progress: { 1: [], 2: [], 3: [] }, done: 0, opened: 0 };

beforeEach(() => {
  mockFocused = true;
  forgetPlanetsSeen();
});

/** Leaves the page and comes back to it: a new visit. */
async function visitAgain(view: Awaited<ReturnType<typeof show>>, plan: ApiPlanDetail) {
  mockFocused = false;
  await view.rerender({ plan });
  mockFocused = true;
  await view.rerender({ plan });
}

async function show(plan: ApiPlanDetail, options: PlanPlanetOptions = {}) {
  const view = await renderHook(
    (props: { plan: ApiPlanDetail }) => usePlanPlanet(props.plan, options),
    { initialProps: { plan } },
  );
  await waitFor(() => expect(view.result.current).not.toBeNull());
  return view;
}

describe("usePlanPlanet", () => {
  it("shows a plan never seen before at rest", async () => {
    const { result } = await show(STUDYING);
    expect(result.current?.grownFrom).toBeUndefined();
    expect(result.current?.plays).toBe(false);
  });

  it("plays what's changed since the plan was last seen, its light reaching on", async () => {
    await markPlanetSeen("user-1", STUDYING.id, BEFORE_STUDYING, "2026-11-25T12:00:00.000Z");
    const { result } = await show(STUDYING);
    expect(result.current?.grownFrom).toEqual([]);
    expect(result.current?.litFrom).toBe(0);
  });

  it("rests on the next visit when nothing's changed since it was played", async () => {
    await markPlanetSeen("user-1", STUDYING.id, BEFORE_STUDYING, "2026-11-25T12:00:00.000Z");
    const view = await show(STUDYING);
    await waitFor(() => expect(planetsSeen().get(STUDYING.id)).not.toEqual(BEFORE_STUDYING));
    await visitAgain(view, STUDYING);
    await waitFor(() => expect(view.result.current?.plays).toBe(false));
  });

  it("remembers how it showed the plan, to play only what changes after", async () => {
    await show(STUDYING);
    await waitFor(() => expect(planetsSeen().has(STUDYING.id)).toBe(true));
  });

  it("never plays backwards from a look ahead of where the plan stands (it was reset)", async () => {
    const ahead = { progress: { 1: ["read"], 2: ["read"], 3: ["read"] }, done: 0.9, opened: 0 };
    await markPlanetSeen("user-1", STUDYING.id, ahead, "2026-11-25T12:00:00.000Z");
    const { result } = await show(STUDYING);
    expect(result.current?.plays).toBe(false);
  });

  it("shows a plan at rest when it's paged back to in the same visit", async () => {
    await markPlanetSeen("user-1", STUDYING.id, BEFORE_STUDYING, "2026-11-25T12:00:00.000Z");
    const { result, rerender } = await show(STUDYING);
    await rerender({ plan: OTHER });
    // The other plan's planet shown in its place: it carries its own lettering.
    await waitFor(() => expect(result.current?.bandAxis).toBeDefined());
    await waitFor(() => expect(result.current?.grownFrom).toBeUndefined());
    await rerender({ plan: STUDYING });
    await waitFor(() => expect(result.current?.plays).toBe(false));
  });

  it("builds a planet hidden before its first visit, waiting to play what's changed", async () => {
    await markPlanetSeen("user-1", STUDYING.id, BEFORE_STUDYING, "2026-11-25T12:00:00.000Z");
    mockFocused = false;
    const { result } = await show(STUDYING);
    expect(result.current?.waiting).toBe(true);
    expect(result.current?.grownFrom).toEqual([]);
  });

  it("marks nothing seen while it's hidden", async () => {
    mockFocused = false;
    const { result } = await show(STUDYING);
    await waitFor(() => expect(result.current?.waiting).toBe(true));
    expect(planetsSeen().has(STUDYING.id)).toBe(false);
  });

  it("plays, on its first visit, the change it was built waiting with", async () => {
    await markPlanetSeen("user-1", STUDYING.id, BEFORE_STUDYING, "2026-11-25T12:00:00.000Z");
    mockFocused = false;
    const view = await show(STUDYING);
    mockFocused = true;
    await view.rerender({ plan: STUDYING });
    await waitFor(() => expect(view.result.current?.waiting).toBe(false));
    expect(view.result.current?.grownFrom).toEqual([]);
    await waitFor(() => expect(planetsSeen().get(STUDYING.id)).not.toEqual(BEFORE_STUDYING));
  });

  it("plays the whole of a day just finished", async () => {
    const { result } = await show(STUDYING, { newDay: 1 });
    expect(result.current?.grownFrom).toEqual([]);
  });

  it("plays a finished plan's last day, then its burst, the first time it's opened", async () => {
    const { result } = await show(FINISHED, { firstTime: "lastDay" });
    expect(result.current?.grownFrom).toBeDefined();
    expect([result.current?.openedFrom, result.current?.opened]).toEqual([0, 1]);
  });

  it("shows a finished plan already open once it's been seen", async () => {
    const view = await show(FINISHED, { firstTime: "lastDay" });
    await waitFor(() => expect(planetsSeen().has(FINISHED.id)).toBe(true));
    await visitAgain(view, FINISHED);
    await waitFor(() => expect(view.result.current?.plays).toBe(false));
    expect(view.result.current?.openedFrom).toBeUndefined();
  });

  it("plays a finished plan's last day and burst again when it's replayed", async () => {
    const view = await renderHook(
      (props: { replay: number }) => usePlanPlanet(FINISHED, { firstTime: "lastDay", ...props }),
      { initialProps: { replay: 0 } },
    );
    await waitFor(() => expect(planetsSeen().has(FINISHED.id)).toBe(true));
    await visitAgainWith(view);
    await waitFor(() => expect(view.result.current?.plays).toBe(false));
    await view.rerender({ replay: 1 });
    await waitFor(() => expect(view.result.current?.plays).toBe(true));
  });
});

/** Leaves the page and comes back to it, for a hook rendered with replay props. */
async function visitAgainWith(view: { rerender: (props: { replay: number }) => Promise<void> }) {
  mockFocused = false;
  await view.rerender({ replay: 0 });
  mockFocused = true;
  await view.rerender({ replay: 0 });
}
