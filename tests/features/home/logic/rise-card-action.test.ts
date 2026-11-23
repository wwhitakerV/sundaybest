import { riseCardAction } from "@/features/home/logic/rise-card-action";

describe("riseCardAction", () => {
  it("teaches the game first: How to play, until the practice is done", () => {
    expect(riseCardAction({ practiceDone: false, played: false })).toEqual({
      kind: "how-to-play",
      label: "How to play",
      howToLink: false,
    });
  });

  it("plays today's six once the practice is done, How to play kept as a link", () => {
    expect(riseCardAction({ practiceDone: true, played: false })).toEqual({
      kind: "play",
      label: "Play today's six",
      howToLink: true,
    });
  });

  it("shows today's result once it's played", () => {
    expect(riseCardAction({ practiceDone: true, played: true })).toEqual({
      kind: "result",
      label: "See your result",
      howToLink: true,
    });
  });

  it("waits on the phone before it says which: How to play, never a wrong Play", () => {
    expect(riseCardAction({ practiceDone: null, played: false }).kind).toBe("how-to-play");
  });

  it("shows today's result for anyone who's played today, practice or not", () => {
    expect(riseCardAction({ practiceDone: false, played: true }).kind).toBe("result");
  });
});
