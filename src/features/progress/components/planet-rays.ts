/** How far past the ball's edge the light leaking out reaches, against its radius. */
export const RAY_REACH = 0.35;
/** How many places along the eye's line the shafts are looked for. */
const RAY_TAPS = 8;
/** The fewest places looked at, where the line through the shafts is short (over the ball's face). */
const RAY_FEWEST = 4;

/**
 * The planet shader's leaking light (SkSL, set into `PLANET_EFFECT`'s source):
 * late in the plan, shafts of red light shine out of its cracks — red with age
 * — straight out from the middle, through the space round the ball, turning
 * with it. Each pixel gathers the shafts its eye's line passes through: in
 * front of the ball, over its face, where shafts come out toward the eye; and
 * round its edge, where they're seen side on, before and behind it. More and
 * brighter as the plan nears its end; gone once the shell has broken open.
 * Premultiplied light, to lay over the ball or the page. Uses the crack
 * functions (`CRACK_SKSL`) and `turned`.
 */
export const RAY_SKSL = `
const float RAY_REACH = ${RAY_REACH};
const int RAY_TAPS = ${RAY_TAPS};
const int RAY_FEWEST = ${RAY_FEWEST};
// Where a place on the sphere seen on the screen (\`s\`, a unit direction) lies on the crack map.
// \`tiltC\`, \`tiltS\`: the tilt's cosine and sine, worked out once a pixel rather than once a place.
float2 crackSeen(float3 s, float tiltC, float tiltS) {
  float3 n = float3(s.x * tiltC + s.y * tiltS, -s.x * tiltS + s.y * tiltC, s.z);
  float lon = atan(n.x, n.z) - spin;
  float lat = asin(clamp(n.y, -1.0, 1.0));
  return float2(
    mod(crackMirror * lon / 6.28318530718 + 0.5 + crackAround, 1.0) * crackSize.x,
    (crackFlip * lat / 3.14159265359 + 0.5) * crackSize.y);
}
half4 raysAt(float2 d, float r) {
  float cracked = mix(crackFrom, crackTo, smoothstep(0.0, 1.0, grow));
  float strength = smoothstep(0.55, 0.85, cracked) * (1.0 - opened);
  float outer = 1.0 + RAY_REACH;
  if (strength <= 0.0 || r >= outer) return half4(0.0);
  // The stretch of the eye's line within the shafts' reach: before the ball over its face,
  // right through round its edge.
  float far = sqrt(outer * outer - r * r);
  float near = r < 1.0 ? sqrt(1.0 - r * r) : -far;
  float span = far - near;
  float ripe = bent(cracked);
  float from = bent(0.08);
  float to = bent(0.62);
  float light = 0.0;
  // Each pixel looks a little further along than its neighbour (interleaved gradient noise), so
  // the places looked at never line up into bands: a fine grain, misty, instead of steps.
  float2 px = d * radius;
  float jitter = fract(52.9829189 * fract(0.06711056 * px.x + 0.00583715 * px.y));
  float tiltC = cos(tilt);
  float tiltS = sin(tilt);
  // As many places as the stretch is long, evenly apart: the longest (just past the ball's edge)
  // takes them all; over the ball's face, where the stretch is short, fewer — never under
  // \`RAY_FEWEST\`, or its grain shows.
  float longest = 2.0 * sqrt(outer * outer - 1.0);
  float taps = clamp(ceil(span / longest * float(RAY_TAPS)), float(RAY_FEWEST), float(RAY_TAPS));
  for (int i = 0; i < RAY_TAPS; i++) {
    if (float(i) >= taps) break;
    float3 at = float3(d, near + span * (float(i) + jitter) / taps);
    float away = length(at);
    float height = (away - 1.0) / RAY_REACH;
    if (height <= 0.0 || height >= 1.0) continue;
    float2 q = crackSeen(at / away, tiltC, tiltS);
    // A shaft: as wide as its crack's glow, from a crack old enough to have reddened. Most places
    // are near no crack: when they're read, it's not asked when one opens.
    float glowing = smoothstep(from, to, nearCrack(q));
    if (glowing <= 0.0) continue;
    float source = glowing * smoothstep(0.1, 0.5, max(0.0, ripe - opensAt(q)));
    float fall = 1.0 - height;
    light += source * fall * fall;
  }
  float beam = clamp(light * span / taps * 1.6 * strength, 0.0, 0.85);
  return half4(half3(glow * beam), half(beam));
}
`;
