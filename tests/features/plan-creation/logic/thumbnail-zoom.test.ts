import {
  flightFrame,
  isInView,
  previewArtRect,
} from "@/features/plan-creation/logic/thumbnail-zoom";

const THUMB = { x: 24, y: 400, width: 240, height: 135, radius: 16 };
const ART = { x: 24, y: 120, width: 342, height: 192.375, radius: 16 };

describe("previewArtRect", () => {
  it("is the page's width inside its inset, 16:9, at the top of what scrolls", () => {
    expect(previewArtRect({ pageWidth: 390, inset: 24, top: 120, radius: 16 })).toEqual(ART);
  });
});

describe("flightFrame", () => {
  it("sits exactly on the thumbnail at the start and the page's artwork at the end", () => {
    expect(flightFrame(THUMB, ART, 0)).toEqual(THUMB);
    expect(flightFrame(THUMB, ART, 1)).toEqual(ART);
  });

  it("grows evenly in between, corners and all", () => {
    expect(flightFrame({ ...THUMB, radius: 10 }, ART, 0.5)).toEqual({
      x: 24,
      y: 260,
      width: 291,
      height: 163.6875,
      radius: 13,
    });
  });
});

describe("isInView", () => {
  it("flies from a thumbnail on the screen", () => {
    expect(isInView(THUMB, 844)).toBe(true);
  });

  it("never from one scrolled off either end, or unmeasured", () => {
    expect(isInView({ ...THUMB, y: -200 }, 844)).toBe(false);
    expect(isInView({ ...THUMB, y: 900 }, 844)).toBe(false);
    expect(isInView({ ...THUMB, width: 0, height: 0 }, 844)).toBe(false);
  });
});
