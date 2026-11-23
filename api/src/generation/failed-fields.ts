import type { ZodError } from "zod";

/** The paths of the fields a value failed on, each once and in order: their names only, never what they held. */
export function failedFields(error: ZodError): string {
  return [...new Set(error.issues.map((issue) => issue.path.join(".") || "plan"))].join(", ");
}
