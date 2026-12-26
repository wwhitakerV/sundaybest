import { fonts } from "@/theme/fonts";
import { lightTheme } from "@/theme/tokens";

const { typography } = lightTheme;

describe("typography tokens added for the typography family", () => {
  it.each([
    [
      "editorialQuestion",
      { fontFamily: fonts.editorialHeading, fontSize: 24, fontWeight: "500", lineHeight: 32 },
    ],
    ["masthead", { fontFamily: fonts.masthead, fontSize: 16, fontWeight: "500" }],
    [
      "listItemLarge",
      { fontFamily: fonts.uiMedium, fontSize: 20, fontWeight: "500", letterSpacing: -0.2 },
    ],
    [
      "metaLabelTracked",
      { fontFamily: fonts.metaLabel, fontSize: 13, fontWeight: "500", letterSpacing: 1 },
    ],
    [
      "headlineRegular",
      { fontFamily: fonts.ui, fontSize: 24, fontWeight: "400", letterSpacing: -0.24 },
    ],
    ["bodyLoose", { fontFamily: fonts.ui, fontSize: 17, fontWeight: "400", lineHeight: 26 }],
    ["statusTime", { fontFamily: fonts.uiSemibold, fontSize: 17, fontWeight: "600" }],
    [
      "fallbackTitle",
      { fontFamily: fonts.uiSemibold, fontSize: 20, fontWeight: "600", letterSpacing: -0.2 },
    ],
    ["fallbackBody", { fontFamily: fonts.ui, fontSize: 15, fontWeight: "400" }],
    ["fallbackAction", { fontFamily: fonts.uiSemibold, fontSize: 15, fontWeight: "600" }],
  ] as const)("defines %s with its exact value", (token, expected) => {
    expect(new Map(Object.entries(typography)).get(token)).toEqual(expected);
  });
});

describe("the film's type", () => {
  it("sets its largest words in Canela, leaded so iOS never trims their tops", () => {
    const { filmHero } = typography;
    expect(filmHero.fontFamily).toBe(fonts.display);
    expect(filmHero.lineHeight).toBeGreaterThanOrEqual(filmHero.fontSize * 1.25);
  });

  it("sets its lines in Canela Deck, a size under its largest", () => {
    const { filmLine, filmHero } = typography;
    expect(filmLine.fontFamily).toBe(fonts.editorialHeading);
    expect(filmLine.fontSize).toBeLessThan(filmHero.fontSize);
    expect(filmLine.lineHeight).toBeGreaterThanOrEqual(filmLine.fontSize * 1.25);
  });

  it("sets the film's story a size under its short lines, leaded for a few sentences", () => {
    const { filmStory, filmLine } = typography;
    expect(filmStory.fontFamily).toBe(fonts.editorialHeading);
    expect(filmStory.fontSize).toBeLessThan(filmLine.fontSize);
    expect(filmStory.lineHeight).toBeGreaterThanOrEqual(filmStory.fontSize * 1.3);
  });
});
