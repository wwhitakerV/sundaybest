/**
 * The planet shader's carving functions (SkSL, set into `PLANET_EFFECT`'s
 * source): the sculpture's formations read as height, growing from what was
 * there to what's grown, and the inscription's letters cut into them. Uses
 * the shader's `reliefFrom`, `reliefTo`, `textFrom` and `textTo` children
 * and its `grow` and `reliefUnscale` uniforms.
 */
export const CARVING_SKSL = `
// The sculpture's formations, as height: their three channels scaled back up and added
// (RELIEF_CHANNELS), growing from what was there to what's grown.
// A step grows dozens of parts at once, so they rise in waves: the body first, then the
// crests and folds, then the fine marks — each channel over its own stretch of the growth.
float relief(float2 q) {
  float3 before = float3(reliefFrom.eval(q).rgb) * reliefUnscale;
  float3 after = float3(reliefTo.eval(q).rgb) * reliefUnscale;
  float3 waves = float3(smoothstep(0.0, 0.6, grow), smoothstep(0.2, 0.8, grow), smoothstep(0.4, 1.0, grow));
  return dot(mix(before, after, waves), float3(1.0));
}
// The inscription's letters: there (1) or not (0), with a hard, clean edge — each letter's
// soft outline cut sharp right at its middle, worn a little by the plaster's own grain
// (\`wear\`) — the newest coming in with the fine marks.
// How far the letters lift over the formations under them, and how much the plaster's grain
// wears their edges.
const float TERRAIN_LIFT = 4.0;
const float WEAR = 0.6;
float letter(float coverage, float wear) {
  return smoothstep(0.42, 0.58, coverage + wear);
}
float inscribed(float2 q, float wear) {
  float before = letter(float(textFrom.eval(q).r), wear);
  float after = letter(float(textTo.eval(q).r), wear);
  return mix(before, after, smoothstep(0.4, 1.0, grow));
}
`;
