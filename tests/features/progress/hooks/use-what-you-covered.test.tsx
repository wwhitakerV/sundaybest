import { act, renderHook, waitFor } from "@tests/helpers/render";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { beatFeedback } from "@/core/haptics/haptics";
import { sampleStory } from "@/features/progress/data/sample-story";
import { useWhatYouCovered } from "@/features/progress/hooks/use-what-you-covered";
import { carriedFrom, forgetPlanCarries, keepPlanCarry } from "@tests/mocks/plan-carries";

jest.mock("@/core/haptics/haptics", () => ({
  beatFeedback: jest.fn(),
  selectionFeedback: jest.fn(),
  tapFeedback: jest.fn(),
}));
jest.mock("@/core/storage/plan-carries", () =>
  jest.requireActual<object>("@tests/mocks/plan-carries"),
);
jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useIsFocused: () => true,
}));

const close = jest.fn();
/** A plan part-way through: its planet and its story to tell. */
const PLAN = aPlan({ seed: 6, title: "Break the Cycle", lengthDays: 5 });

async function renderFilm(planId = PLAN.id) {
  servePlans([PLAN]);
  const view = await renderHook(() => useWhatYouCovered({ planId, close }));
  await waitFor(() => expect(view.result.current.loading).toBe(false), { timeout: 10000 });
  return view;
}

beforeEach(() => {
  forgetPlanCarries();
  close.mockClear();
  jest.mocked(beatFeedback).mockClear();
});

describe("useWhatYouCovered", () => {
  it("finds nothing for a plan that isn't there", async () => {
    const view = await renderFilm("00000000-0000-4000-8000-00000000dead");
    expect(view.result.current.found).toBe(false);
  });

  it("tells a plan with no story of its own with the sample while developing, and says so", async () => {
    const view = await renderFilm();
    if (!view.result.current.found) throw new Error("expected the plan");
    expect(view.result.current.sample).toBe(true);
    expect(view.result.current.film.map(({ key }) => key)).toContain("bigIdea-0");
  });

  it("finds nothing, rather than waiting for ever, when it wasn't told which plan", async () => {
    const view = await renderFilm("");
    expect(view.result.current.found).toBe(false);
  });

  it("tells a plan with its own story, never marked a sample", async () => {
    const told = {
      ...PLAN,
      days: PLAN.days.map((day) => ({
        ...day,
        progress: { ...day.progress, completedSteps: ["read" as const] },
      })),
      story: {
        days: PLAN.days.map((day) => ({
          day: day.dayNumber,
          line: `Its own line ${String(day.dayNumber)}.`,
        })),
        bigIdea: "Its own big idea.",
        anchor: { reference: "Matthew 11:28", text: "Come to Me." },
        closing: "Its own close.",
      },
    };
    servePlans([told]);
    const view = await renderHook(() => useWhatYouCovered({ planId: told.id, close }));
    await waitFor(() => expect(view.result.current.loading).toBe(false), { timeout: 10000 });
    if (!view.result.current.found) throw new Error("expected the plan");
    expect(view.result.current.sample).toBe(false);
    const idea = view.result.current.film.find(({ key }) => key === "bigIdea-0");
    expect(idea?.lines[0]?.text).toBe("Its own big idea.");
  });

  it("opens on the film's first scene", async () => {
    const view = await renderFilm();
    if (!view.result.current.found) throw new Error("expected the plan");
    expect(view.result.current.scene).toBe(0);
  });

  it("marks each scene's arrival with a beat", async () => {
    const view = await renderFilm();
    if (!view.result.current.found) throw new Error("expected the plan");
    const { onScene } = view.result.current;
    await act(() => onScene(1));
    expect(beatFeedback).toHaveBeenCalledTimes(1);
    expect(view.result.current.found && view.result.current.scene).toBe(1);
  });

  it("ends by asking what they'll carry, with nothing picked the first time", async () => {
    const view = await renderFilm();
    if (!view.result.current.found) throw new Error("expected the plan");
    const carry = view.result.current.film.find(({ key }) => key === "carry");
    expect(carry?.carry?.options.length).toBeGreaterThanOrEqual(3);
    expect(carry?.carry?.picked).toEqual([]);
  });

  it("keeps what they pick on the phone, and lists it on the end card", async () => {
    const view = await renderFilm();
    if (!view.result.current.found) throw new Error("expected the plan");
    const first =
      view.result.current.film.find(({ key }) => key === "carry")?.carry?.options[0] ?? "";

    await act(() => (view.result.current.found ? view.result.current.keep([first]) : undefined));

    await waitFor(() => expect(carriedFrom(PLAN.id)).toEqual([first]));
    const kept = () =>
      view.result.current.found ? view.result.current.film.at(-1)?.end?.kept : [];
    await waitFor(() => expect(kept()).toEqual([first]));
  });

  it("shows what they picked before as picked again", async () => {
    const option = sampleStory(PLAN.lengthDays).carry?.options[1]?.text ?? "";
    await keepPlanCarry("user-1", PLAN.id, [option], "now");

    const view = await renderFilm();
    if (!view.result.current.found) throw new Error("expected the plan");

    expect(view.result.current.film.find(({ key }) => key === "carry")?.carry?.picked).toEqual([
      option,
    ]);
  });

  it("closes back onto Progress", async () => {
    const view = await renderFilm();
    await act(() => view.result.current.close());
    expect(close).toHaveBeenCalledTimes(1);
  });
});
