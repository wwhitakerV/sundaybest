/**
 * The red mist within the broken shell: drawn once per plan into a small
 * image (`makeMist`) — never worked out afresh each frame — which both the
 * cloud behind the pieces and the mist each piece is seen through
 * (`PIECE_SKSL`) read, so the red on a piece always matches the cloud round it.
 */

/** How far the mist reaches from the middle, against the opened planet's radius. */
export const MIST_REACH = 1.1;

/** The mist's image, square: across, three times the mist's reach. */
export const MIST_SIZE = 384;

/** The mist's own lumps for a plan, by how its cracks are turned. */
export function mistSeed(crackAround: number): number {
  return crackAround * 10;
}

/**
 * SkSL: how thick the mist is (0–1) at `q` — its place on the screen against
 * the mist's reach — for lumps `seed`: layered noise, thinning out from the
 * middle, its edge pushed in and out by the lumps.
 */
export const MIST_SKSL = `
const float MIST_REACH = ${MIST_REACH};
float mistHash(float2 p) {
  return fract(sin(dot(p, float2(127.1, 311.7))) * 43758.5453);
}
float mistNoise(float2 p) {
  float2 i = floor(p);
  float2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mistHash(i), mistHash(i + float2(1.0, 0.0)), f.x),
             mix(mistHash(i + float2(0.0, 1.0)), mistHash(i + float2(1.0, 1.0)), f.x), f.y);
}
float mistClouds(float2 p) {
  float sum = 0.0;
  float weight = 0.5;
  for (int k = 0; k < 5; k++) {
    sum += weight * mistNoise(p);
    p = p * 2.03 + float2(17.1, 9.3);
    weight *= 0.5;
  }
  return sum;
}
float mistDensity(float2 q, float seed) {
  float away = length(q);
  if (away > 1.5) return 0.0;
  float lumps = mistClouds(q * 2.2 + seed);
  float wisps = mistClouds(q * 4.7 - seed * 1.3);
  return smoothstep(1.35, 0.0, away + (lumps - 0.5) * 0.9) * (0.45 + 0.75 * wisps);
}
`;
