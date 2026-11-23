import { http, HttpResponse } from "msw";
import { useQueryClient } from "@tanstack/react-query";
import { act, renderHook } from "@tests/helpers/render";

import { API_URL } from "@tests/factories/api";
import { aPlan, aStudyDay } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import { useFinishFacultyMutation } from "@/core/api/journey-queries";
import { apiQueryKeys } from "@/core/api/query-keys";
import { enqueueMutation } from "@/core/storage/mutation-outbox";

jest.mock("@/core/storage/mutation-outbox", () => ({ enqueueMutation: jest.fn(() => Promise.resolve()) }));
jest.mock("@/core/storage/api-resource-cache", () => ({
  writeApiResourceCache: jest.fn(() => Promise.resolve()),
  getOfflineUserScope: jest.fn(() => null),
}));

const PLAN = aPlan({ interactive: true, lengthDays: 2, completedDays: 0, status: "active" });

/** Finishing day 1's faculties, beside the cache it keeps, both seeded with the plan and the day. */
async function renderFinish() {
  const view = await renderHook(() => ({
    finish: useFinishFacultyMutation(PLAN.id),
    cache: useQueryClient(),
  }));
  view.result.current.cache.setQueryData(apiQueryKeys.plan(PLAN.id), { plan: PLAN });
  view.result.current.cache.setQueryData(apiQueryKeys.studyDay(PLAN.id, 1), {
    day: aStudyDay(PLAN, 1),
  });
  return view;
}

describe("useFinishFacultyMutation", () => {
  it("records the faculty on the plan's day and the study day", async () => {
    servePlans([PLAN]);
    const { result } = await renderFinish();

    await act(async () => {
      await result.current.finish.mutateAsync({ dayNumber: 1, faculty: "hear" });
    });

    const plan = result.current.cache.getQueryData<{ plan: typeof PLAN }>(apiQueryKeys.plan(PLAN.id));
    expect(plan?.plan.days[0]!.progress.finishedFaculties).toEqual(["hear"]);
    expect(plan?.plan.days[0]!.progress.status).toBe("inProgress");
    const day = result.current.cache.getQueryData<{ day: ReturnType<typeof aStudyDay> }>(
      apiQueryKeys.studyDay(PLAN.id, 1),
    );
    expect(day?.day.progress.finishedFaculties).toEqual(["hear"]);
  });

  it("keeps the faculty to send later when the phone is offline, and shows it finished meanwhile", async () => {
    servePlans([PLAN]);
    server.use(
      http.put(`${API_URL}/v1/plans/:planId/days/:dayNumber/faculties/:faculty`, () =>
        HttpResponse.error(),
      ),
    );
    const { result } = await renderFinish();

    await act(async () => {
      await result.current.finish.mutateAsync({ dayNumber: 1, faculty: "see" });
    });

    expect(jest.mocked(enqueueMutation)).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: "journey.finishFaculty",
        payload: { planId: PLAN.id, dayNumber: 1, faculty: "see" },
      }),
    );
    const plan = result.current.cache.getQueryData<{ plan: typeof PLAN }>(apiQueryKeys.plan(PLAN.id));
    expect(plan?.plan.days[0]!.progress.finishedFaculties).toEqual(["see"]);
  });
});
