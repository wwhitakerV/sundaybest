import { getBarFade } from "@/ui/organisms/bar-fade";
import {
  getFloatingNavBarBottom,
  getFloatingNavBarTintHeight,
} from "@/ui/organisms/floatingNavBar";

/** How opaque the fade is this far up from the screen's foot, between its stops. */
function opacityAt(fade: ReturnType<typeof getBarFade>, up: number) {
  const at = 1 - up / fade.height;
  const next = fade.stops.findIndex((stop) => stop.at >= at);
  const b = fade.stops.at(next);
  const a = fade.stops.at(Math.max(next - 1, 0));
  if (!a || !b) throw new Error("outside the fade");
  return b.at === a.at
    ? b.opacity
    : a.opacity + ((b.opacity - a.opacity) * (at - a.at)) / (b.at - a.at);
}

describe("getBarFade", () => {
  it.each([0, 34])("reaches as far up as it always has, with an inset of %s", (inset) => {
    expect(getBarFade(inset).height).toBe(
      getFloatingNavBarTintHeight(getFloatingNavBarBottom(inset)),
    );
  });

  // What Plans and Settings had: the bar's tint (0.85) over the page's own edge (0.85).
  it.each([
    [0, 0.9775],
    [28, 0.9775],
    [42, 0.827],
    [50, 0.6103],
    [75, 0.3378],
    [106, 0],
  ])("is as Plans and Settings had it, %s up from the foot", (up, opacity) => {
    expect(opacityAt(getBarFade(34), up)).toBeCloseTo(opacity, 1);
  });

  it("only ever thins on the way up, with no step in it", () => {
    for (const inset of [0, 34]) {
      const { stops } = getBarFade(inset);
      expect(stops.at(0)).toEqual({ at: 0, opacity: 0 });
      expect(stops.at(-1)?.at).toBe(1);
      stops.slice(1).forEach((stop, index) => {
        const before = stops.at(index);
        expect(stop.at).toBeGreaterThanOrEqual(before?.at ?? 0);
        expect(stop.opacity).toBeGreaterThanOrEqual(before?.opacity ?? 0);
      });
    }
  });

  it("is carried up whole behind something raised, solid beneath it", () => {
    const rest = getBarFade(34);
    const raised = getBarFade(34, 70);

    expect(raised.height).toBe(rest.height + 70);
    for (const up of [30, 50, 90]) {
      expect(opacityAt(raised, up + 70)).toBeCloseTo(opacityAt(rest, up), 5);
    }
    expect(opacityAt(raised, 40)).toBeCloseTo(opacityAt(rest, 0), 5);
  });
});
