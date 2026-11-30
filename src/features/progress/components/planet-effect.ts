import { Skia, type SkRuntimeEffect } from "@shopify/react-native-skia";

import { CARVING_SKSL } from "./planet-carving";
import { CRACK_SKSL } from "./planet-cracks";
import { PIECE_SKSL } from "./planet-pieces";
import { RAY_SKSL } from "./planet-rays";

/**
 * The planet: the map wrapped round a sphere and turned on its upright axis,
 * as a globe on its stand — the outline always a circle, the surface sliding
 * across it, flat at the middle and curving away at the sides. The light
 * stays put (upper left) while the surface turns under it: the map's ridges,
 * read from its shading, catch it and throw their shade as they pass.
 */
export const PLANET_SKSL = `
uniform shader map;
uniform shader reliefFrom;
uniform shader reliefTo;
uniform shader textFrom;
uniform shader textTo;
uniform shader cracks;
uniform shader mist;
uniform float2 centre;
uniform float radius;
uniform float spin;
uniform float2 mapSize;
uniform float3 light;
uniform float bump;
uniform float ambient;
uniform float diffuse;
uniform float rim;
uniform float neutral;
uniform float tilt;
uniform float3 poleTone;
uniform float2 reliefSize;
uniform float reliefDepth;
uniform float grow;
uniform float2 textSize;
uniform float textDepth;
uniform float3 bandEast;
uniform float3 bandUp;
uniform float3 bandFront;
uniform float bandSign;
uniform float textSpan;
uniform float bandHalf;
uniform float2 crackSize;
uniform float crackAround;
uniform float crackMirror;
uniform float crackFlip;
uniform float crackFrom;
uniform float crackTo;
uniform float3 glow;
uniform float onlyPlate;
uniform float opened;
uniform float3 reliefUnscale;
uniform float3 pieceRow0;
uniform float3 pieceRow1;
uniform float3 pieceRow2;
uniform float3 pieceShift;
uniform float3 piecePivot;

${CARVING_SKSL}
${CRACK_SKSL}
float height(float2 uv) {
  half3 c = map.eval(uv).rgb;
  return dot(float3(c), float3(0.299, 0.587, 0.114));
}

// Turned by an angle about the line of sight: from the screen into the planet's own frame, and back.
float3 turned(float3 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return float3(v.x * c - v.y * s, v.x * s + v.y * c, v.z);
}

${PIECE_SKSL}
${RAY_SKSL}
half4 main(float2 p) {
  float2 d = (p - centre) / radius;
  // Where on the sphere this pixel shows: whole, the front of the ball; broken open
  // (\`onlyPlate\`, a piece's grey), the place on that piece the eye meets, traced in 3D.
  float3 view;
  float edge = 1.0;
  if (onlyPlate >= 0.0) {
    float4 hit = tracePiece(d, bent(onlyPlate - 0.016), bent(onlyPlate + 0.016));
    if (hit.w < 0.0) return half4(0.0);
    if (hit.w > 0.5) return pieceSide(hit.xyz, hit.w);
    view = hit.xyz;
  } else {
    float r = length(d);
    if (r > 1.0) return raysAt(d, r);
    view = float3(d.x, d.y, sqrt(max(0.0, 1.0 - r * r)));
    edge = clamp((1.0 - r) * radius, 0.0, 1.0);
  }
  float z = view.z;
  // Its axis tipped 45 degrees, upper left to lower right: the surface rolls up and away to the right.
  float3 n = turned(view, -tilt);
  float lonHere = atan(n.x, n.z);
  float lat = asin(clamp(n.y, -1.0, 1.0));
  float tau = 6.28318530718;
  float lon = lonHere - spin;
  float u = mod(lon / tau + 0.5, 1.0) * mapSize.x;
  float v = (lat / 3.14159265359 + 0.5) * mapSize.y;
  float2 uv = float2(u, v);
  // The cracks, on the shell itself — turned the plan's own way (\`crackTurn\`), so they turn with it.
  float2 cq = float2(
    mod(crackMirror * lon / tau + 0.5 + crackAround, 1.0) * crackSize.x,
    (crackFlip * lat / 3.14159265359 + 0.5) * crackSize.y);
  // Near its poles, where a map gathers to a point, the surface eases to its plain tone: no pinch.
  float pole = smoothstep(0.86, 0.99, abs(n.y));
  float3 raw = mix(float3(map.eval(uv).rgb), poleTone, pole);
  // The map's faint warmth taken out as far as its whiteness asks, so it never turns cream.
  float3 albedo = mix(raw, float3(dot(raw, float3(0.299, 0.587, 0.114))), neutral);
  // The ridges: the map's shading read as height, tipping the surface to the light.
  // Read at the scale it's seen, not the map's finest grain, which would only glitter.
  float e = 2.0;
  float du = height(uv + float2(e, 0.0)) - height(uv - float2(e, 0.0));
  float dv = height(uv + float2(0.0, e)) - height(uv - float2(0.0, e));
  float3 east = float3(cos(lonHere), 0.0, -sin(lonHere));
  float3 south = float3(-sin(lonHere) * sin(lat), cos(lat), -cos(lonHere) * sin(lat));
  // The formations read the same way, from the relief laid out on the same longitude and latitude.
  float2 rq = float2(mod(lon / tau + 0.5, 1.0) * reliefSize.x, (lat / 3.14159265359 + 0.5) * reliefSize.y);
  float re = 2.0;
  // No depth to the formations (measuring only): none of the relief is read.
  float rdu = 0.0;
  float rdv = 0.0;
  float under = 0.0;
  if (reliefDepth > 0.0) {
    rdu = relief(rq + float2(re, 0.0)) - relief(rq - float2(re, 0.0));
    rdv = relief(rq + float2(0.0, re)) - relief(rq - float2(0.0, re));
    under = relief(rq);
  }
  float cracked = mix(crackFrom, crackTo, smoothstep(0.0, 1.0, grow));
  float parting = smoothstep(0.75, 1.0, cracked);
  float grownIn = 0.0;
  float inside = 0.0;
  float depthIn = 0.0;
  float redness = 0.0;
  float2 plateTip = float2(0.0);
  // Nothing cracked at all: none open, and none of the crack map is read.
  if (cracked > 0.0) {
    float amount = bent(cracked);
    // How long ago this place's crack opened: a young crack is a thin line, widening and
    // warming with age — so cracks lengthen, deepen and redden all through the plan.
    float age = max(0.0, amount - opensAt(cq));
    grownIn = smoothstep(0.0, 0.3, age);
    float crackEdge = mix(bent(0.78), bent(0.5 - 0.04 * parting), grownIn);
    float nearness = nearCrack(cq);
    inside = (1.0 - pole) * crackOpen(cq, amount, crackEdge);
    // How far in from its edge, wherever its edge is now: 0 at the edge, so the edge never shows.
    depthIn = clamp((nearness - crackEdge) / max(0.001, bent(1.0) - crackEdge), 0.0, 1.0);
    redness = smoothstep(0.05, 0.5, age) * smoothstep(0.0, 0.6, cracked);
    // Near the end the plates part: each tips its own way, so they read as separate pieces.
    float plate = plateOf(cq);
    plateTip = plate > 0.002
      ? float2(fract(sin(plate * 91.7) * 437.58), fract(sin(plate * 47.3) * 913.71)) - 0.5
      : float2(0.0);
  }
  // A crack has no bevel and no rim: only its glow shows (below).
  float3 tipped = bump * (du * east + dv * south) + reliefDepth * (rdu * east + rdv * south)
    + PLATE_TILT * parting * (plateTip.x * east + plateTip.y * south);
  float3 bent = normalize(n - (1.0 - pole) * tipped);

  // The inscription: rings round the plan's own axis, set in their own frame, the lettering
  // sliding round at the ball's speed, the other way (\`bandSign\`), each letter etched into
  // the plaster on its own, its walls catching the light.
  // No depth to the letters (measuring only): none of the inscription is read.
  float ink = 0.0;
  float3 cut = float3(0.0);
  if (textDepth > 0.0) {
    float3 bp = float3(dot(view, bandEast), dot(view, bandUp), dot(view, bandFront));
    float bLonHere = atan(bp.x, bp.z);
    float bLat = asin(clamp(bp.y, -1.0, 1.0));
    float3 be = float3(cos(bLonHere), 0.0, -sin(bLonHere));
    float3 bs = float3(-sin(bLonHere) * sin(bLat), cos(bLat), -cos(bLonHere) * sin(bLat));
    float3 bandAlong = bandEast * be.x + bandUp * be.y + bandFront * be.z;
    float3 bandAcross = bandEast * bs.x + bandUp * bs.y + bandFront * bs.z;
    float perRadian = textSize.x / tau;
    // The letters ride the formations, lifted by what's under them, as an inscription over carved stone.
    float2 tq = float2(
      mod((bLonHere + bandSign * spin) / tau + 0.5, 1.0) * textSize.x,
      (bLat + textSpan) * perRadian - under * TERRAIN_LIFT);
    // The plaster's grain, carried with the letters: a few nicks at their edges.
    float2 grainAt = float2(tq.x / textSize.x * mapSize.x, tq.y / textSize.y * mapSize.y);
    float wear = WEAR * (height(grainAt) - height(grainAt + float2(5.0, 3.0)));
    float te = 1.0;
    float tdu = inscribed(tq + float2(te, 0.0), wear) - inscribed(tq - float2(te, 0.0), wear);
    float tdv = inscribed(tq + float2(0.0, te), wear) - inscribed(tq - float2(0.0, te), wear);
    ink = inscribed(tq, wear);
    // Both cut in: their slopes tip the surface the other way to a raised form's.
    cut = -textDepth * (tdu * bandAlong + tdv * bandAcross);
  }

  // Lit where it is on the screen: the light stays put while the surface turns under it.
  float3 surface = normalize(turned(bent, tilt) - cut);
  // A piece broken off is lit as it's turned now.
  if (onlyPlate >= 0.0) surface = normalize(pieceTurn(surface));
  float facing = max(0.0, dot(surface, light));
  float lit = ambient + diffuse * facing;
  // Each letter etched: its walls catch the light and cast a little shade (\`cut\`), its floor
  // only softly shadowed — deeper where the ball turns from the light — so the letters read as
  // cut into the plaster, not printed on it.
  lit *= mix(1.0, mix(0.62, 0.82, facing), ink);
  // Only a hint darker at the rim: round, never grey.
  // A piece by how it faces now it's moved — one from the far side may first have faced away.
  float facingEye = onlyPlate >= 0.0 ? pieceTurn(view).z : z;
  lit *= mix(rim, 1.0, sqrt(max(0.0, facingEye)));
  float3 shade = albedo * lit;
  // Inside a crack: only the light within, glowing up from its depth — and at its edge,
  // exactly the surface's own colour, so a crack has no rim to see: only its glow.
  float core = smoothstep(0.0, 0.75, depthIn) * mix(0.7, 1.0, cracked);
  // As the shell breaks open its cracks go out: the light is the one at its middle now,
  // and the pieces come apart clean plaster.
  float onPiece = 1.0 - smoothstep(0.0, 0.6, opened);
  // Its floor a plain groove at first — the plaster in shadow, deeper as it ages — warming
  // to the light within as it reddens.
  float3 groove = shade * mix(0.85, 0.62, grownIn);
  shade = mix(shade, mix(shade, mix(groove, glow, redness), core), inside * onPiece);
  // A piece broken off is seen through the red mist in front of it.
  if (onlyPlate >= 0.0) shade = mix(shade, glow, mistBefore(pieceNow(view)));
  half3 colour = half3(min(float3(1.0), shade));
  half4 ball = half4(colour * edge, edge);
  if (onlyPlate >= 0.0) return ball;
  // Whole, late in the plan: the shafts of light from its cracks, over its face.
  half4 beams = raysAt(d, length(d));
  return beams + ball * (1.0 - beams.a);
}`;

/**
 * The planet's shader, compiled once — or, if this phone's Skia won't compile
 * it, none, and what its compiler said (\`PLANET_EFFECT_ERROR\`): so a shader
 * that fails leaves a blank planet that says why, never a page that won't load.
 */
function compile(): { effect: SkRuntimeEffect | null; error: string | null } {
  try {
    return { effect: Skia.RuntimeEffect.Make(PLANET_SKSL), error: null };
  } catch (error) {
    return { effect: null, error: String(error) };
  }
}
const compiled = compile();
export const PLANET_EFFECT = compiled.effect;
export const PLANET_EFFECT_ERROR = compiled.error;
