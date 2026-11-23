import {
  getArtworkStretch,
  getBarRange,
  getBarWordsOpacity,
  getCollapse,
  getFlightRect,
  getHeadOpacity,
  getMastheadOpacity,
  type StudyScrollGeometry,
} from "@/features/home/logic/study-scroll";

/** A 393pt phone: the artwork 345 wide, 24 in from each edge, under the masthead. */
const geometry: StudyScrollGeometry = {
  artworkLeft: 24,
  artworkTop: 130,
  artworkWidth: 345,
  artworkHeight: 194,
  headTop: 100,
  wordsTop: 340,
  continueTop: 460,
  mastheadBottom: 80,
  barBottom: 107,
};
/** How far it can grow before it reaches the screen's edges. */
const EDGE_SCALE = (345 + 24 * 2) / 345;

describe("getArtworkStretch", () => {
  it("doesn't grow at rest, nor as the page scrolls up", () => {
    expect(getArtworkStretch(0, geometry)).toBe(1);
    expect(getArtworkStretch(120, geometry)).toBe(1);
  });

  it("grows as the page is pulled down", () => {
    expect(getArtworkStretch(-40, geometry)).toBeGreaterThan(1);
  });

  it("gives way more as the pull goes on, as iOS's rubber band does", () => {
    const first = getArtworkStretch(-40, geometry) - 1;
    const next = getArtworkStretch(-80, geometry) - getArtworkStretch(-40, geometry);
    expect(next).toBeLessThan(first);
  });

  it("never grows past the screen's edges, however far it's pulled", () => {
    expect(getArtworkStretch(-2000, geometry)).toBeLessThanOrEqual(EDGE_SCALE);
  });
});

describe("getBarRange", () => {
  it("starts the hand-off as the page starts to climb", () => {
    expect(getBarRange(geometry, 0.15).start).toBe(0);
  });

  it("ends it as the artwork's foot reaches the bar", () => {
    expect(getBarRange(geometry, 0.15).end).toBeCloseTo((130 + 194 - 107) / 0.85);
  });
});

describe("getFlightRect", () => {
  const from = { x: 24, y: 130, width: 345, height: 194 };
  const to = { x: 24, y: 71, width: 64, height: 36 };

  it("is the artwork at the start and the thumbnail at the end", () => {
    expect(getFlightRect(0, from, to)).toEqual(from);
    expect(getFlightRect(1, from, to)).toEqual(to);
  });

  it("sets off gently, behind an even pace", () => {
    expect(getFlightRect(0.2, from, to).width).toBeGreaterThan(345 + (64 - 345) * 0.2);
  });
});

describe("getCollapse", () => {
  it("shows the words whole while they're well below the bar", () => {
    expect(getCollapse(0, geometry.wordsTop, geometry)).toBe(1);
  });

  it("fades them over a long stretch as they near it", () => {
    // 33pt from the bar: well into the fade, but not gone.
    expect(getCollapse(200, geometry.wordsTop, geometry)).toBeCloseTo(33 / 180);
  });

  it("has them gone once they reach it", () => {
    expect(getCollapse(260, geometry.wordsTop, geometry)).toBe(0);
  });
});

describe("getMastheadOpacity", () => {
  it("is whole with the page at rest", () => {
    expect(getMastheadOpacity(0, geometry)).toBe(1);
  });

  it("fades as the double rule rises toward the paint", () => {
    // The rule is 20 under the wordmark's foot: halfway there, half faded.
    expect(getMastheadOpacity(10, geometry)).toBeCloseTo(0.5);
  });

  it("is gone the moment the rule touches the paint", () => {
    expect(getMastheadOpacity(20, geometry)).toBe(0);
  });

  it("is whole before the rule's been measured", () => {
    expect(getMastheadOpacity(50, { ...geometry, headTop: 0 })).toBe(1);
  });
});

describe("getBarWordsOpacity", () => {
  const PARALLAX = 0.15;

  it("waits until the double rule reaches the top of the screen", () => {
    expect(getBarWordsOpacity(geometry.headTop - 1, geometry, PARALLAX)).toBe(0);
  });

  it("comes in as the artwork goes on up into the bar", () => {
    const { end } = getBarRange(geometry, PARALLAX);
    const middle = (geometry.headTop + end) / 2;
    expect(getBarWordsOpacity(middle, geometry, PARALLAX)).toBeCloseTo(0.5);
  });

  it("is whole once the artwork's in the bar", () => {
    const { end } = getBarRange(geometry, PARALLAX);
    expect(getBarWordsOpacity(end, geometry, PARALLAX)).toBe(1);
  });
});

describe("getHeadOpacity", () => {
  it("is whole with the page at rest", () => {
    expect(getHeadOpacity(0, geometry, 1)).toBe(1);
  });

  it("gives way as the artwork's pulled down into it", () => {
    expect(getHeadOpacity(0, geometry, 1.03)).toBeCloseTo(0.5);
    expect(getHeadOpacity(0, geometry, 1.1)).toBe(0);
  });

  it("dissolves with the words as they reach the bar", () => {
    expect(getHeadOpacity(260, geometry, 1)).toBe(0);
  });
});
