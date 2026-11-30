import { MIST_REACH, MIST_SIZE } from "./mist";

/**
 * The planet shader's broken-open pieces (SkSL, set into `PLANET_EFFECT`'s
 * source): each piece of shell traced in 3D. Its pass is handed the piece's
 * turn (`pieceRow0`–`2`, row by row), the middle it turns about (`piecePivot`)
 * and how far it has moved out (`pieceShift`); for each pixel the eye's line is
 * taken back into where the piece first sat, and met against the shell — its
 * outer face, its broken edge through the shell's thickness, or its underside
 * — in its own shade, reddening where it faces the light within.
 * Each is seen through the red mist in front of it (`mist`, its image). Uses the crack
 * functions (`CRACK_SKSL`) and `turned`.
 */
export const PIECE_SKSL = `
const float MIST_REACH = ${MIST_REACH};
const float MIST_SIZE = ${MIST_SIZE}.0;
// How much of the red mist lies between the eye and a point of a piece where it now is
// (\`now\`, against the radius): the mist a ball round the middle, as deep at each place as the
// cloud there is wide; the point sees as much of its depth as lies in front of it. Smooth as
// the piece moves, so it picks the red up and sheds it gradually, never at a snap.
float mistBefore(float3 now) {
  float2 q = now.xy / MIST_REACH;
  float deep = sqrt(max(0.0, 1.35 * 1.35 - dot(q, q))) * MIST_REACH;
  if (deep <= 0.0) return 0.0;
  float inFront = clamp((deep - now.z) / (2.0 * deep), 0.0, 1.0);
  // How thick the mist is here, from its image (\`makeMist\`): its reach a third of the way out.
  float2 at = (q / 1.5 * 0.5 + 0.5) * MIST_SIZE;
  return clamp(float(mist.eval(at).a) * opened * inFront, 0.0, 1.0);
}
// How thick the shell is, against its radius.
const float SHELL = 0.05;
// The inside of the shell: how much of the plaster's ambient light it keeps in its own shade,
// and how much more where it turns to the light.
const float INSIDE_SHADE = 0.72;
const float INSIDE_LIGHT = 0.25;
float3 pieceTurn(float3 v) {
  return float3(dot(pieceRow0, v), dot(pieceRow1, v), dot(pieceRow2, v));
}
float3 pieceUnturn(float3 v) {
  return pieceRow0 * v.x + pieceRow1 * v.y + pieceRow2 * v.z;
}
// Where a point of a piece, as it first sat, is now.
float3 pieceNow(float3 x) {
  return pieceTurn(x - piecePivot) + piecePivot + pieceShift;
}
// Whether a place on the sphere, where the piece first sat, is on this pass's piece: its grey
// read from the crack map, between \`lo\` and \`hi\` (the piece's grey, bent as this phone reads it).
bool onPiece(float3 x, float lo, float hi) {
  float3 n = turned(normalize(x), -tilt);
  float lon = atan(n.x, n.z) - spin;
  float lat = asin(clamp(n.y, -1.0, 1.0));
  float2 q = float2(
    mod(crackMirror * lon / 6.28318530718 + 0.5 + crackAround, 1.0) * crackSize.x,
    (crackFlip * lat / 3.14159265359 + 0.5) * crackSize.y);
  float mine = plateOf(q);
  return mine >= lo && mine <= hi;
}
// What the eye meets of the piece at \`d\` (on the screen, against the radius): the place it
// meets, where the piece first sat, and which face — 0 its outer face, 1 its broken edge, 2 its
// underside; -1, nothing of it.
float4 tracePiece(float2 d, float lo, float hi) {
  float3 o = pieceUnturn(float3(d, 4.0) - piecePivot - pieceShift) + piecePivot;
  float3 dir = pieceUnturn(float3(0.0, 0.0, -1.0));
  float b = dot(o, dir);
  float outer = b * b - (dot(o, o) - 1.0);
  if (outer < 0.0) return float4(0.0, 0.0, 0.0, -1.0);
  float s1 = -b - sqrt(outer);
  float s2 = -b + sqrt(outer);
  float3 front = o + dir * s1;
  if (onPiece(front, lo, hi)) return float4(front, 0.0);
  float k = 1.0 - SHELL;
  float inner = b * b - (dot(o, o) - k * k);
  float t1 = inner >= 0.0 ? -b - sqrt(inner) : s2;
  float t2 = inner >= 0.0 ? -b + sqrt(inner) : s2;
  // Through the shell's thickness on the way in: its broken edge — only within a shell's
  // thickness of where the eye's line enters, never along a line skimming the outline.
  float wall = min(t1, s1 + SHELL * 2.0);
  for (int i = 1; i <= 2; i++) {
    float3 x = o + dir * mix(s1, wall, float(i) / 3.0);
    if (onPiece(x, lo, hi)) return float4(normalize(x), 1.0);
  }
  if (inner >= 0.0) {
    // Across the hollow, the inside of the shell: its underside.
    float3 under = o + dir * t2;
    if (onPiece(under, lo, hi)) return float4(normalize(under), 2.0);
    float back = min(s2, t2 + SHELL * 2.0);
    for (int i = 1; i <= 2; i++) {
      float3 x = o + dir * mix(t2, back, float(i) / 3.0);
      if (onPiece(x, lo, hi)) return float4(normalize(x), 1.0);
    }
  }
  return float4(0.0, 0.0, 0.0, -1.0);
}
// A piece's broken edge (\`face\` 1) or underside (2), lit as it now faces — the
// underside facing the middle, warmed by the light there the nearer it sits to it.
half4 pieceSide(float3 x, float face) {
  float3 facingWay = face > 1.5 ? -pieceTurn(x) : pieceTurn(x);
  float3 plaster;
  float3 now = pieceNow(x);
  if (face > 1.5) {
    // The inside of the shell: in its own shade, darker than its outside, the plaster's grain
    // faint on it — read where it lay on the map.
    float3 n = turned(normalize(x), -tilt);
    float2 uv = float2(
      mod((atan(n.x, n.z) - spin) / 6.28318530718 + 0.5, 1.0) * mapSize.x,
      (asin(clamp(n.y, -1.0, 1.0)) / 3.14159265359 + 0.5) * mapSize.y);
    float grain = height(uv) - height(uv + float2(2.0, 1.0));
    float lit = INSIDE_SHADE + INSIDE_LIGHT * max(0.0, dot(facingWay, light));
    plaster = poleTone * ambient * lit * (1.0 + 2.0 * grain);
    // Facing the light within, it takes its red: the more squarely, and the nearer, the more.
    float toCore = max(0.0, dot(facingWay, -normalize(now)));
    float red = clamp(opened * toCore * exp(-1.2 * length(now)) * 1.4, 0.0, 0.85);
    plaster = mix(plaster, glow * (0.7 + 0.3 * toCore), red);
  } else {
    // A broken edge: the plaster's cut, in its own shadow — never lit to a stark white.
    plaster = poleTone * ambient * 0.92;
  }
  plaster = mix(plaster, glow, mistBefore(now));
  return half4(half3(min(float3(1.0), plaster)), 1.0);
}
`;
