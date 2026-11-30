import { screen } from "@testing-library/react-native";

/** An element as RNTL finds it: a host element (RNTL 14 renders nothing else). */
export type HostElement = ReturnType<typeof screen.getByTestId>;

/**
 * Every host element of a native `type` under `root` — the whole render by
 * default. For what a test can't find by role, text or testID: a native view
 * a component is built on (`"RCTScrollView"`, `"Modal"`), or an SVG's parts.
 */
export function hostsOfType(type: string, root: HostElement = screen.container): HostElement[] {
  return root.queryAll((node) => node.type === type);
}

/**
 * Every lucide icon of this name under `root` ("heart", "book-open"), as its
 * drawn SVG: its colour is its `stroke` prop.
 */
export function lucideIcons(name: string, root?: HostElement): HostElement[] {
  return hostsOfType("RNSVGSvgView", root).filter((node) =>
    String(node.props.className ?? "")
      .split(" ")
      .includes(`lucide-${name}`),
  );
}

/**
 * The opacities of each gradient's stops under `root`, in order of offset, to
 * two places: react-native-svg hands the native view each stop's colour with
 * its opacity as an alpha of 0–255.
 */
export function gradientStopOpacities(root?: HostElement): number[][] {
  return hostsOfType("RNSVGLinearGradient", root).map((gradient) => {
    const stops = (gradient.props.gradient ?? []) as number[];
    const opacities: number[] = [];
    for (let at = 1; at < stops.length; at += 2) {
      const alpha = ((stops.at(at) ?? 0) >>> 24) / 255;
      opacities.push(Math.round(alpha * 100) / 100);
    }
    return opacities;
  });
}

type Fiber = {
  type: unknown;
  elementType: unknown;
  memoizedProps: Record<string, unknown>;
  stateNode: unknown;
  child: Fiber | null;
  sibling: Fiber | null;
  return: Fiber | null;
  alternate: Fiber | null;
};

/** The tree as it's drawn now: an element remembers the fiber it was made with, which may be an older copy. */
function currentTree(from: Fiber): Fiber {
  let top = from;
  while (top.return) top = top.return;
  return (top.stateNode as { current?: Fiber } | null)?.current ?? top;
}

/** In the tree as drawn now, the fiber that is `host` (or its older copy). */
function findCurrent(tree: Fiber, host: Fiber): Fiber | null {
  for (let at: Fiber | null = tree; at; at = at.sibling) {
    if (at === host || at.alternate === host) return at;
    const below = at.child && findCurrent(at.child, host);
    if (below) return below;
  }
  return null;
}

/**
 * The props of every `component` rendered under `root` (the whole render by
 * default), in the order drawn. RNTL 14 finds only host elements; this is for
 * the few things a component hands on that never reach one — a list's
 * `getItemType`, a component that draws nothing (`StatusBar`). Prefer a
 * role, text or testID wherever there is one.
 */
export function propsOfComponent(
  component: unknown,
  root?: HostElement,
): Record<string, unknown>[] {
  const host = ((root ?? screen.root)?.unstable_fiber ?? null) as Fiber | null;
  if (!host) return [];
  const tree = currentTree(host);
  const start = root ? findCurrent(tree, host) : tree;
  const found: Record<string, unknown>[] = [];
  const isIt = (fiber: Fiber) => fiber.type === component || fiber.elementType === component;
  const visit = (node: Fiber | null) => {
    for (let at = node; at; at = at.sibling) {
      if (isIt(at)) found.push(at.memoizedProps);
      visit(at.child);
    }
  };
  if (start) {
    if (root && isIt(start)) found.push(start.memoizedProps);
    visit(start.child);
  }
  return found;
}
