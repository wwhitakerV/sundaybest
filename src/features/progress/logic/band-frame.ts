/** A direction, or a place on the unit sphere, in the screen's frame: x right, y down, z out of the screen. */
export type Vector = { x: number; y: number; z: number };

function cross(a: Vector, b: Vector): Vector {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

function unit(v: Vector): Vector {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}

/**
 * The frame a plan's bands are set in: turned so their axis (`axis`, a
 * direction in the screen's frame) stands upright — each band a ring of
 * latitude round it. `toBand` turns the screen's frame into the bands',
 * `fromBand` turns it back (each a 3×3 matrix, row by row). `sign` is which
 * way round the axis the letters slide as the ball turns (+1 or −1): always
 * against the surface — which, tipped by `tilt`, rolls up and to the right
 * across the front of the ball.
 */
export function bandFrame(
  axis: Vector,
  tilt: number,
): { toBand: number[]; fromBand: number[]; sign: 1 | -1 } {
  const up = unit(axis);
  // Any direction not along the axis gives the bands' longitudes a start.
  const helper = Math.abs(up.z) < 0.9 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
  const east = unit(cross(up, helper));
  const front = cross(east, up);
  // Rows: the screen's frame into the bands' (x east, y up the axis, z front).
  const toBand = [east.x, east.y, east.z, up.x, up.y, up.z, front.x, front.y, front.z];
  const fromBand = [east.x, up.x, front.x, east.y, up.y, front.y, east.z, up.z, front.z];

  // At the front of the ball, the letters (with sign +1) go west along their band: back into the screen's frame.
  const lon = Math.atan2(toBand[2] ?? 0, toBand[8] ?? 1);
  const west = { x: -Math.cos(lon), z: Math.sin(lon) };
  const letters = {
    x: (fromBand[0] ?? 0) * west.x + (fromBand[2] ?? 0) * west.z,
    y: (fromBand[3] ?? 0) * west.x + (fromBand[5] ?? 0) * west.z,
    z: (fromBand[6] ?? 0) * west.x + (fromBand[8] ?? 0) * west.z,
  };
  // The surface rolls up and to the right across the front: the letters go the other way.
  const surface = { x: Math.cos(tilt), y: Math.sin(tilt), z: 0 };
  const sign = letters.x * surface.x + letters.y * surface.y + letters.z * surface.z > 0 ? -1 : 1;
  return { toBand, fromBand, sign };
}

/** The bands' frame as the planet's shader takes it: its three axes, and which way its letters slide. */
export function bandUniforms(axis: Vector, tilt: number) {
  const { toBand, sign } = bandFrame(axis, tilt);
  return {
    bandEast: toBand.slice(0, 3),
    bandUp: toBand.slice(3, 6),
    bandFront: toBand.slice(6, 9),
    bandSign: sign,
  };
}
