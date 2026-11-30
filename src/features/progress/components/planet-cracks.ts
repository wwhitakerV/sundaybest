import { CRACK_ATLAS } from "../logic/crack-atlas";

/**
 * The planet shader's crack functions (SkSL, set into `PLANET_EFFECT`'s
 * source): reading the crack map by its layout (`CRACK_ATLAS`), every grey
 * through the map's own ramp, so a phone's colour management can't throw
 * the comparisons off. Uses the shader's `cracks` child.
 */
export const CRACK_SKSL = `
// The shell cracking open, from the crack map (\`CRACK_ATLAS\`): all greys — how near a
// crack, when it opens, which plate — which a phone's colour management may bend. So every
// grey is compared with the map's own ramp of greys as this phone reads it (\`bent\`), never
// with a number: however it bends them, the comparisons hold. A crack, once open, never
// closes, and near the end every crack widens as the plates part.
const float PLATE_TILT = 0.22;
const float ATLAS_WIDTH = ${CRACK_ATLAS.width}.0;
const float ATLAS_RAMP = ${CRACK_ATLAS.rampRows}.0;
const float ATLAS_HALF_TOP = ${CRACK_ATLAS.halfTop}.0;
const float MAP_HEIGHT = ${CRACK_ATLAS.mapHeight}.0;
// A grey (0–1) as this phone reads the map's greys.
float bent(float grey) {
  return float(cracks.eval(float2(grey * (ATLAS_WIDTH - 1.0) + 0.5, 0.5)).r);
}
// How near a crack a place is; when it opens; which plate — at a place on the map laid flat.
float nearCrack(float2 q) {
  return float(cracks.eval(float2(q.x, ATLAS_RAMP + clamp(q.y, 0.5, MAP_HEIGHT - 0.5))).r);
}
float2 halfAt(float2 q) {
  return float2(clamp(q.x * 0.5, 0.5, ATLAS_WIDTH * 0.5 - 0.5), ATLAS_HALF_TOP + clamp(q.y * 0.5, 0.5, MAP_HEIGHT * 0.5 - 0.5));
}
float opensAt(float2 q) {
  return float(cracks.eval(halfAt(q)).r);
}
// Which plate: read at the middle of its pixel, never blended with a neighbour's.
float plateOf(float2 q) {
  float2 at = floor(halfAt(q)) + 0.5;
  return float(cracks.eval(at + float2(ATLAS_WIDTH * 0.5, 0.0)).r);
}
// Open here (0–1): its crack opened by how far the shell has cracked (\`amount\`, bent), and
// this place within its edge (\`edge\`, bent).
float crackOpen(float2 q, float amount, float edge) {
  float opened = smoothstep(opensAt(q) - 0.02, opensAt(q), amount);
  return opened * smoothstep(edge - 0.012, edge + 0.012, nearCrack(q));
}
`;
