import { parseRiseParams, riseHref } from "@/entities/rise/routes";

describe("riseHref", () => {
  it("opens the game", () => {
    expect(riseHref()).toEqual({ pathname: "/rise", params: {} });
  });

  it("opens the game on How to play", () => {
    expect(riseHref("how-to-play")).toEqual({
      pathname: "/rise",
      params: { intro: "how-to-play" },
    });
  });
});

describe("parseRiseParams", () => {
  it("reads How to play", () => {
    expect(parseRiseParams({ intro: "how-to-play" })).toEqual({ intro: "how-to-play" });
  });

  it("opens plainly without an intro", () => {
    expect(parseRiseParams({})).toEqual({ intro: null });
  });

  it("ignores an intro it doesn't know", () => {
    expect(parseRiseParams({ intro: "anything" })).toEqual({ intro: null });
  });

  it("ignores params that aren't an object", () => {
    expect(parseRiseParams(null)).toEqual({ intro: null });
  });
});
