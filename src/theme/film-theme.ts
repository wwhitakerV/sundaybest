import type { Theme } from "./tokens";

/** A field of colour "What you covered" lays a scene on. */
export type FilmField = "red" | "redLight" | "blue" | "paper" | "white";

/**
 * The theme for a scene of "What you covered" on its `field`: that colour as
 * the page, and the field's own ink as the text, muted and faint for what's
 * quieter, and as the chrome — white on the reds, cream on the evening blue,
 * ink on cream. Scope a scene with it (`ThemeScope`) and its words follow.
 * `white` is the app's own page and ink, its faint (`textInactive`) a
 * faint black, so the film's bars read on it. The close is just its X in
 * the field's ink (`chromeIcon`). Built once per base theme and field.
 */
export function getFilmTheme(base: Theme, field: FilmField): Theme {
  let byBase = FILM_THEMES.get(base);
  if (!byBase) {
    byBase = new Map();
    FILM_THEMES.set(base, byBase);
  }
  const cached = byBase.get(field);
  if (cached) return cached;
  const built = buildFilmTheme(base, field);
  byBase.set(field, built);
  return built;
}

const FILM_THEMES = new WeakMap<Theme, Map<FilmField, Theme>>();

function buildFilmTheme(base: Theme, field: FilmField): Theme {
  if (field === "white") {
    const { colors, palette } = base;
    return {
      ...base,
      colors: {
        ...colors,
        // How far the film's played: black over faint grey, never over the page's dark grey.
        textInactive: palette.blackFaint,
      },
    };
  }
  const ink = inkFor(base.palette, field);
  return {
    ...base,
    colors: {
      ...base.colors,
      background: ink.page,
      text: ink.text,
      textMuted: ink.muted,
      textSupporting: ink.muted,
      textInactive: ink.faint,
      chromeIcon: ink.text,
      divider: ink.faint,
      hairline: ink.faint,
      accent: ink.mark,
    },
  };
}

type Ink = { page: string; text: string; muted: string; faint: string; mark: string };

/** Each field's colour and its ink: white on the reds, cream on the evening blue, ink on cream. */
function inkFor(p: Theme["palette"], field: Exclude<FilmField, "white">): Ink {
  const onRed = { text: p.white, muted: p.whiteMuted, faint: p.whiteFaint, mark: p.white };
  switch (field) {
    case "red":
      return { page: p.red, ...onRed };
    case "redLight":
      return { page: p.filmRedLight, ...onRed };
    case "blue":
      return {
        page: p.vesper,
        text: p.folioPaper,
        muted: p.folioPaperMuted,
        faint: p.folioPaperRuleFaint,
        mark: p.red,
      };
    case "paper":
      return {
        page: p.folioPaper,
        text: p.ink,
        muted: p.blackMuted,
        faint: p.blackFaint,
        mark: p.red,
      };
  }
}
