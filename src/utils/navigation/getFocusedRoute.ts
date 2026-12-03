/** Navigation state as far as this needs it — full or partial, any navigator. */
type NavigationStateLike = {
  index?: number;
  routes: readonly {
    key?: string;
    name: string;
    params?: object | undefined;
    state?: NavigationStateLike;
  }[];
};

/** The screen in focus: its route key, the route names down to it ("(tabs)/home/index"), its params. */
export type FocusedRoute = { key: string; path: string; params?: object };

/**
 * The screen the app is showing: follows the focused route down through every
 * nested navigator to the innermost one, with that route's params. A navigator that hasn't been opened
 * yet ends the search at its own route.
 */
export function getFocusedRoute(state: NavigationStateLike | undefined): FocusedRoute | undefined {
  const names: string[] = [];
  let current = state;
  let key: string | undefined;
  let params: object | undefined;
  while (current) {
    const route = current.routes[current.index ?? 0];
    if (!route) return undefined;
    names.push(route.name);
    key = route.key;
    params = route.params;
    current = route.state;
  }
  if (key === undefined) return undefined;
  return { key, path: names.join("/"), ...(params !== undefined && { params }) };
}
