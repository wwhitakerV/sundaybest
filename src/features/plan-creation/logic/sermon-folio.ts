import type { SermonPreview } from "../data/search-sermons";

/**
 * The line over a sermon's title, as a plan's is set: its church and how
 * long it runs, each when it's known — `GRACE CHURCH · 42 MIN`.
 */
export function describeSermonFolio({
  church,
  durationSeconds,
}: Pick<SermonPreview, "church" | "durationSeconds">): string {
  const minutes =
    durationSeconds === null ? null : `${Math.max(1, Math.round(durationSeconds / 60))} min`;
  return [church, minutes]
    .filter((part): part is string => Boolean(part))
    .join(" · ")
    .toUpperCase();
}
