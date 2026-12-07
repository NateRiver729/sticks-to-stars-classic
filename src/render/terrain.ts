// High-detail ground, painted pixel by pixel in chunks as the camera reaches them. Coastlines are crisp
// and wander naturally instead of following the tile grid; grass, forest floor, sand and rock blend into
// each other; water darkens with depth and pales over the shallows, with wet sand and a line of foam
// where it meets the shore. Each chunk is painted once and kept (the oldest are dropped).
import type { World } from "../world/world";

// the tile kinds (as in world/map.ts), copied so the painting worker stays small
const Tile = { Water: 0, Sand: 1, Grass: 2, Forest: 3, Hill: 4 } as const;
/** what painting needs to know about a world (sent to the worker once) */
export interface GroundSrc { tiles: Uint8Array; w: number; h: number; seed: number; moon: boolean; dist: Float32Array; tint?: Uint8Array; ox?: number; oy?: number }
export function groundSrc(w: World): GroundSrc {
  const src: GroundSrc = { tiles: w.tiles.slice(), w: w.w, h: w.h, seed: w.seed % 100000, moon: w.surface === "moon", dist: new Float32Array(0), tint: w.tint?.slice(), ox: w.ox, oy: w.oy };
  src.dist = shoreDistance(src);
  return src;
}

/** tiles per chunk side, and pixels per tile in a chunk */
export const CHUNK = 16, CPX = 48;
type RGB = [number, number, number];

const EARTH: Record<number, RGB> = {
  [Tile.Sand]: [218, 200, 146], [Tile.Grass]: [106, 152, 74], [Tile.Forest]: [70, 112, 54], [Tile.Hill]: [100, 132, 72],
};
const MOON: Record<number, RGB> = {
  [Tile.Water]: [52, 54, 62], [Tile.Sand]: [98, 98, 104], [Tile.Grass]: [146, 146, 152], [Tile.Forest]: [176, 176, 182], [Tile.Hill]: [124, 122, 126],
};
/** 2026-12-07 restart: the real Earth's ground colours by climate (see world/ground.ts Tint):
 *  temperate, dry grass, desert, tundra, snow and ice, tropical, bare rock */
const TINTS: Record<number, Partial<Record<number, RGB>>> = {
  1: { [Tile.Grass]: [146, 156, 84], [Tile.Forest]: [92, 112, 58], [Tile.Hill]: [138, 134, 92] },
  2: { [Tile.Grass]: [196, 172, 118], [Tile.Sand]: [222, 194, 140], [Tile.Forest]: [130, 128, 74], [Tile.Hill]: [176, 146, 104] },
  3: { [Tile.Grass]: [122, 128, 92], [Tile.Forest]: [74, 94, 64], [Tile.Hill]: [116, 112, 98] },
  4: { [Tile.Grass]: [232, 236, 242], [Tile.Forest]: [206, 214, 222], [Tile.Hill]: [214, 220, 228], [Tile.Sand]: [226, 230, 236] },
  5: { [Tile.Grass]: [86, 152, 62], [Tile.Forest]: [44, 100, 42] },
  6: { [Tile.Grass]: [128, 124, 114], [Tile.Hill]: [124, 118, 110], [Tile.Forest]: [96, 104, 84] },
};
export function tinted(base: RGB, tile: number, tint: number): RGB { return TINTS[tint]?.[tile] ?? base; }

const DEEP: RGB = [22, 58, 96], SHALLOW: RGB = [62, 132, 160], WET: RGB = [150, 132, 92], FOAM: RGB = [226, 238, 240];

// ---- noise: hashed value noise, smooth, tileable enough for a map ----
function hash(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, s: number, oct = 4) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { sum += vnoise(x * f, y * f, s + i * 17) * amp; f *= 2.03; amp *= 0.5; }
  return sum / (1 - Math.pow(0.5, oct));
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** distance (in tiles) from every tile to the nearest tile of the other kind: land→water for land, water→land for water */
function shoreDistance(w: { tiles: Uint8Array; w: number; h: number }) {
  const W = w.w, H = w.h, d = new Float32Array(W * H).fill(1e9);
  const q: number[] = [];
  for (let i = 0; i < W * H; i++) {
    const wet = w.tiles[i] === Tile.Water, x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if ((w.tiles[ny * W + nx] === Tile.Water) !== wet) { d[i] = 0.5; q.push(i); break; }
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i / W) | 0, wet = w.tiles[i] === Tile.Water;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if ((w.tiles[j] === Tile.Water) === wet && d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); }
    }
  }
  return d;
}

/** Painted chunks for one world, kept in a small cache. Painting happens on a worker so panning never
 * stutters; without workers it falls back to painting here, a little each frame. */
export class TerrainChunks {
  private cache = new Map<number, ImageBitmap | OffscreenCanvas>();
  private pending = new Set<number>();
  private worker: Worker | null = null;
  private gen = 0;
  private src: GroundSrc;
  constructor(private w: World, private max = 64) {
    this.src = groundSrc(w);
    try {
      this.worker = new Worker(new URL("./terrain.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (e) => {
        const m = e.data as { gen: number; k: number; bmp: ImageBitmap };
        if (m.gen !== this.gen) { m.bmp.close(); return; }
        this.pending.delete(m.k); this.store(m.k, m.bmp);
      };
      this.worker.onerror = () => { this.worker = null; this.pending.clear(); };
      this.worker.postMessage({ gen: this.gen, src: this.src });
    } catch { this.worker = null; }
  }
  get cols() { return Math.ceil(this.w.w / CHUNK); }
  get rows() { return Math.ceil(this.w.h / CHUNK); }
  get busy() { return this.pending.size; }
  /** a painted chunk, or undefined if it isn't painted yet */
  get(cx: number, cy: number) {
    const k = cy * 1000 + cx, c = this.cache.get(k);
    if (c) { this.cache.delete(k); this.cache.set(k, c); }
    return c;
  }
  /** ask for a chunk; returns it straight away only when painting here (no worker) */
  request(cx: number, cy: number) {
    const k = cy * 1000 + cx;
    if (this.cache.has(k)) return this.cache.get(k);
    if (this.worker) {
      if (!this.pending.has(k) && this.pending.size < 6) { this.pending.add(k); this.worker.postMessage({ gen: this.gen, cx, cy, k }); }
      return undefined;
    }
    const cv = paintChunk(this.src, cx, cy);
    this.store(k, cv);
    return cv;
  }
  get threaded() { return !!this.worker; }
  private store(k: number, cv: ImageBitmap | OffscreenCanvas) {
    this.cache.set(k, cv);
    while (this.cache.size > this.max) { const old = this.cache.keys().next().value!; const o = this.cache.get(old); if (o && "close" in o) o.close(); this.cache.delete(old); }
  }
  /** forget everything (the map changed) */
  clear() {
    this.gen++; this.cache.clear(); this.pending.clear(); this.src = groundSrc(this.w);
    this.worker?.postMessage({ gen: this.gen, src: this.src });
  }
}

  /** land/water and land-type mix at a point in tile units, with the edge wandering on noise */
export function paintChunk(src: GroundSrc, cx: number, cy: number): OffscreenCanvas {
  const w = src, W = w.w, H = w.h, moon = w.moon, s = w.seed;
  const tilesW = Math.min(CHUNK, W - cx * CHUNK), tilesH = Math.min(CHUNK, H - cy * CHUNK);
  const pw = tilesW * CPX, ph = tilesH * CPX;
  const cv = new OffscreenCanvas(pw, ph);
  const c = cv.getContext("2d")!;
  const img = c.createImageData(pw, ph), D = img.data;
  const tile = (x: number, y: number) => w.tiles[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  const tintAt = (x: number, y: number) => w.tint ? w.tint[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))] : 0;
  const dist = (x: number, y: number) => w.dist[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  const pal = moon ? MOON : EARTH;
  const R2 = 1 / (1.35 * 1.35);
  const distAt = (x: number, y: number) => { // bilinear, so depth has no steps
    const gx = x - 0.5, gy = y - 0.5, i = Math.floor(gx), j = Math.floor(gy), u = gx - i, v = gy - j;
    return dist(i, j) * (1 - u) * (1 - v) + dist(i + 1, j) * u * (1 - v) + dist(i, j + 1) * (1 - u) * v + dist(i + 1, j + 1) * u * v;
  };
  const col: RGB = [0, 0, 0];
  // everything smooth is worked out on a coarse grid (every STEP pixels) and blended between: the
  // wandering edge, the soft kernel over the tiles, depth, slope. Only the crisp bits run per pixel.
  const STEP = 4, gw = Math.ceil(pw / STEP) + 2, gh = Math.ceil(ph / STEP) + 2, N = gw * gh;
  const fWat = new Float32Array(N), fR = new Float32Array(N), fG = new Float32Array(N), fB = new Float32Array(N), fHill = new Float32Array(N);
  const fDep = new Float32Array(N), fBig = new Float32Array(N), fSw = new Float32Array(N), fSl = new Float32Array(N);
  const hgt = (x: number, y: number) => fbm(x * 0.6, y * 0.6, s + 31, 3);
  const sand = pal[Tile.Sand];
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
    const tx = cx * CHUNK + (i * STEP) / CPX, ty = cy * CHUNK + (j * STEP) / CPX, o = j * gw + i;
    // wander the sample point so edges follow the land, not the grid
    const wx = tx + (fbm(tx * 0.45, ty * 0.45, s + 3, 3) - 0.5) * 0.9, wy = ty + (fbm(tx * 0.45, ty * 0.45, s + 7, 3) - 0.5) * 0.9;
    // a round, soft kernel over the 4x4 tiles around the point: single tiles come out as blobs, not
    // diamonds, and no straight tile edge survives
    const ix = Math.floor(wx - 0.5), iy = Math.floor(wy - 0.5);
    let water = 0, lr = 0, lg = 0, lb = 0, lw = 0, hw = 0, tot = 0;
    for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) {
      const ex = ix + dx + 0.5 - wx, ey = iy + dy + 0.5 - wy, d2 = (ex * ex + ey * ey) * R2;
      if (d2 >= 1) continue;
      const q = (1 - d2) * (1 - d2), t = tile(ix + dx, iy + dy);
      tot += q;
      if (!moon && t === Tile.Water) { water += q; continue; } // water tiles don't colour the land
      if (t === Tile.Hill) hw += q;
      const p = w.tint ? tinted(pal[t], t, tintAt(ix + dx, iy + dy)) : pal[t], k = q * q; // squared again: firmer blends between kinds of land
      lr += p[0] * k; lg += p[1] * k; lb += p[2] * k; lw += k;
    }
    water /= tot; hw /= tot;
    if (lw) { lr /= lw; lg /= lw; lb /= lw; } else { lr = sand[0]; lg = sand[1]; lb = sand[2]; }
    if (!moon) { const beach = smooth(0.2, 0.45, water) * 0.7; lr += (sand[0] - lr) * beach; lg += (sand[1] - lg) * beach; lb += (sand[2] - lb) * beach; }
    fWat[o] = water; fR[o] = lr; fG[o] = lg; fB[o] = lb; fHill[o] = hw;
    fBig[o] = fbm(tx * 0.35, ty * 0.35, s + 11, 4);
    fDep[o] = moon ? 0 : smooth(0, 3.2, Math.max(0, distAt(wx, wy) - 0.5) + (1 - water) * 0.8 + (fBig[o] - 0.5) * 0.8);
    fSw[o] = moon ? 0 : (fbm(tx * 1.3 + 40, ty * 1.3, s + 41, 3) - 0.5) * 0.12;
    fSl[o] = hw > 0 ? (hgt(tx - 0.08, ty - 0.08) - hgt(tx + 0.08, ty + 0.08)) * 6 : 0;
  }
  for (let py = 0; py < ph; py++) {
    const ty = cy * CHUNK + (py + 0.5) / CPX, gy = py / STEP, j = gy | 0, v = gy - j;
    for (let px = 0; px < pw; px++) {
      const tx = cx * CHUNK + (px + 0.5) / CPX, gx = px / STEP, i = gx | 0, u = gx - i, o = j * gw + i;
      const w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w01 = (1 - u) * v, w11 = u * v;
      const L = (f: Float32Array) => f[o] * w00 + f[o + 1] * w10 + f[o + gw] * w01 + f[o + gw + 1] * w11;
      const water = L(fWat), lr = L(fR), lg = L(fG), lb = L(fB), hw = L(fHill);
      const edge = smooth(0.46, 0.54, water);
      // texture: broad patches and fine grain
      const big = L(fBig), fine = vnoise(tx * 9, ty * 9, s + 23), grain = hash(px + cx * 9973, py + cy * 7919, s);
      let k = 0.88 + big * 0.2 + (fine - 0.5) * 0.08 + (grain - 0.5) * 0.05;
      // hills: light from the north-west, from the slope of a smooth height field
      if (hw > 0.01) k *= 1 + Math.max(-0.07, Math.min(0.07, L(fSl) * 0.12)) * hw;
      if (moon) { col[0] = lr * k; col[1] = lg * k; col[2] = lb * k; }
      else {
        // water colour: deep to shallow by distance from land, with soft swirls
        const depth = L(fDep), swirl = L(fSw);
        const wr = SHALLOW[0] + (DEEP[0] - SHALLOW[0]) * depth, wg = SHALLOW[1] + (DEEP[1] - SHALLOW[1]) * depth, wb = SHALLOW[2] + (DEEP[2] - SHALLOW[2]) * depth;
        // shore: wet sand just inland, foam just offshore
        const wet = smooth(0.32, 0.46, water) * (1 - edge), foam = smooth(0.54, 0.58, water) * (1 - smooth(0.58, 0.68, water));
        let r = lr * k, g = lg * k, b = lb * k;
        r += (WET[0] - r) * wet * 0.55; g += (WET[1] - g) * wet * 0.55; b += (WET[2] - b) * wet * 0.55;
        let qr = wr * (1 + swirl), qg = wg * (1 + swirl), qb = wb * (1 + swirl);
        const fo = foam * (0.55 + fine * 0.45);
        qr += (FOAM[0] - qr) * fo; qg += (FOAM[1] - qg) * fo; qb += (FOAM[2] - qb) * fo;
        col[0] = r + (qr - r) * edge; col[1] = g + (qg - g) * edge; col[2] = b + (qb - b) * edge;
      }
      const q = (py * pw + px) * 4;
      D[q] = col[0]; D[q + 1] = col[1]; D[q + 2] = col[2]; D[q + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  decorate(src, c, cx, cy, tilesW, tilesH);
  return cv;
}

/** crisp details on top: grass blades, flowers, pebbles, rock cracks, moon craters */
function decorate(w: GroundSrc, c: OffscreenCanvasRenderingContext2D, cx: number, cy: number, tw: number, th: number) {
  const W = w.w, s = w.seed;
  let n = 0;
  const r = () => hash(n++, cx * 131 + cy * 977, s + 99);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const gx = cx * CHUNK + x, gy = cy * CHUNK + y, t = w.tiles[gy * W + gx];
    const ox = x * CPX, oy = y * CPX;
    if (w.moon) {
      if (r() < 0.18) { const R = 2 + r() * 6, px = ox + r() * CPX, py = oy + r() * CPX; c.fillStyle = "rgba(40,40,46,.35)"; c.beginPath(); c.arc(px, py, R, 0, 7); c.fill(); c.strokeStyle = "rgba(220,220,226,.25)"; c.lineWidth = 1; c.beginPath(); c.arc(px - 0.5, py - 0.5, R, Math.PI * 0.9, Math.PI * 1.9); c.stroke(); }
      for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(${r() < 0.5 ? "60,60,66" : "200,200,206"},.35)`; c.fillRect(ox + r() * CPX, oy + r() * CPX, 1.5, 1.5); }
      continue;
    }
    if (t === Tile.Grass || t === Tile.Forest) {
      const blades = t === Tile.Forest ? 7 : 10;
      for (let i = 0; i < blades; i++) {
        const px = ox + r() * CPX, py = oy + r() * CPX, hgt = 3 + r() * 5, lean = (r() - 0.5) * 3;
        c.strokeStyle = t === Tile.Forest ? `rgba(${36 + r() * 20},${70 + r() * 30},${28 + r() * 14},.7)` : `rgba(${120 + r() * 50},${165 + r() * 40},${80 + r() * 30},.65)`;
        c.lineWidth = 1; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + lean * 0.3, py - hgt * 0.6, px + lean, py - hgt); c.stroke();
      }
      if (t === Tile.Grass && r() < 0.12) { // a few wildflowers
        const px = ox + 6 + r() * (CPX - 12), py = oy + 6 + r() * (CPX - 12), hue = [["#f2e27a"], ["#f4f1ea"], ["#c99ae0"], ["#e88a8a"]][Math.floor(r() * 4)][0];
        for (let i = 0; i < 3; i++) { c.fillStyle = hue; c.beginPath(); c.arc(px + (r() - 0.5) * 8, py + (r() - 0.5) * 8, 1.4, 0, 7); c.fill(); }
      }
      if (t === Tile.Forest && r() < 0.3) { c.fillStyle = "rgba(40,30,18,.35)"; c.beginPath(); c.ellipse(ox + r() * CPX, oy + r() * CPX, 3 + r() * 3, 1.5, r() * 3, 0, 7); c.fill(); } // leaf litter
    } else if (t === Tile.Sand) {
      for (let i = 0; i < 10; i++) { c.fillStyle = r() < 0.5 ? "rgba(150,130,90,.35)" : "rgba(250,240,210,.4)"; c.fillRect(ox + r() * CPX, oy + r() * CPX, 1, 1); }
      if (r() < 0.08) { c.fillStyle = "rgba(240,232,214,.8)"; c.beginPath(); c.ellipse(ox + r() * CPX, oy + r() * CPX, 2, 1.3, r() * 3, 0, 7); c.fill(); } // a shell
    } else if (t === Tile.Hill) {
      for (let i = 0; i < 2; i++) { // pebbles with a lit top
        const px = ox + r() * CPX, py = oy + r() * CPX, R = 1.2 + r() * 2.2;
        c.fillStyle = "rgba(70,66,58,.55)"; c.beginPath(); c.ellipse(px, py + 0.8, R, R * 0.7, 0, 0, 7); c.fill();
        c.fillStyle = "rgba(176,172,156,.5)"; c.beginPath(); c.ellipse(px - 0.3, py - 0.2, R * 0.8, R * 0.55, 0, 0, 7); c.fill();
      }
      if (r() < 0.25) { c.strokeStyle = "rgba(60,56,48,.4)"; c.lineWidth = 1; c.beginPath(); let px = ox + r() * CPX, py = oy + r() * CPX; c.moveTo(px, py); for (let i = 0; i < 3; i++) { px += (r() - 0.5) * 10; py += 3 + r() * 5; c.lineTo(px, py); } c.stroke(); } // a crack
    }
  }
}
