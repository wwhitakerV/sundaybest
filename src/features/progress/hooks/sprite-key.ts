import type { PlanetLook } from "../components/draw-planet";

/** What of a look its pieces' resting images never show: the cross, the mist behind, the burst. */
const UNSEEN = new Set<string>([
  "sprites",
  "crossArt",
  "crossStyle",
  "mistImage",
  "brokeAt",
  "restsAt",
  "openedFrom",
  "crackFrom",
  "reliefFrom",
  "textFrom",
  "plates",
]);

const ids = new WeakMap<object, number>();
let made = 0;

/** A Skia object's own number, the same for as long as it lives. */
function idOf(thing: object): number {
  const found = ids.get(thing);
  if (found !== undefined) return found;
  made += 1;
  ids.set(thing, made);
  return made;
}

function part(value: unknown): string {
  if (value === null || typeof value !== "object") return String(value);
  if (ArrayBuffer.isView(value) || Array.isArray(value))
    return Array.from(value as ArrayLike<unknown>).join(",");
  // A plain object of numbers (its surface) by what it holds; a Skia object by which it is.
  return Object.getPrototypeOf(value) === Object.prototype
    ? JSON.stringify(value)
    : `#${idOf(value)}`;
}

/**
 * Which resting images a planet's pieces need: everything of its `look` they
 * show — its Skia objects by which they are, its numbers by their values —
 * the way it broke (`spin`), and its size on screen (`r`, `density`). The same
 * planet shown again, though its look is made anew, needs the same images.
 */
export function spriteKey(look: PlanetLook, spin: number, r: number, density: number): string {
  const parts = Object.entries(look)
    .filter(([name]) => !UNSEEN.has(name))
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([name, value]) => `${name}=${part(value)}`);
  return [...parts, `spin=${spin}`, `r=${r}`, `density=${density}`].join("|");
}
