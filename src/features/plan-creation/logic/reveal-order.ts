/** A shelf's cards in view at once: the first, and the next peeking in. */
const SHELF_IN_VIEW = 2;
/** More sermons' cards that can be in view as the page opens: its first rows. */
const GRID_IN_VIEW = 6;

type Gallery<Item> = {
  forYou: readonly Item[];
  popular: readonly Item[];
  fresh: readonly Item[];
  more: readonly Item[];
};

/**
 * Each thumbnail's turn to come in as the gallery's slots fill: left to
 * right along each shelf, shelf by shelf, then the grid's first rows, by id.
 * Only those that can be in view have one; the rest are simply there.
 */
export function revealOrder<Item extends { id: string }>(
  gallery: Gallery<Item>,
): Map<string, number> {
  const inView = [
    ...gallery.forYou.slice(0, SHELF_IN_VIEW),
    ...gallery.popular.slice(0, SHELF_IN_VIEW),
    ...gallery.fresh.slice(0, SHELF_IN_VIEW),
    ...gallery.more.slice(0, GRID_IN_VIEW),
  ];
  return new Map(inView.map(({ id }, order) => [id, order]));
}
