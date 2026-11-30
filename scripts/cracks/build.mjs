#!/usr/bin/env node
// Bakes the plan object's crack map from its line art (scripts/cracks/crack-lines.png:
// black cracks on white, laid out as the planet's map is — longitude across, latitude
// down, wrapping left to right). Writes assets/images/progress/crack-map.png, which the
// planet reads once and every planet shares; run it after any change to the line art
// (`npm run build:cracks`). A test fails until it's run.
//
// The map is all greys, laid out as src/features/progress/logic/crack-atlas.ts says, so a
// phone's colour management can bend its values but never mix them (the planet undoes the
// bending by its ramp of greys). It says, for each place on the surface:
//   how near a crack it is — 0.5 at a crack's edge, rising to 1 at the middle of the
//     thickest, falling to 0 a little way outside (where its glow reaches);
//   when its crack opens (0–1) — spreading from a few start points along the fissures
//     first, then the branches, then the hairlines;
//   which plate of shell it's on — a crack, the plate nearest it — for the shell breaking apart.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pngjs from "pngjs";

const { PNG } = pngjs;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SOURCE = join(ROOT, "scripts/cracks/crack-lines.png");
const OUTPUT = join(ROOT, "assets/images/progress/crack-map.png");
const PLATES_OUTPUT = join(ROOT, "src/features/progress/data/crack-plates.json");
const GRID_OUTPUT = join(ROOT, "src/features/progress/data/crack-plate-grid.json");
/** The plate grid's size: coarse, for working out in JS which piece is where (`crossShown`). */
const GRID_W = 128;
const GRID_H = 64;

const W = 2048;
const H = 1024;
/** How far outside a crack its glow reaches, in pixels of the map. */
const GLOW = 24;
/** How far into a crack counts as its middle, in pixels: a fissure's. */
const DEEP = 6;
/** Where the cracking starts: on the fissures nearest these places (across, down; 0–1). */
const STARTS = [
  [0.14, 0.5],
  [0.47, 0.5],
  [0.8, 0.5],
];
/** How slowly cracking spreads along a crack of each kind: fissures quickest, hairlines slowest. */
const SPREAD = { fissure: 1, branch: 2.5, hairline: 5, gap: 14 };
/** The widest gap between pieces of crack the cracking jumps, in pixels. */
const GAP_REACH = 12;
/**
 * How deep into a crack counts as a wall between plates (pixels): every crack line, its
 * walls thickened by a pixel to close gaps — a fissure thinning to a branch's width for a
 * stretch would otherwise let one plate run into the next. Loose branches enclose nothing.
 */
const WALL = 1;
/** A piece of crack smaller than this many pixels is dropped: a hairline broken by the scaling, which would read as a dot. */
const LEAST_CRACK = 60;
/** About how many plates the shell breaks into: a plate larger than its share is split along new seams. */
const PIECES = 10;
/** How far either side of a new seam it's cut, in pixels: as thick as a fissure. */
const SEAM_HALF = 3;
/** A region smaller than this share of the map isn't a plate: it's a chip, and joins its neighbour. */
const LEAST_PLATE = 0.002;

const wrap = (x) => ((x % W) + W) % W;
const at = (x, y) => y * W + wrap(x);

/** The line art, read at the map's size: true where a crack is. */
function readCracks() {
  const png = PNG.sync.read(readFileSync(SOURCE));
  const sw = png.width;
  const sh = png.height;
  const lum = (x, y) => {
    const i = (Math.min(sh - 1, y) * sw + (((x % sw) + sw) % sw)) * 4;
    return (png.data[i] + png.data[i + 1] + png.data[i + 2]) / 3;
  };
  const crack = new Uint8Array(W * H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      // Bilinear, so lines keep their weight at the new size.
      const fx = ((x + 0.5) * sw) / W - 0.5;
      const fy = Math.max(0, ((y + 0.5) * sh) / H - 0.5);
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const v =
        lum(x0, y0) * (1 - tx) * (1 - ty) +
        lum(x0 + 1, y0) * tx * (1 - ty) +
        lum(x0, y0 + 1) * (1 - tx) * ty +
        lum(x0 + 1, y0 + 1) * tx * ty;
      // Generous, so the finest hairlines stay whole at this size rather than breaking into dots.
      crack[y * W + x] = v < 170 ? 1 : 0;
    }
  }
  // Drop the specks: pieces of crack too small to read as cracks.
  const seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i += 1) {
    if (!crack[i] || seen[i]) continue;
    const piece = [i];
    seen[i] = 1;
    for (let k = 0; k < piece.length; k += 1) {
      const x = piece[k] % W;
      const y = Math.floor(piece[k] / W);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (y + dy < 0 || y + dy >= H) continue;
          const j = at(x + dx, y + dy);
          if (crack[j] && !seen[j]) {
            seen[j] = 1;
            piece.push(j);
          }
        }
      }
    }
    if (piece.length < LEAST_CRACK) for (const j of piece) crack[j] = 0;
  }
  return crack;
}

/**
 * Distance from every pixel to the nearest one where `target` holds (Euclidean, wrapping
 * left to right), and which pixel that is: by a chamfer sweep, forward and back, twice
 * so it carries round the seam.
 */
function distanceTo(target) {
  const near = new Int32Array(W * H).fill(-1);
  const dist = new Float32Array(W * H).fill(Infinity);
  for (let i = 0; i < W * H; i += 1) {
    if (target(i)) {
      near[i] = i;
      dist[i] = 0;
    }
  }
  const measure = (i, j) => {
    const n = near[j];
    if (n < 0) return;
    const dx = Math.abs((i % W) - (n % W));
    const dy = Math.floor(i / W) - Math.floor(n / W);
    const d = Math.hypot(Math.min(dx, W - dx), dy);
    if (d < dist[i]) {
      dist[i] = d;
      near[i] = n;
    }
  };
  const forward = [
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ];
  for (let round = 0; round < 2; round += 1) {
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        for (const [dx, dy] of forward) if (y + dy >= 0) measure(y * W + x, at(x + dx, y + dy));
      }
    }
    for (let y = H - 1; y >= 0; y -= 1) {
      for (let x = W - 1; x >= 0; x -= 1) {
        for (const [dx, dy] of forward) if (y - dy < H) measure(y * W + x, at(x - dx, y - dy));
      }
    }
  }
  return { dist, near };
}

/**
 * When each crack pixel opens: the cheapest way to it from a start, along the cracks —
 * jumping the small gaps between pieces of crack at a cost, so none is left unreached
 * (Dijkstra). Then evened out: each crack pixel's place in that order, so the shell opens
 * steadily across the whole plan, not all at its end.
 */
function crackingOrder(crack, depth, gapTo) {
  // Full precision: a cost stored rounded could look like an improvement on itself, and loop.
  const cost = new Float64Array(W * H).fill(Infinity);
  // A binary heap of (cost, pixel) in typed arrays, grown as needed: compact enough for millions.
  let costs = new Float64Array(1 << 20);
  let pixels = new Int32Array(1 << 20);
  let size = 0;
  const push = (i, c) => {
    if (size === costs.length) {
      const grownCosts = new Float64Array(size * 2);
      grownCosts.set(costs);
      costs = grownCosts;
      const grownPixels = new Int32Array(size * 2);
      grownPixels.set(pixels);
      pixels = grownPixels;
    }
    let k = size;
    size += 1;
    while (k > 0) {
      const parent = (k - 1) >> 1;
      if (costs[parent] <= c) break;
      costs[k] = costs[parent];
      pixels[k] = pixels[parent];
      k = parent;
    }
    costs[k] = c;
    pixels[k] = i;
  };
  const pop = () => {
    const top = [costs[0], pixels[0]];
    size -= 1;
    const c = costs[size];
    const i = pixels[size];
    let k = 0;
    for (;;) {
      const l = 2 * k + 1;
      if (l >= size) break;
      const m = l + 1 < size && costs[l + 1] < costs[l] ? l + 1 : l;
      if (costs[m] >= c) break;
      costs[k] = costs[m];
      pixels[k] = pixels[m];
      k = m;
    }
    costs[k] = c;
    pixels[k] = i;
    return top;
  };
  // Only the cracks, and the small gaps between them, are walked.
  const walkable = (i) => crack[i] || gapTo[i] <= GAP_REACH;
  const step = (i) =>
    !crack[i]
      ? SPREAD.gap
      : depth[i] >= 3
        ? SPREAD.fissure
        : depth[i] >= 1.5
          ? SPREAD.branch
          : SPREAD.hairline;
  for (const [sx, sy] of STARTS) {
    // The fissure pixel nearest the start.
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < W * H; i += 1) {
      if (!crack[i] || depth[i] < 3) continue;
      const dx = Math.abs((i % W) - sx * W);
      const d = Math.hypot(Math.min(dx, W - dx), Math.floor(i / W) - sy * H);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best >= 0) {
      cost[best] = 0;
      push(best, 0);
    }
  }
  while (size > 0) {
    const [c, i] = pop();
    if (c > cost[i]) continue;
    const x = i % W;
    const y = Math.floor(i / W);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if ((dx || dy) && y + dy >= 0 && y + dy < H) {
          const j = at(x + dx, y + dy);
          if (!walkable(j)) continue;
          const next = c + step(j) * Math.hypot(dx, dy);
          if (next < cost[j]) {
            cost[j] = next;
            push(j, next);
          }
        }
      }
    }
  }
  const ranked = [];
  for (let i = 0; i < W * H; i += 1) if (crack[i]) ranked.push(i);
  ranked.sort((p, q) => cost[p] - cost[q]);
  const order = new Float32Array(W * H).fill(1);
  ranked.forEach((i, place) => {
    order[i] = place / Math.max(1, ranked.length - 1);
  });
  return order;
}

/** The plates of shell the fissures divide it into: each region they enclose, chips joined to a neighbour. */
function plates(fissure) {
  const plate = new Int32Array(W * H).fill(-1);
  const sizes = [];
  for (let i = 0; i < W * H; i += 1) {
    if (fissure[i] || plate[i] >= 0) continue;
    const id = sizes.length;
    let size = 0;
    const stack = [i];
    plate[i] = id;
    while (stack.length > 0) {
      const k = stack.pop();
      size += 1;
      const x = k % W;
      const y = Math.floor(k / W);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (y + dy < 0 || y + dy >= H) continue;
        const j = at(x + dx, y + dy);
        if (!fissure[j] && plate[j] < 0) {
          plate[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(size);
  }
  // Chips and fissures take the plate nearest them.
  const real = (i) => plate[i] >= 0 && sizes[plate[i]] >= LEAST_PLATE * W * H;
  const { near } = distanceTo(real);
  const ids = new Map();
  const out = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i += 1) {
    const from = near[i] >= 0 ? plate[near[i]] : 0;
    if (!ids.has(from)) ids.set(from, ids.size + 1);
    // Cracks too belong to the plate nearest them: pieces stay whole, and part only as they move.
    out[i] = Math.min(255, Math.round((ids.get(from) * 255) / 32));
  }
  return { plateOf: out, count: ids.size };
}

/** Where a pixel of the map lies on the sphere, as the planet reads it: a unit vector. */
function toSphere(i) {
  const lon = ((i % W) / W - 0.5) * Math.PI * 2;
  const lat = (Math.floor(i / W) / H - 0.5) * Math.PI;
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
}

/** A seeded sequence, so the bake makes the same seams every time. */
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Uneven, so a seam runs jagged like a crack, never a smooth curve. */
function jag([x, y, z], k) {
  return (
    0.22 * Math.sin(x * 7 + k * 1.3) * Math.sin(y * 9 - k * 2.1) * Math.sin(z * 8 + k) +
    0.05 * Math.sin(x * 19 + y * 23 + z * 17 + k * 5.7)
  );
}

/**
 * The breaking seams: the art's fissures enclose only a few plates, two of them polar caps
 * a third of the sphere each — too few, too uneven, to break apart well. So each plate
 * larger than its share (\`PIECES\`) is split into pieces of about the same size, along new
 * jagged seams, by area on the sphere. They open last: the shell's final breaking cracks.
 */
function breakingSeams(plateOf) {
  const random = seeded(7);
  const area = new Map();
  const weight = (i) => Math.cos((Math.floor(i / W) / H - 0.5) * Math.PI);
  let total = 0;
  for (let i = 0; i < W * H; i += 1) {
    if (!plateOf[i]) continue;
    area.set(plateOf[i], (area.get(plateOf[i]) ?? 0) + weight(i));
    total += weight(i);
  }
  const owner = new Int16Array(W * H).fill(-1);
  for (const [plate, size] of area) {
    const pieces = Math.round((size / total) * PIECES);
    if (pieces < 2) continue;
    // Seeds spread as far apart as they'll go, on a sample of the plate's pixels.
    const sample = [];
    for (let i = 0; i < W * H; i += 7) if (plateOf[i] === plate) sample.push(toSphere(i));
    const seeds = [sample[Math.floor(random() * sample.length)]];
    while (seeds.length < pieces) {
      let best = sample[0];
      let bestNear = -Infinity;
      for (const v of sample) {
        const near = Math.min(
          ...seeds.map((seed) =>
            Math.acos(Math.min(1, v[0] * seed[0] + v[1] * seed[1] + v[2] * seed[2])),
          ),
        );
        if (near > bestNear) {
          bestNear = near;
          best = v;
        }
      }
      seeds.push(best);
    }
    for (let i = 0; i < W * H; i += 1) {
      if (plateOf[i] !== plate) continue;
      const v = toSphere(i);
      let pick = 0;
      let least = Infinity;
      seeds.forEach((seed, k) => {
        const d =
          Math.acos(Math.min(1, v[0] * seed[0] + v[1] * seed[1] + v[2] * seed[2])) *
          (1 + jag(v, k));
        if (d < least) {
          least = d;
          pick = k;
        }
      });
      owner[i] = plate * 16 + pick;
    }
  }
  // A seam wherever two pieces of one plate meet, cut as thick as a fissure.
  const seam = new Uint8Array(W * H);
  for (let y = 0; y < H - 1; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x;
      if (owner[i] < 0) continue;
      const right = owner[at(x + 1, y)];
      const down = owner[i + W];
      if ((right >= 0 && right !== owner[i]) || (down >= 0 && down !== owner[i])) {
        for (let dy = -SEAM_HALF; dy <= SEAM_HALF; dy += 1) {
          for (let dx = -SEAM_HALF; dx <= SEAM_HALF; dx += 1) {
            if (y + dy >= 0 && y + dy < H && dx * dx + dy * dy <= SEAM_HALF * SEAM_HALF)
              seam[at(x + dx, y + dy)] = 1;
          }
        }
      }
    }
  }
  return seam;
}

/** Every crack line a wall between plates, thickened by a pixel to close gaps (\`WALL\`). */
function wallsOf(crack, inside) {
  const walls = distanceTo((i) => crack[i] === 1 && inside[i] >= WALL).dist;
  return Uint8Array.from(walls, (d) => (d <= 1.5 ? 1 : 0));
}

/** The seams open last: every other crack in the first 85% of the plan, the seams in the rest. */
function seamsLast(order, crack, seam) {
  const spread = (pixels, from, to) => {
    pixels.sort((p, q) => order[p] - order[q]);
    pixels.forEach((i, place) => {
      order[i] = from + ((to - from) * place) / Math.max(1, pixels.length - 1);
    });
  };
  const art = [];
  const seams = [];
  for (let i = 0; i < W * H; i += 1) if (crack[i]) (seam[i] ? seams : art).push(i);
  spread(art, 0, 0.85);
  spread(seams, 0.85, 1);
}

/**
 * Which way each plate lies from the sphere's middle, by its grey, and how far it spreads from there
 * (radians): for it to move out along as the shell breaks, drawn only where it can be.
 */
function plateDirections(plateOf) {
  const sums = new Map();
  for (let i = 0; i < W * H; i += 1) {
    if (!plateOf[i]) continue;
    const v = toSphere(i);
    const sum = sums.get(plateOf[i]) ?? [0, 0, 0];
    sums.set(plateOf[i], [sum[0] + v[0], sum[1] + v[1], sum[2] + v[2]]);
  }
  const middles = new Map(
    [...sums].map(([grey, [x, y, z]]) => {
      const length = Math.hypot(x, y, z) || 1;
      return [grey, [x / length, y / length, z / length]];
    }),
  );
  // How far each plate spreads from its middle: the widest angle to any of its pixels.
  const spreads = new Map();
  for (let i = 0; i < W * H; i += 1) {
    const middle = middles.get(plateOf[i]);
    if (!middle) continue;
    const v = toSphere(i);
    const angle = Math.acos(Math.min(1, v[0] * middle[0] + v[1] * middle[1] + v[2] * middle[2]));
    spreads.set(plateOf[i], Math.max(spreads.get(plateOf[i]) ?? 0, angle));
  }
  const round = (n) => Math.round(n * 1e6) / 1e6;
  return [...middles]
    .sort(([a], [b]) => a - b)
    .map(([grey, [x, y, z]]) => ({
      grey,
      x: round(x),
      y: round(y),
      z: round(z),
      spread: round(spreads.get(grey) ?? 0),
    }));
}

const crack = readCracks();
// The art's own plates, then the seams that split the large ones, cut into the cracks.
const seam = breakingSeams(plates(wallsOf(crack, distanceTo((i) => !crack[i]).dist)).plateOf);
for (let i = 0; i < W * H; i += 1) if (seam[i]) crack[i] = 1;
// How deep into its crack each crack pixel is: a fissure's middle the deepest.
const inside = distanceTo((i) => !crack[i]).dist;
const outside = distanceTo((i) => crack[i] === 1);
const order = crackingOrder(crack, inside, outside.dist);
seamsLast(order, crack, seam);
const { plateOf, count } = plates(wallsOf(crack, inside));
const directions = plateDirections(plateOf);
writeFileSync(PLATES_OUTPUT, `${JSON.stringify(directions, null, 2)}\n`);
// Which plate each cell of a coarse grid over the map is on, read at its middle: by its place in
// crack-plates.json, one base-36 digit a cell, row by row.
const indexOf = new Map(directions.map(({ grey }, k) => [grey, k]));
let cells = "";
for (let y = 0; y < GRID_H; y += 1) {
  for (let x = 0; x < GRID_W; x += 1) {
    const i = Math.floor(((y + 0.5) * H) / GRID_H) * W + Math.floor(((x + 0.5) * W) / GRID_W);
    cells += (indexOf.get(plateOf[i]) ?? 0).toString(36);
  }
}
writeFileSync(GRID_OUTPUT, `${JSON.stringify({ width: GRID_W, height: GRID_H, cells })}\n`);

// Laid out as src/features/progress/logic/crack-atlas.ts says, all in greys: a ramp of
// every grey across the top rows; how near a crack, at full detail; then, side by side at
// half detail, when it opens and which plate.
const RAMP_ROWS = 2;
const HALF_TOP = RAMP_ROWS + H;
const png = new PNG({ width: W, height: HALF_TOP + H / 2 });
const grey = (x, y, value) => {
  const k = (y * W + x) * 4;
  const v = Math.round(Math.min(1, Math.max(0, value)) * 255);
  png.data[k] = v;
  png.data[k + 1] = v;
  png.data[k + 2] = v;
  png.data[k + 3] = 255;
};
for (let y = 0; y < RAMP_ROWS; y += 1) for (let x = 0; x < W; x += 1) grey(x, y, x / (W - 1));
const openOf = (i) => (crack[i] ? order[i] : outside.near[i] >= 0 ? order[outside.near[i]] : 1);
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    const i = y * W + x;
    grey(
      x,
      RAMP_ROWS + y,
      crack[i]
        ? 0.5 + (0.5 * Math.min(inside[i], DEEP)) / DEEP
        : 0.5 * (1 - Math.min(outside.dist[i], GLOW) / GLOW),
    );
  }
}
for (let y = 0; y < H / 2; y += 1) {
  for (let x = 0; x < W / 2; x += 1) {
    const block = [
      at(2 * x, 2 * y),
      at(2 * x + 1, 2 * y),
      at(2 * x, 2 * y + 1),
      at(2 * x + 1, 2 * y + 1),
    ];
    // The earliest of the four it stands for, so a crack never opens later for being halved.
    grey(x, HALF_TOP + y, Math.min(...block.map(openOf)));
    grey(W / 2 + x, HALF_TOP + y, plateOf[block[0]] / 255);
  }
}
writeFileSync(OUTPUT, PNG.sync.write(png));
console.log(
  `Wrote ${OUTPUT} (${W}×${HALF_TOP + H / 2}, ${count} plates), ${PLATES_OUTPUT} and ${GRID_OUTPUT}.`,
);
