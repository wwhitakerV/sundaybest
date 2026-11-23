import type { ReadingPaper } from "@/types/domain";

import { darkTheme, lightTheme, type Theme } from "./tokens";

/**
 * Cream: uncoated book paper — warm, never yellow — with a warm near-black
 * ink, its cards a shade deeper like a printed panel, its rules the paper's
 * own fibre. Built on the light theme; only SundayBest red is the app's.
 */
const cream: Theme = {
  ...lightTheme,
  colors: {
    ...lightTheme.colors,
    background: "#F3EDE1",
    surface: "#EBE4D6",
    text: "#29251F",
    // The reading's own body text.
    textInactive: "#3E372F",
    textSupporting: "#574F44",
    textMuted: "#6B6254",
    chromeTitle: "#6B6254",
    chromeIcon: "#29251F",
    stepLabelActive: "#29251F",
    stepLabelInactive: "#8A8071",
    divider: "#E0D7C6",
    hairline: "#E0D7C6",
    containerBorder: "#DDD3C0",
    edgeOnSurface: "#D3C8B3",
    border: "#D3C8B3",
    borderStrong: "#B9AD97",
    progressTrack: "#D9CFBC",
    sequenceLine: "#D9CFBC",
    skeleton: "#E6DECF",
    controlPrimary: "#29251F",
    onControlPrimary: "#F3EDE1",
  },
};

/**
 * Strato: the deep blue above the clouds — clearly blue beside Night's
 * near-black, deep enough that SundayBest red still stands out on it — with
 * a cool white ink, never pure white, so it doesn't glare; its cards a step
 * lighter, like a raised pane. Built on the dark theme, so the status bar
 * and keyboard read light on it.
 */
const strato: Theme = {
  ...darkTheme,
  colors: {
    ...darkTheme.colors,
    background: "#17233B",
    surface: "#1F2D48",
    text: "#E4E9F3",
    textInactive: "#CCD4E3",
    textSupporting: "#A3AFC6",
    textMuted: "#8B98B0",
    chromeTitle: "#8B98B0",
    chromeIcon: "#E4E9F3",
    stepLabelActive: "#E4E9F3",
    stepLabelInactive: "#7C8AA4",
    divider: "#2A3A57",
    hairline: "#2A3A57",
    containerBorder: "#2C3C5A",
    edgeOnSurface: "#3A4B6B",
    border: "#3A4B6B",
    borderStrong: "#4F6185",
    progressTrack: "#34466A",
    sequenceLine: "#34466A",
    skeleton: "#24334F",
    controlPrimary: "#E4E9F3",
    onControlPrimary: "#17233B",
  },
};

/**
 * The papers the Daily Study can be read on, in the reading sheet's order,
 * each a whole theme: Cloud is the app's own light theme, Night its dark one,
 * and Cream and Strato are designed papers of their own. Fixed, whatever the
 * app's theme.
 */
export const READING_PAPERS: readonly { id: ReadingPaper; label: string; theme: Theme }[] = [
  { id: "cloud", label: "Cloud", theme: lightTheme },
  { id: "cream", label: "Cream", theme: cream },
  { id: "strato", label: "Strato", theme: strato },
  { id: "night", label: "Night", theme: darkTheme },
];
