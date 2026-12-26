/** How many sermons a sideways shelf holds. */
const SHELF_SIZE = 12;

export type Shelves<T> = { forYou: T[]; popular: T[]; fresh: T[]; more: T[] };

/**
 * New Plan's gallery in its shelves (ADR 0061): For you, then Popular, then
 * New, each skipping what's above it, and every other sermon in More. No
 * sermon is shown twice. `sermons` comes newest first, and so do New and More.
 */
export function arrangeShelves<T extends { id: string }>({
  sermons,
  popularIds,
  forYou,
}: {
  sermons: readonly T[];
  popularIds: readonly string[];
  forYou: readonly T[];
}): Shelves<T> {
  const shown = new Set<string>();
  const take = (candidates: readonly T[], limit: number) => {
    const picked = candidates.filter((sermon) => !shown.has(sermon.id)).slice(0, limit);
    for (const sermon of picked) shown.add(sermon.id);
    return picked;
  };
  const byId = new Map(sermons.map((sermon) => [sermon.id, sermon]));
  const popular = popularIds.flatMap((id) => byId.get(id) ?? []);

  const shelves = {
    forYou: take(forYou, SHELF_SIZE),
    popular: take(popular, SHELF_SIZE),
    fresh: take(sermons, SHELF_SIZE),
  };
  return { ...shelves, more: take(sermons, sermons.length) };
}
