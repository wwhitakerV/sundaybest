import type { BoardStation } from "@/features/formation";
import type { ApiPlanDetail } from "@/core/api/contracts";

type FacultyEntry = NonNullable<ApiPlanDetail["days"][number]["journey"]>["faculties"][number];

/**
 * A faculty's text as it's read scrolled into, block by block: what leads in
 * and its question; what the sermon teaches there, when the stage has more
 * than its question; then what's left to sit with and do. What a faculty
 * doesn't have is left out.
 */
export function facultyBlocks(entry: FacultyEntry): BoardStation["blocks"] {
  const closing = [entry.reflection, entry.commitment].filter((text) => text !== null);
  return [
    [...(entry.transition ? [entry.transition] : []), entry.question],
    ...(entry.answer !== null ? [[entry.answer]] : []),
    ...(closing.length > 0 ? [closing] : []),
  ];
}
