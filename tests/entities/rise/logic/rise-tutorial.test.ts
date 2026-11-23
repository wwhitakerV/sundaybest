import {
  RISE_TUTORIAL_MARKS,
  RISE_TUTORIAL_PAIR,
  TUTORIAL,
  tutorialAt,
} from "@/entities/rise/logic/rise-tutorial";

describe("tutorialAt", () => {
  it("rises first, saying what the game is for", () => {
    expect(tutorialAt(1000, 0)).toMatchObject({ phase: "rise", caption: 0, gameMs: 1000 });
  });

  it("freezes the board while the finger acts", () => {
    expect(tutorialAt(TUTORIAL.riseUntil + 100, 0)).toMatchObject({
      phase: "freeze",
      caption: 1,
      gameMs: TUTORIAL.riseUntil,
    });
    expect(tutorialAt(TUTORIAL.freezeUntil - 1, 0).gameMs).toBe(TUTORIAL.riseUntil);
  });

  it("plays on at the game's own speed after the freeze, to the line", () => {
    const at = tutorialAt(TUTORIAL.freezeUntil + 1000, 0);
    expect(at).toMatchObject({ phase: "line", caption: 2 });
    expect(at.gameMs).toBe(TUTORIAL.riseUntil + 1000);
  });

  it("reaches the line in the line's phase", () => {
    const lock = TUTORIAL.freezeUntil + (5000 - TUTORIAL.riseUntil);
    expect(lock).toBeLessThan(TUTORIAL.lineUntil);
    expect(tutorialAt(lock, 0).phase).toBe("line");
  });

  it("tells the whole game last, then rests with no caption", () => {
    expect(tutorialAt(TUTORIAL.lineUntil + 10, 0)).toMatchObject({ phase: "tally", caption: 3 });
    expect(tutorialAt(TUTORIAL.tallyUntil + 10, 0)).toMatchObject({ phase: "rest", caption: -1 });
  });
});

describe("the finger", () => {
  it("is away while the board rises", () => {
    expect(tutorialAt(1000, 0).pen).toBeNull();
  });

  it("draws on the wrong answer during the freeze", () => {
    const pen = tutorialAt((TUTORIAL.strokeFrom + TUTORIAL.strokeTo) / 2, 0).pen;
    expect(pen).toMatchObject({ side: "wrong", drawing: true });
    expect(pen!.share).toBeGreaterThan(0);
    expect(pen!.share).toBeLessThan(1);
  });

  it("taps the right answer without drawing on it", () => {
    const pen = tutorialAt((TUTORIAL.tapFrom + TUTORIAL.tapTo) / 2, 0).pen;
    expect(pen).toMatchObject({ side: "right", drawing: false });
    expect(pen!.ripple).toBeGreaterThan(0);
  });

  it("is gone once the board plays on", () => {
    expect(tutorialAt(TUTORIAL.freezeUntil + 10, 0).pen).toBeNull();
  });
});

describe("the mark", () => {
  it("is different on each loop, then comes round again", () => {
    expect(tutorialAt(0, 0).mark).not.toBe(tutorialAt(0, 1).mark);
    expect(tutorialAt(0, RISE_TUTORIAL_MARKS.length).mark).toBe(tutorialAt(0, 0).mark);
  });

  it("stays on the balloon: every point within its outline's shares", () => {
    for (const mark of RISE_TUTORIAL_MARKS) {
      expect(mark.every((value) => value >= -1 && value <= 1)).toBe(true);
    }
  });

  it("crosses out the wrong answer of its pair", () => {
    expect(RISE_TUTORIAL_PAIR.answers[RISE_TUTORIAL_PAIR.right]).toBe("Sun");
  });
});
