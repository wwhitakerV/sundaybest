import type { ApiClient } from "./client";
import {
  completeStudyDayResponseSchema,
  completeStudyStepRequestSchema,
  completeStudyStepResponseSchema,
  getStudyDayResponseSchema,
} from "./contracts";

/** The Daily Study part of the REST API (`createSundayBestApi`'s `study`): a day, its steps, and finishing it. */
export function createStudyApi(client: ApiClient) {
  return {
    getDay: (planId: string, dayNumber: number) =>
      client.request({
        path: `/v1/plans/${encodeURIComponent(planId)}/days/${dayNumber}`,
        schema: getStudyDayResponseSchema,
      }),
    completeStep: (
      planId: string,
      dayNumber: number,
      step: "read" | "scripture" | "reflect" | "pray",
      idempotencyKey: string,
    ) =>
      client.request({
        path: `/v1/plans/${encodeURIComponent(planId)}/days/${dayNumber}/steps/${step}`,
        method: "PUT",
        body: completeStudyStepRequestSchema.parse({ step }),
        schema: completeStudyStepResponseSchema,
        idempotencyKey,
        idempotent: true,
      }),
    completeDay: (planId: string, dayNumber: number, idempotencyKey: string) =>
      client.request({
        path: `/v1/plans/${encodeURIComponent(planId)}/days/${dayNumber}/complete`,
        method: "POST",
        schema: completeStudyDayResponseSchema,
        idempotencyKey,
        idempotent: true,
      }),
  };
}
