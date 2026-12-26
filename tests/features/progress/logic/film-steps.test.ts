import type { FilmScene } from "@/features/progress/logic/film";
import { filmStep, tapsMoveOn } from "@/features/progress/logic/film-steps";

/** Three scenes, 1s, 3s and 3s long, each written 0.5s before its 2.5s hold — and the end card. */
const FILM = {
  starts: [0, 1000, 4000, 7000],
  written: [500, 500, 500, 1500],
  tappable: [true, true, true, false],
};

describe("filmStep", () => {
  it("goes forward to the very start of a scene not seen yet, so it plays as it comes", () => {
    expect(filmStep(1200, "forward", FILM)).toBe(4000);
  });

  it("goes forward mid-typing, never waiting for the words", () => {
    expect(filmStep(1001, "forward", FILM)).toBe(4000);
  });

  it("goes back to the scene before already written: no wash, no typing", () => {
    expect(filmStep(4200, "back", FILM)).toBe(1000 + 500);
  });

  it("plays a scene from its start going forward, even one seen before", () => {
    expect(filmStep(1600, "forward", FILM)).toBe(4000);
  });

  it("does nothing going back from the first scene", () => {
    expect(filmStep(300, "back", FILM)).toBeNull();
  });

  it("does nothing on a scene that takes no taps: the question, the end card", () => {
    expect(filmStep(7200, "back", FILM)).toBeNull();
    expect(filmStep(7200, "forward", FILM)).toBeNull();
  });
});

describe("tapsMoveOn", () => {
  const scene = (kind: FilmScene["kind"]): FilmScene => ({
    key: kind,
    field: "red",
    kind,
    lines: [],
  });

  it("lets the told scenes be tapped through", () => {
    expect(tapsMoveOn(scene("opening"))).toBe(true);
    expect(tapsMoveOn(scene("story"))).toBe(true);
  });

  it("leaves the question to its own buttons", () => {
    expect(tapsMoveOn(scene("carry"))).toBe(false);
  });

  it("leaves the end card to its own buttons", () => {
    expect(tapsMoveOn(scene("end"))).toBe(false);
  });
});
