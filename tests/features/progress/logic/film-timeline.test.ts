import type { FilmScene } from "@/features/progress/logic/film";
import {
  filmTimeline,
  heldAt,
  carryActionsAt,
  lineStarts,
  nextFilmTime,
  planetShown,
  sceneAt,
  typedAt,
} from "@/features/progress/logic/film-timeline";
import { motion } from "@/theme";
import { RIBBON_WINDOW } from "@/ui/ribbon/ribbon";

const { film } = motion;

const scene = (key: string, texts: string[], kind: FilmScene["kind"] = "story"): FilmScene => ({
  key,
  field: "red",
  kind,
  lines: texts.map((text, index) => ({ key: `${key}-${index}`, text, kind: "filmLine" })),
});

describe("lineStarts", () => {
  it("starts the first line once the wash is under way, the next a beat after the last is typed", () => {
    const starts = lineStarts(scene("a", ["Four", "words"]));
    expect(starts[0]).toBe(film.wordsAfterWashMs);
    expect(starts[1]).toBe(
      film.wordsAfterWashMs + (4 + RIBBON_WINDOW) * film.letterMs + film.lineGapMs,
    );
  });

  it("starts typing a screen that carries on a day once its line's faded in, never waiting on a wash", () => {
    expect(lineStarts({ ...scene("a", ["Next"]), continues: true })[0]).toBe(film.beatFadeMs);
  });

  it("types a reader's own words slower", () => {
    const slow: FilmScene = {
      ...scene("a", []),
      lines: [
        { key: "a", text: "abc", kind: "filmLine", slow: true },
        { key: "b", text: "d", kind: "filmLine" },
      ],
    };
    expect(lineStarts(slow)[1]).toBe(
      film.wordsAfterWashMs + (3 + RIBBON_WINDOW) * film.wordsLetterMs + film.lineGapMs,
    );
  });
});

describe("filmTimeline", () => {
  it("gives a scene with more to type more time", () => {
    const { lengths } = filmTimeline([scene("a", ["Hi"]), scene("b", ["A much longer line"])]);
    expect(lengths[1]).toBeGreaterThan(lengths[0] ?? 0);
  });

  it("types the plan's name in once the flood's in, then holds it 2.5 seconds", () => {
    const caption = "A plan with a long enough title to type for a while";
    const opening: FilmScene = { ...scene("opening", [], "opening"), caption };
    const { lengths } = filmTimeline([opening, scene("end", [], "end")]);
    expect(lengths[0]).toBe(
      film.flood.ms + (caption.length + RIBBON_WINDOW) * film.letterMs + 2500,
    );
  });

  it("moves on from a told scene 2.5 full seconds after its writing's done", () => {
    const told = scene("b", ["Hi"]);
    const { lengths, written } = filmTimeline([told, scene("end", [], "end")]);
    expect(written[0]).toBe(typedAt(told));
    expect(lengths[0]).toBe(typedAt(told) + 2500);
  });

  it("lays the scenes end to end, the opening as long as the planet is held", () => {
    const { starts, lengths } = filmTimeline([
      scene("opening", [], "opening"),
      scene("b", ["Hi"]),
      scene("end", [], "end"),
    ]);
    expect(lengths[0]).toBe(film.enterMs + 2500);
    expect(starts).toEqual([0, lengths[0], (lengths[0] ?? 0) + (lengths[1] ?? 0)]);
  });

  it("knows when each scene's all there, its writing done", () => {
    const { written } = filmTimeline([scene("opening", [], "opening"), scene("end", [], "end")]);
    expect(written).toEqual([film.enterMs, film.washMs + film.endMs]);
  });
});

describe("filmTimeline, the question at the end", () => {
  const carry: FilmScene = {
    key: "carry",
    field: "white",
    kind: "carry",
    lines: [{ key: "question", text: "What will you carry?", kind: "filmStory" }],
    carry: { options: ["One", "Two", "Three"], picked: [] },
  };

  it("waits once the question is asked and its options are all in", () => {
    const { starts, waitAt } = filmTimeline([scene("a", ["Hi"]), carry, scene("end", [], "end")]);
    const asked =
      (starts[1] ?? 0) + (lineStarts(carry)[0] ?? 0) + (20 + RIBBON_WINDOW) * film.letterMs;
    expect(waitAt).toBe(asked + 3 * film.optionStaggerMs + film.optionFadeMs);
  });

  it("waits only once its buttons have fully come in", () => {
    const { starts, waitAt } = filmTimeline([carry, scene("end", [], "end")]);
    expect(waitAt).toBe((starts[0] ?? 0) + carryActionsAt(carry) + film.optionFadeMs);
  });

  it("goes on to the end card a moment after it's answered", () => {
    const { starts, lengths, waitAt } = filmTimeline([carry, scene("end", [], "end")]);
    expect((starts[0] ?? 0) + (lengths[0] ?? 0) - (waitAt ?? 0)).toBe(film.carryLeaveMs);
  });

  it("never waits in a film that asks nothing", () => {
    expect(filmTimeline([scene("a", ["Hi"]), scene("end", [], "end")]).waitAt).toBeNull();
  });
});

describe("nextFilmTime", () => {
  const ends = { endAt: 10_000, waitAt: 6_000 };

  it("runs on by the frame's time", () => {
    expect(nextFilmTime(1_000, 16, { ...ends, answered: false })).toBe(1_016);
  });

  it("holds at the question until it's answered", () => {
    expect(nextFilmTime(5_990, 16, { ...ends, answered: false })).toBe(6_000);
  });

  it("goes on past the question once it's answered", () => {
    expect(nextFilmTime(6_000, 16, { ...ends, answered: true })).toBe(6_016);
  });

  it("goes straight on when it's answered before the question's in", () => {
    expect(nextFilmTime(5_000, 16, { ...ends, answered: true })).toBe(5_016);
  });

  it("keeps real time through a slow frame, never slowing into slow motion", () => {
    expect(nextFilmTime(1_000, 60, { ...ends, answered: false })).toBe(1_060);
  });

  it("never leaps whole scenes after a long gap, the app away", () => {
    expect(nextFilmTime(1_000, 5_000, { ...ends, answered: false })).toBeLessThan(1_200);
  });

  it("held, keeps writing a scene to its end", () => {
    expect(nextFilmTime(1_000, 16, { ...ends, answered: false, heldAt: 2_000 })).toBe(1_016);
  });

  it("held, goes no further than where its writing's done, never moving on", () => {
    expect(nextFilmTime(1_995, 16, { ...ends, answered: false, heldAt: 2_000 })).toBe(2_000);
  });

  it("held once its writing's done, stays where its countdown stopped", () => {
    expect(nextFilmTime(2_600, 16, { ...ends, answered: false, heldAt: 2_000 })).toBe(2_600);
  });

  it("stops at the end card", () => {
    expect(nextFilmTime(9_990, 16, { endAt: 10_000, waitAt: null, answered: false })).toBe(10_000);
  });
});

describe("heldAt", () => {
  it("is where the scene on screen is all written", () => {
    expect(heldAt(1_200, [0, 1_000, 4_000], [500, 700, 500])).toBe(1_700);
  });
});

describe("filmTimeline, the end card", () => {
  it("runs long enough for the white to cover the screen and the card to come fully in", () => {
    const { lengths } = filmTimeline([scene("a", ["Hi"]), scene("end", [], "end")]);
    expect(lengths[1]).toBeGreaterThanOrEqual(film.washMs);
    expect(lengths[1]).toBeGreaterThanOrEqual(film.washMs / 2 + film.endMs);
  });
});

describe("sceneAt", () => {
  const starts = [0, 1000, 2500];

  it("is the scene whose time it is", () => {
    expect(sceneAt(0, starts)).toBe(0);
    expect(sceneAt(999, starts)).toBe(0);
    expect(sceneAt(1000, starts)).toBe(1);
  });

  it("stays on the last scene once it's reached", () => {
    expect(sceneAt(99999, starts)).toBe(2);
  });
});

describe("planetShown", () => {
  const starts = [0, 3000, 8000];
  const lengths = [3000, 5000, film.washMs + film.endMs];

  it("is there from the very start: the film zooms in onto it", () => {
    expect(planetShown(0, starts, lengths)).toBe(1);
  });

  it("fades as the story's first colour washes in", () => {
    expect(planetShown(3000 + film.washMs, starts, lengths)).toBe(0);
  });

  it("comes back for the end card", () => {
    expect(planetShown(8000 + film.washMs + film.endMs, starts, lengths)).toBe(1);
  });

  it("stays when there's nothing between the planet and the end card", () => {
    expect(planetShown(5000, [0, 2300], [2300, 1500])).toBe(1);
  });
});
