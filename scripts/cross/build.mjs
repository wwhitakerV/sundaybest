#!/usr/bin/env node
// Makes the app's cross from its master (scripts/cross/cross.png, 3200×4800, on a clear
// ground): averaged down to 1024×1536 — small enough to hold in memory on any iPhone,
// sharp enough for the largest — its clear ground kept. Writes
// assets/images/progress/cross.png; run it after any change to the master
// (`npm run build:cross`). A test fails until it's run. Its colour is the planet's to give:
// the shader takes its shading and draws it in the theme's red, as satin.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pngjs from "pngjs";

const { PNG } = pngjs;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SOURCE = join(ROOT, "scripts/cross/cross.png");
const OUTPUT = join(ROOT, "assets/images/progress/cross.png");
const W = 1024;
const H = 1536;

const master = PNG.sync.read(readFileSync(SOURCE));
const out = new PNG({ width: W, height: H });
const sx = master.width / W;
const sy = master.height / H;
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    // Every master pixel this one stands for, averaged — weighted by how solid each is,
    // so the clear ground's hidden colour never bleeds into the cross's edge.
    let r = 0;
    let g = 0;
    let b = 0;
    let a = 0;
    let n = 0;
    for (
      let my = Math.floor(y * sy);
      my < Math.min(master.height, Math.ceil((y + 1) * sy));
      my += 1
    ) {
      for (
        let mx = Math.floor(x * sx);
        mx < Math.min(master.width, Math.ceil((x + 1) * sx));
        mx += 1
      ) {
        const i = (my * master.width + mx) * 4;
        const alpha = master.data[i + 3] / 255;
        r += master.data[i] * alpha;
        g += master.data[i + 1] * alpha;
        b += master.data[i + 2] * alpha;
        a += alpha;
        n += 1;
      }
    }
    const k = (y * W + x) * 4;
    out.data[k] = a > 0 ? Math.round(r / a) : 0;
    out.data[k + 1] = a > 0 ? Math.round(g / a) : 0;
    out.data[k + 2] = a > 0 ? Math.round(b / a) : 0;
    out.data[k + 3] = Math.round((a / n) * 255);
  }
}
writeFileSync(OUTPUT, PNG.sync.write(out));
console.log(`Wrote ${OUTPUT} (${W}×${H}).`);
