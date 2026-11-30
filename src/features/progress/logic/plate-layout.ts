/** A direction on the screen (x right, y down, z toward you), or a place on the unit sphere. */
type Seen = { x: number; y: number; z: number };
type Turn = { around: number; mirror: number; flip: number };
type Vec = [number, number, number];

/**
 * How far the pieces move out as the shell breaks open, against the planet's
 * radius, along the way each lies; and how far each swings open about its own
 * hinge, in radians — like a petal, so the pieces facing you tip aside and the
 * light within shows through the middle about 60% of the time (measured over
 * a whole turn of six plans).
 */
export const PLATE_REACH = 0.5;
/** How much wider than the ball the broken shell rests, against its radius: so it only ever bursts outward. */
const SPREAD = 0.15;
const SWING = 0.9;
/** How much further a piece pushed aside (`push`) swings, tipping it more nearly edge-on to the eye. */
const TIP = 0.5;
/** The golden angle: each piece's hinge turned this much on from the last grey's, so no two swing alike. */
const HINGE_STEP = 2.399963;

/**
 * How large the planet is drawn as its shell breaks open (`opened`, 0–1),
 * against the ball's size: smaller as its pieces move out, so open it rests
 * only a little wider than the ball (`SPREAD`) — and, as it opens, its
 * outermost reach only ever grows, so it bursts outward and never pulls back.
 */
export function openedScale(opened: number): number {
  "worklet";
  return (1 + SPREAD * opened) / (1 + PLATE_REACH * opened);
}

/** How much wider than its height the broken shell may spread, at most, where the page has room. */
const WIDEST = 1.2;

/**
 * How much further across than up and down a planet `size` across spreads
 * its broken shell, given the `width` it has: as far as its outermost pieces
 * can go and stay inside it, a fifth further at most — none where there's no
 * room to spare.
 */
export function spreadFor(size: number, width: number): number {
  const rested = (size / 2) * openedScale(1);
  if (rested <= 0) return 1;
  const wide = (width / 2 / rested - 1) / PLATE_REACH;
  return Math.min(WIDEST, Math.max(1, wide));
}

/**
 * Where a plate lies now, as seen on the screen: from the crack map's frame
 * (`crack-plates.json`) back to the planet's own, as its shader turns its
 * cracks (`crackTurn`), turned by `spin` round the planet's axis, tipped by
 * `tilt`.
 */
export function seenAt(plate: Seen, turn: Turn, spin: number, tilt: number): Seen {
  "worklet";
  const lon = turn.mirror * (Math.atan2(plate.x, plate.z) - turn.around * Math.PI * 2) + spin;
  const lat = turn.flip * Math.asin(Math.max(-1, Math.min(1, plate.y)));
  const nx = Math.cos(lat) * Math.sin(lon);
  const ny = Math.sin(lat);
  const nz = Math.cos(lat) * Math.cos(lon);
  return {
    x: nx * Math.cos(tilt) - ny * Math.sin(tilt),
    y: nx * Math.sin(tilt) + ny * Math.cos(tilt),
    z: nz,
  };
}

function unit([x, y, z]: Vec): Vec {
  "worklet";
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

/**
 * A piece's hinge, in the crack map's frame: a direction along its surface
 * at its middle, turned its own way by its grey — so every piece swings open
 * along a different line.
 */
function hingeOf(plate: Seen & { grey: number }): Vec {
  "worklet";
  const c: Vec = [plate.x, plate.y, plate.z];
  // East along the surface; near a pole, where east runs out, any line across it.
  const east = Math.abs(plate.y) > 0.95 ? ([1, 0, 0] as Vec) : unit([c[2], 0, -c[0]]);
  const north: Vec = [
    c[1] * east[2] - c[2] * east[1],
    c[2] * east[0] - c[0] * east[2],
    c[0] * east[1] - c[1] * east[0],
  ];
  const angle = plate.grey * HINGE_STEP;
  return [0, 1, 2].map(
    (k) => Math.cos(angle) * (east[k] ?? 0) + Math.sin(angle) * (north[k] ?? 0),
  ) as Vec;
}

/** A turn by `angle` about `axis` (a unit direction), as a 3×3 matrix, row by row. */
function turnAbout([x, y, z]: Vec, angle: number): number[] {
  "worklet";
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  return [
    c + x * x * k,
    x * y * k - z * s,
    x * z * k + y * s,
    y * x * k + z * s,
    c + y * y * k,
    y * z * k - x * s,
    z * x * k - y * s,
    z * y * k + x * s,
    c + z * z * k,
  ];
}

/**
 * Where a piece of shell is as it breaks open (`opened`, 0–1), as the
 * planet's shader traces it: turned rigidly (`rows`, row by row) about a
 * hinge through its own middle (`pivot`, where it lies now on the screen),
 * then moved out along the way it lies (`shift`) — each in the screen's frame,
 * against the planet's radius. Its hinge turns with the planet, so a piece
 * moves smoothly however the planet turns. A piece in the cross's way is
 * pushed aside (`push`, against the radius, `crossPushes`): further across
 * the screen, away from the middle — never nearer the eye — and swung a
 * little further, more nearly edge-on.
 */
export function pieceTransform(
  plate: Seen & { grey: number },
  turn: Turn,
  spin: number,
  tilt: number,
  opened: number,
  push: number,
  wide?: number,
): { rows: number[]; shift: Vec; pivot: Vec } {
  "worklet";
  // How much further across than up and down it moves (`spreadFor`): none, as far.
  const across = wide ?? 1;
  const at = seenAt(plate, turn, spin, tilt);
  const pivot: Vec = [at.x, at.y, at.z];
  // The hinge seen on the screen: where a point a little along it from the middle now lies.
  const hinge = hingeOf(plate);
  const along = seenAt(
    { x: plate.x + hinge[0] * 0.01, y: plate.y + hinge[1] * 0.01, z: plate.z + hinge[2] * 0.01 },
    turn,
    spin,
    tilt,
  );
  const axis = unit([along.x - at.x, along.y - at.y, along.z - at.z]);
  const out = PLATE_REACH * opened;
  // Away from the middle across the screen; a piece dead in front of it, upward.
  const reach = Math.hypot(at.x, at.y);
  const awayX = reach > 1e-6 ? at.x / reach : 0;
  const awayY = reach > 1e-6 ? at.y / reach : -1;
  const aside = push * opened;
  return {
    rows: turnAbout(axis, (SWING + TIP * push) * opened),
    shift: [(at.x * out + awayX * aside) * across, at.y * out + awayY * aside, at.z * out],
    pivot,
  };
}
