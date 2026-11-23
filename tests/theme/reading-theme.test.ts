import { READING_PAPERS, getReadingTheme } from "@/theme";
import { darkTheme, lightTheme } from "@/theme/tokens";

/** WCAG contrast ratio between two hex colours. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((at) => {
      const channel = parseInt(hex.slice(at, at + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (bl ?? 0);
  };
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}

describe("READING_PAPERS", () => {
  it("lists the four papers in order, with their labels", () => {
    expect(READING_PAPERS.map(({ id, label }) => [id, label])).toEqual([
      ["cloud", "Cloud"],
      ["cream", "Cream"],
      ["strato", "Strato"],
      ["night", "Night"],
    ]);
  });

  it("gives every paper a colour of its own", () => {
    const colours = READING_PAPERS.map(({ theme }) => theme.colors.background);

    expect(new Set(colours).size).toBe(READING_PAPERS.length);
  });
});

describe("getReadingTheme", () => {
  it("is the light theme itself on cloud", () => {
    expect(getReadingTheme("cloud")).toBe(lightTheme);
  });

  it("is the dark theme itself on night", () => {
    expect(getReadingTheme("night")).toBe(darkTheme);
  });

  it("reads cream on a light theme of its own: its own ink, surface and rules", () => {
    const cream = getReadingTheme("cream");

    expect(cream.name).toBe("light");
    expect(cream.colors.text).not.toBe(lightTheme.colors.text);
    expect(cream.colors.surface).not.toBe(lightTheme.colors.surface);
    expect(cream.colors.divider).not.toBe(lightTheme.colors.divider);
  });

  it("reads strato on a dark theme of its own: its own ink, surface and rules", () => {
    const strato = getReadingTheme("strato");

    expect(strato.name).toBe("dark");
    expect(strato.colors.text).not.toBe(darkTheme.colors.text);
    expect(strato.colors.surface).not.toBe(darkTheme.colors.surface);
    expect(strato.colors.divider).not.toBe(darkTheme.colors.divider);
  });

  // The Read step's body is set in `textInactive`, on the page: it must read as body text on every paper.
  it.each(READING_PAPERS)("sets the reading's body at 7:1 or better on $id", ({ theme }) => {
    expect(contrast(theme.colors.textInactive, theme.colors.background)).toBeGreaterThanOrEqual(7);
  });

  it.each(READING_PAPERS)("keeps SundayBest red for the step you're on, on $id", ({ id }) => {
    expect(getReadingTheme(id).colors.accent).toBe(lightTheme.colors.accent);
  });
});
