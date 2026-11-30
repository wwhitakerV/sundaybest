import type { SkImage, SkShader } from "@shopify/react-native-skia";

import type { PlanetLook } from "@/features/progress/components/draw-planet";

const shader = {} as SkShader;

/** A planet's look for drawing tests: whole and plain, every part a stand-in, unless `overrides` say. */
export function buildPlanetLook(overrides: Partial<PlanetLook> = {}): PlanetLook {
  return {
    map: shader,
    reliefFrom: shader,
    reliefTo: shader,
    reliefWidth: 16,
    reliefHeight: 8,
    reliefUnscale: [1, 1, 1],
    reliefDepth: 12,
    textFrom: shader,
    textTo: shader,
    textWidth: 16,
    textHeight: 8,
    textDepth: 6,
    bandEast: [1, 0, 0],
    bandUp: [0, 1, 0],
    bandFront: [0, 0, 1],
    bandSign: 1,
    textSpan: 0.8,
    bandHalf: 0.16,
    cracks: shader,
    crackWidth: 2048,
    crackHeight: 1024,
    crackAround: 0,
    crackMirror: 1,
    crackFlip: 1,
    crackFrom: 0,
    crackTo: 0,
    glow: Float32Array.of(1, 0, 0, 1),
    mistImage: {} as SkImage,
    crossStyle: "ornate",
    crossArt: null,
    mist: shader,
    plates: [],
    openedFrom: 0,
    openedTo: 0,
    brokeAt: null,
    restsAt: null,
    pushes: [],
    spread: 1,
    sprites: null,
    mapWidth: 64,
    mapHeight: 32,
    red: Float32Array.of(1, 0, 0, 1),
    shadow: Float32Array.of(0, 0, 0, 0.1),
    shadowImage: null,
    surface: { bump: 0.35, ambient: 0.6, diffuse: 0.4, rim: 0.9, neutral: 0.6 },
    ...overrides,
  };
}
