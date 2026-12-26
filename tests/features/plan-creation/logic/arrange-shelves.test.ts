import { arrangeShelves } from "@/features/plan-creation/logic/arrange-shelves";

const sermon = (id: string) => ({ id });
const ids = (list: readonly { id: string }[]) => list.map((item) => item.id);
/** The library, newest first: s1 is the newest. */
const library = Array.from({ length: 30 }, (_, n) => sermon(`s${n + 1}`));

describe("arrangeShelves", () => {
  it("fills For you, then Popular, then New, and leaves the rest for More", () => {
    const shelves = arrangeShelves({
      sermons: library.slice(0, 6),
      popularIds: ["s5", "s6"],
      forYou: [sermon("s4")],
    });
    expect(ids(shelves.forYou)).toEqual(["s4"]);
    expect(ids(shelves.popular)).toEqual(["s5", "s6"]);
    expect(ids(shelves.fresh)).toEqual(["s1", "s2", "s3"]);
    expect(ids(shelves.more)).toEqual([]);
  });

  it("never shows a sermon twice", () => {
    const shelves = arrangeShelves({
      sermons: library,
      popularIds: ["s1", "s2", "s3"],
      forYou: [sermon("s2"), sermon("s9")],
    });
    const shown = [shelves.forYou, shelves.popular, shelves.fresh, shelves.more].flatMap(ids);
    expect(new Set(shown).size).toBe(shown.length);
    expect(shown).toHaveLength(library.length);
  });

  it("keeps each shelf to twelve, the rest going to More, newest first", () => {
    const shelves = arrangeShelves({ sermons: library, popularIds: [], forYou: [] });
    expect(ids(shelves.fresh)).toEqual(ids(library.slice(0, 12)));
    expect(ids(shelves.more)).toEqual(ids(library.slice(12)));
  });

  it("keeps For you to twelve too", () => {
    const shelves = arrangeShelves({ sermons: library, popularIds: [], forYou: library });
    expect(ids(shelves.forYou)).toEqual(ids(library.slice(0, 12)));
  });

  it("leaves out a popular id the gallery doesn't hold", () => {
    const shelves = arrangeShelves({
      sermons: library.slice(0, 2),
      popularIds: ["gone", "s2"],
      forYou: [],
    });
    expect(ids(shelves.popular)).toEqual(["s2"]);
  });
});
