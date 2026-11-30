import { act, renderHook, waitFor } from "@tests/helpers/render";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { AppState, type AppStateStatus } from "react-native";

import { API_URL } from "@tests/factories/api";
import { aPlan } from "@tests/factories/api-plans";
import { aWeekOfStudy } from "@tests/factories/api-progress";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import { apiQueryKeys } from "@/core/api/query-keys";
import { planPromptIds } from "@/core/api/plan-prompt-ids";
import { useLaunchWarmup } from "@/core/providers/LaunchWarmup";
import { planetsSeenQueryOptions } from "@/core/storage/planet-seen-queries";
import { plansOpenedQueryOptions } from "@/core/storage/plan-opened-queries";
import {
  reflectionAnswerCountQueryOptions,
  reflectionAnswersQueryOptions,
} from "@/core/storage/reflection-answer-queries";

jest.mock("@/core/storage/reflection-answers", () =>
  jest.requireActual<object>("@tests/mocks/reflection-answers"),
);
jest.mock("@/core/storage/planets-seen", () =>
  jest.requireActual<object>("@tests/mocks/planets-seen"),
);
jest.mock("@/core/storage/plans-opened", () => ({
  getPlansOpened: () => Promise.resolve({}),
  markPlanOpened: () => Promise.resolve(),
}));

const STUDYING = aPlan({ seed: 1, completedDays: 1, lengthDays: 3 });
const FINISHED = aPlan({ seed: 2, status: "completed", lengthDays: 2 });

/** Progress's lists, each asked for once. */
const asked = { week: 0, word: 0, reflections: 0, quickChecks: 0 };
function serveProgressLists() {
  server.use(
    http.get(`${API_URL}/v1/me/week`, ({ request }) => {
      asked.week += 1;
      const weekStart = new URL(request.url).searchParams.get("weekStart") ?? "2026-09-20";
      return HttpResponse.json(aWeekOfStudy(weekStart));
    }),
    http.get(`${API_URL}/v1/me/word`, () => {
      asked.word += 1;
      return HttpResponse.json({ translation: "ESV", passages: [] });
    }),
    http.get(`${API_URL}/v1/me/reflections`, () => {
      asked.reflections += 1;
      return HttpResponse.json({ prompts: [] });
    }),
    http.get(`${API_URL}/v1/me/quick-checks`, () => {
      asked.quickChecks += 1;
      return HttpResponse.json({ quickChecks: [] });
    }),
  );
}

let client: QueryClient;

const userId = () => client.getQueryData<{ user: { id: string } }>(apiQueryKeys.me)?.user.id ?? "";
const has = (key: readonly unknown[]) => client.getQueryData(key) !== undefined;

async function warmUp() {
  servePlans([STUDYING, FINISHED]);
  serveProgressLists();
  const { result } = await renderHook(() => {
    useLaunchWarmup();
    return useQueryClient();
  });
  client = result.current;
}

beforeEach(() => {
  Object.assign(asked, { week: 0, word: 0, reflections: 0, quickChecks: 0 });
});

describe("LaunchWarmup", () => {
  it("has every plan's details ready before any page asks", async () => {
    await warmUp();
    await waitFor(() => expect(has(apiQueryKeys.plan(STUDYING.id))).toBe(true));
    expect(has(apiQueryKeys.plan(FINISHED.id))).toBe(true);
  });

  it("has Progress's week, The Word, reflections and Quick Checks ready", async () => {
    await warmUp();
    await waitFor(() => expect(has(apiQueryKeys.word)).toBe(true));
    expect(has(apiQueryKeys.reflections)).toBe(true);
    expect(has(apiQueryKeys.quickChecks)).toBe(true);
    expect(
      client.getQueryCache().findAll({ queryKey: ["api", "progress", "week"] }).length,
    ).toBeGreaterThan(0);
  });

  it("has the phone's remembered planets and plans opened ready", async () => {
    await warmUp();
    await waitFor(() => expect(has(planetsSeenQueryOptions(userId()).queryKey)).toBe(true));
    expect(has(plansOpenedQueryOptions(userId()).queryKey)).toBe(true);
  });

  it("has each plan's reflection answers and their count ready, as its pages ask for them", async () => {
    await warmUp();
    const ids = planPromptIds(FINISHED);
    await waitFor(() =>
      expect(has(reflectionAnswersQueryOptions(userId(), ids).queryKey)).toBe(true),
    );
    expect(has(reflectionAnswerCountQueryOptions(userId(), ids).queryKey)).toBe(true);
  });

  it("keeps what it warmed for the whole session, not ten minutes", async () => {
    await warmUp();
    await waitFor(() => expect(has(apiQueryKeys.word)).toBe(true));
    expect(client.getQueryCache().find({ queryKey: apiQueryKeys.word })?.gcTime).toBe(
      Number.POSITIVE_INFINITY,
    );
  });

  it("refreshes what's gone stale when the app comes back to the front", async () => {
    let onChange: (state: AppStateStatus) => void = () => undefined;
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
      onChange = listener;
      return { remove: () => undefined };
    });
    await warmUp();
    await waitFor(() => expect(asked.word).toBe(1));
    await act(() => client.invalidateQueries({ queryKey: apiQueryKeys.word, refetchType: "none" }));

    await act(() => onChange("active"));

    await waitFor(() => expect(asked.word).toBe(2));
  });
});
