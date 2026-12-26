import { getFilmTheme, type FilmField } from "@/theme/film-theme";
import { lightTheme } from "@/theme/tokens";

const { palette } = lightTheme;

describe("getFilmTheme", () => {
  it.each<[FilmField, string, string]>([
    ["red", palette.red, palette.white],
    ["redLight", palette.filmRedLight, palette.white],
    ["blue", palette.vesper, palette.folioPaper],
    ["paper", palette.folioPaper, palette.ink],
  ])("lays the %s field down as the page, its own ink as the text", (field, page, ink) => {
    const colors = getFilmTheme(lightTheme, field).colors;
    expect(colors.background).toBe(page);
    expect(colors.text).toBe(ink);
  });

  it("leaves the white field as the app's own page and ink", () => {
    const colors = getFilmTheme(lightTheme, "white").colors;
    expect(colors.background).toBe(lightTheme.colors.background);
    expect(colors.text).toBe(lightTheme.colors.text);
  });

  it("draws the white field's bars in black over faint grey, so how far it's played can be told", () => {
    const colors = getFilmTheme(lightTheme, "white").colors;
    expect(colors.text).toBe(palette.black);
    expect(colors.textInactive).toBe(palette.blackFaint);
  });

  it("keeps a word that must stand out apart from the field's ink", () => {
    const colors = getFilmTheme(lightTheme, "paper").colors;
    expect(colors.accent).not.toBe(colors.text);
  });

  it("is the same theme each time, so a scene never redraws for it", () => {
    expect(getFilmTheme(lightTheme, "blue")).toBe(getFilmTheme(lightTheme, "blue"));
  });
});
