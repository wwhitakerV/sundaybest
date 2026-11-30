import { keptImages } from "@/features/progress/logic/kept-images";

/** Something made that holds memory until it's let go of, and says so. */
function made(name: string, freed: string[]) {
  return { name, dispose: () => freed.push(name) };
}

describe("keptImages", () => {
  it("makes what's asked for once, and gives the same back after", () => {
    const freed: string[] = [];
    const kept = keptImages<ReturnType<typeof made>>(3);
    const make = jest.fn(() => made("a", freed));
    const first = kept.get("a", make);
    expect(kept.get("a", make)).toBe(first);
    expect(make).toHaveBeenCalledTimes(1);
  });

  it("lets go of the oldest once it holds more than it keeps", () => {
    const freed: string[] = [];
    const kept = keptImages<ReturnType<typeof made>>(3);
    for (const name of ["a", "b", "c", "d"]) kept.get(name, () => made(name, freed));
    expect(freed).toEqual(["a"]);
  });

  it("keeps what was just asked for again, letting go of the least lately used", () => {
    const freed: string[] = [];
    const kept = keptImages<ReturnType<typeof made>>(3);
    for (const name of ["a", "b", "c", "a", "d"]) kept.get(name, () => made(name, freed));
    expect(freed).toEqual(["b"]);
  });

  it("lets go of everything it holds when it's done with", () => {
    const freed: string[] = [];
    const kept = keptImages<ReturnType<typeof made>>(3);
    for (const name of ["a", "b"]) kept.get(name, () => made(name, freed));
    kept.clear();
    expect(freed.sort()).toEqual(["a", "b"]);
  });

  it("keeps nothing made for nothing", () => {
    const kept = keptImages<ReturnType<typeof made>>(3);
    expect(kept.get("a", () => null)).toBeNull();
  });

  it("hands what it lets go of to be retired, so it isn't freed while a frame still draws it", () => {
    const freed: string[] = [];
    const retired: (() => void)[] = [];
    const kept = keptImages<ReturnType<typeof made>>(1, (dispose) => retired.push(dispose));
    for (const name of ["a", "b"]) kept.get(name, () => made(name, freed));
    expect(freed).toEqual([]);
    retired.forEach((dispose) => dispose());
    expect(freed).toEqual(["a"]);
  });

  it("retires everything it holds when it's done with", () => {
    const freed: string[] = [];
    const retired: (() => void)[] = [];
    const kept = keptImages<ReturnType<typeof made>>(3, (dispose) => retired.push(dispose));
    kept.get("a", () => made("a", freed));
    kept.clear();
    expect(freed).toEqual([]);
    expect(retired).toHaveLength(1);
  });
});
