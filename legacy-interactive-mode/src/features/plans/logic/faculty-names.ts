import type { FACULTIES } from "@/core/api/contracts";

/** Each faculty's name, as the board's labels and the standfirst's lead say it. */
export const FACULTY_NAMES: Readonly<Record<(typeof FACULTIES)[number], string>> = {
  see: "See",
  hear: "Hear",
  understand: "Understand",
  do: "Do",
  speak: "Speak",
  examine: "Examine",
};
