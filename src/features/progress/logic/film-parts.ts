import type { FilmField } from "@/theme";
import type { FilmLine, FilmScene } from "./film";

/**
 * A part of the story told a line to a screen, on one colour: keyed in turn
 * (`day-2-0`, `day-2-1`…), all in its `group`, each after the first carrying
 * on from the one before, under the same `label`, held still.
 */
export function parted(
  group: string,
  field: FilmField,
  lines: readonly string[],
  kind: FilmLine["kind"],
  label?: string,
): FilmScene[] {
  return lines.map((line, index) => {
    const key = `${group}-${String(index)}`;
    return {
      key,
      field,
      kind: "story",
      lines: [{ key, text: line, kind, ...(label !== undefined && { label }) }],
      group,
      continues: index > 0,
      labelHeld: index > 0 && label !== undefined,
    };
  });
}
