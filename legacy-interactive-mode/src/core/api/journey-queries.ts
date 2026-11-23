import { useMutation, useQueryClient } from "@tanstack/react-query";

import { FACULTIES, type ApiPlanDetail, type Faculty } from "./contracts";
import { createIdempotencyKey } from "./idempotency";
import { isOfflineTransportFailure } from "./offline-cache";
import { apiQueryKeys } from "./query-keys";
import {
  type PlanEnvelope,
  type StudyDayEnvelope,
  invalidateStudySurfaces,
  persistStudyCaches,
} from "./query-cache-sync";
import { useSundayBestApi } from "./ApiProvider";
import { enqueueMutation } from "@/core/storage/mutation-outbox";

// The interactive board's writes: a faculty read through to Done.

type DayProgress = ApiPlanDetail["days"][number]["progress"];

/** A day's progress with its faculties finished now: under way, unless it was already done. */
function withFinished(progress: DayProgress, finished: Faculty[], at: string): DayProgress {
  return {
    ...progress,
    status: progress.status === "completed" ? "completed" : "inProgress",
    finishedFaculties: finished,
    startedAt: progress.startedAt ?? at,
  };
}

/**
 * Finishing a faculty of a plan's day: recorded on the server, and on the
 * plan and the study day kept on the phone. Offline, it's kept to send when
 * the phone's back, and shown finished meanwhile. The day travels with each
 * call, never with the hook: the sheet it's finished from has gone by the
 * time the write lands.
 */
export function useFinishFacultyMutation(planId: string) {
  const api = useSundayBestApi();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ dayNumber, faculty }: { dayNumber: number; faculty: Faculty }) => {
      const idempotencyKey = createIdempotencyKey(`journey:${planId}:${dayNumber}:${faculty}`);
      try {
        return await api.study.finishFaculty(planId, dayNumber, faculty, idempotencyKey);
      } catch (cause) {
        if (!isOfflineTransportFailure(cause)) throw cause;
        await enqueueMutation({
          kind: "journey.finishFaculty",
          entityKey: `${planId}:${dayNumber}`,
          payload: { planId, dayNumber, faculty },
          idempotencyKey,
        });
        const plan = queryClient.getQueryData<PlanEnvelope>(apiQueryKeys.plan(planId));
        const day = plan?.plan.days.find((candidate) => candidate.dayNumber === dayNumber);
        const finished = new Set([...(day?.progress.finishedFaculties ?? []), faculty]);
        return {
          finishedFaculties: FACULTIES.filter((candidate) => finished.has(candidate)),
          updatedAt: new Date().toISOString(),
        };
      }
    },
    onSuccess: (data, { dayNumber }) => {
      queryClient.setQueryData<StudyDayEnvelope>(
        apiQueryKeys.studyDay(planId, dayNumber),
        (current) =>
          current && {
            day: {
              ...current.day,
              progress: withFinished(current.day.progress, data.finishedFaculties, data.updatedAt),
            },
          },
      );
      queryClient.setQueryData<PlanEnvelope>(
        apiQueryKeys.plan(planId),
        (current) =>
          current && {
            plan: {
              ...current.plan,
              days: current.plan.days.map((day) =>
                day.dayNumber === dayNumber
                  ? {
                      ...day,
                      progress: withFinished(day.progress, data.finishedFaculties, data.updatedAt),
                    }
                  : day,
              ),
            },
          },
      );
      void persistStudyCaches(queryClient, planId, dayNumber);
      void invalidateStudySurfaces(queryClient, planId);
    },
  });
}
