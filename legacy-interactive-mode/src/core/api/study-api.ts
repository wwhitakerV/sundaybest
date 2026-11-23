import type { ApiClient } from "./client";
import {
  completeStudyDayResponseSchema,
  completeStudyStepRequestSchema,
  completeStudyStepResponseSchema,
  facultySchema,
  finishFacultyResponseSchema,
  getStudyDayResponseSchema,
  type Faculty,
} from "./contracts";

/** The Daily Study part of the REST API (`createSundayBestApi`'s `study`): a day, its steps and faculties, and finishing it. */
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
  /** A faculty of an interactive day read through to Done. */
  finishFaculty: (planId: string, dayNumber: number, faculty: Faculty, idempotencyKey: string) =>
    client.request({
      path: `/v1/plans/${encodeURIComponent(planId)}/days/${dayNumber}/faculties/${facultySchema.parse(faculty)}`,
      method: "PUT",
      schema: finishFacultyResponseSchema,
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
