import {
  inscription,
  inscriptionAxis,
  type InscriptionTexts,
} from "@/entities/sculpture/logic/sculpture-inscription";
import type { SculptureProgress } from "@/entities/sculpture/logic/sculpture-recipe";

const PRAYER =
  "Lord, you have poured out your Spirit on all who call on your name. Make us bold witnesses in our homes and our streets, and keep us waiting on you in prayer.";

/** A day's texts, as a plan would have them. */
function texts(lengthDays: number, reflect = true): InscriptionTexts {
  return Object.fromEntries(
    Array.from({ length: lengthDays }, (_, index) => [
      index + 1,
      {
        scripture: [`Acts ${index + 1}:4–8`, "Joel 2:28"],
        pray: PRAYER,
        ...(reflect && {
          reflect: ["Where am I waiting instead of going? Where am I going without waiting?"],
        }),
      },
    ]),
  );
}

function all(lengthDays: number): SculptureProgress {
  return Object.fromEntries(
    Array.from({ length: lengthDays }, (_, index) => [
      index + 1,
      ["read", "scripture", "pray", "reflect", "quickCheck"] as const,
    ]),
  );
}

const flat = (bands: string[][]) => bands.flat().join("");
const inked = (bands: string[][]) => flat(bands).replace(/ /g, "").length;

describe("inscription", () => {
  it("is three bands of three lines, every line the same length", () => {
    const bands = inscription({ lengthDays: 7, texts: texts(7), progress: all(7) });
    expect(bands).toHaveLength(3);
    for (const band of bands) {
      expect(band).toHaveLength(3);
      for (const line of band) expect(line).toHaveLength(bands[0]?.[0]?.length ?? -1);
    }
  });

  it("is blank before anything is done", () => {
    expect(inked(inscription({ lengthDays: 7, texts: texts(7), progress: {} }))).toBe(0);
  });

  it("inscribes a day's Scripture references once its Scripture is done", () => {
    const bands = inscription({ lengthDays: 3, texts: texts(3), progress: { 1: ["scripture"] } });
    expect(flat(bands)).toContain("ACTS 1:4–8 · JOEL 2:28");
  });

  it("chops a prayer into short runs of words, in capitals", () => {
    const bands = inscription({ lengthDays: 7, texts: texts(7), progress: { 1: ["pray"] } });
    expect(flat(bands)).toContain("LORD, YOU HAVE POURED · OUT YOUR SPIRIT ON");
  });

  it("leaves Reflect's place blank when nothing was written", () => {
    const written = inscription({ lengthDays: 7, texts: texts(7), progress: { 1: ["reflect"] } });
    const unwritten = inscription({
      lengthDays: 7,
      texts: texts(7, false),
      progress: { 1: ["reflect"] },
    });
    expect(inked(written)).toBeGreaterThan(0);
    expect(inked(unwritten)).toBe(0);
  });

  it("inscribes nothing for Devotion or Quick Check", () => {
    const bands = inscription({
      lengthDays: 7,
      texts: texts(7),
      progress: { 1: ["read", "quickCheck"] },
    });
    expect(inked(bands)).toBe(0);
  });

  it("never moves a letter already inscribed, whatever order steps are done in", () => {
    const before = flat(inscription({ lengthDays: 3, texts: texts(3), progress: { 2: ["pray"] } }));
    const after = flat(
      inscription({
        lengthDays: 3,
        texts: texts(3),
        progress: { 2: ["pray"], 1: ["scripture", "reflect"] },
      }),
    );
    const kept = [...before].map((letter, index) => (letter === " " ? " " : after[index])).join("");
    expect(kept).toBe(before);
    expect(after).not.toBe(before);
  });

  it("fills the middle band first", () => {
    const bands = inscription({
      lengthDays: 7,
      texts: texts(7),
      progress: { 1: ["scripture", "pray"] },
    });
    expect(inked([bands[0] ?? []])).toBeGreaterThan(0);
    expect(inked(bands.slice(1))).toBe(0);
  });

  it("fills half its room by the end: the middle band and part of the next, never the last", () => {
    const bands = inscription({ lengthDays: 7, texts: texts(7), progress: all(7) });
    expect(inked([bands[0] ?? []])).toBeGreaterThan(0);
    expect(inked([bands[1] ?? []])).toBeGreaterThan(0);
    expect(inked([bands[2] ?? []])).toBe(0);
  });

  it("reaches all three bands when told to fill most of its room, never filling them", () => {
    const bands = inscription({ lengthDays: 7, texts: texts(7), progress: all(7), fill: 0.85 });
    for (const band of bands) expect(inked([band])).toBeGreaterThan(0);
    expect(flat(bands).endsWith("    ")).toBe(true);
  });

  it("inscribes a one-day plan about as fully as a seven-day one", () => {
    const one = inked(inscription({ lengthDays: 1, texts: texts(1), progress: all(1) }));
    const seven = inked(inscription({ lengthDays: 7, texts: texts(7), progress: all(7) }));
    expect(one / seven).toBeGreaterThan(0.6);
  });

  it("inscribes nothing for a day that has no words", () => {
    const bands = inscription({ lengthDays: 2, texts: {}, progress: all(2) });
    expect(inked(bands)).toBe(0);
  });

  it("cuts a word too long for its place to fit", () => {
    const long = { 1: { pray: "AMEN".repeat(200) } };
    const bands = inscription({ lengthDays: 1, texts: long, progress: { 1: ["pray"] } });
    expect(inked(bands)).toBeGreaterThan(300);
    expect(bands.flat().every((line) => line.length === bands[0]?.[0]?.length)).toBe(true);
  });
});

describe("inscriptionAxis", () => {
  const PLAN = "00000000-0000-4000-8000-0000000003e8";

  it("is the same for a plan every time", () => {
    expect(inscriptionAxis(PLAN, 1)).toEqual(inscriptionAxis(PLAN, 1));
  });

  it("is a direction: one long", () => {
    const { x, y, z } = inscriptionAxis(PLAN, 1);
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 9);
  });

  it("tips each plan's bands its own way, at angles all round", () => {
    const axes = Array.from({ length: 40 }, (_, index) =>
      inscriptionAxis(`00000000-0000-4000-8000-${String(index).padStart(12, "0")}`, 1),
    );
    expect(new Set(axes.map((axis) => axis.x.toFixed(6))).size).toBe(40);
    for (const pick of ["x", "y", "z"] as const) {
      expect(axes.some((axis) => axis[pick] > 0.5)).toBe(true);
      expect(axes.some((axis) => axis[pick] < -0.5)).toBe(true);
    }
  });
});

describe("how full the inscription gets", () => {
  const filled = (fill: number, lengthDays = 7) =>
    inscription({ lengthDays, texts: texts(lengthDays), progress: all(lengthDays), fill });

  it("fills half its room when nothing's said", () => {
    const told = inscription({ lengthDays: 7, texts: texts(7), progress: all(7) });
    expect(told).toEqual(filled(0.5));
  });

  it("fills only part of the middle band when it's told to fill little", () => {
    const bands = filled(0.2);
    expect(inked([bands[0] ?? []])).toBeGreaterThan(0);
    expect(inked(bands.slice(1))).toBe(0);
  });

  it("fills more the more it's told to", () => {
    expect(inked(filled(0.9))).toBeGreaterThan(inked(filled(0.5)));
  });

  it("never runs past its three bands, however full", () => {
    const bands = filled(1);
    expect(bands).toHaveLength(3);
    for (const band of bands)
      for (const line of band) expect(line).toHaveLength(bands[0]?.[0]?.length ?? -1);
  });
});
