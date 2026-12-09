// 2026-12-07 restart, plan item #3: the ground at true scale (1 tile = 10 m), generated from the real
// Earth data in world/earth.ts. The data says what each 10 km is like (height, ruggedness, trees, water,
// bare ground, snow, climate); this file fills in everything smaller, the same way every time for the
// same spot, so any piece of the planet can be built when someone walks or looks there.
//
// Map tiles are counted from the place the game started: tile (gx, gy) is gx*10 m east and gy*10 m
// south of it. East-west wraps all the way round the globe.
import { SPOT_STOCK } from "./gather";
import type { NodeType } from "../data/types";
import { ROCK_INDEX } from "../science/rocks";
import { TILE_M } from "../science/vehicles";
import type { Earth } from "./earth";
import { Tile, type ResourceNode } from "./map";

/** metres in one degree of latitude */
export const M_PER_DEG = 111_320;

/** what the painter tints the ground with, beyond its tile kind */
export enum Tint { Temperate, Dry, Desert, Tundra, Snow, Tropical, Bare }

export interface Origin { lat: number; lon: number }

/** tile -> degrees, around the start point (an equirectangular frame at the start's latitude) */
export function tileToLatLon(o: Origin, gx: number, gy: number) {
  const lat = o.lat - (gy * TILE_M) / M_PER_DEG;
  const lon = o.lon + (gx * TILE_M) / (M_PER_DEG * Math.cos((o.lat * Math.PI) / 180));
  return { lat: Math.max(-89.99, Math.min(89.99, lat)), lon: ((((lon + 180) % 360) + 360) % 360) - 180 };
}
export function latLonToTile(o: Origin, lat: number, lon: number) {
  let dl = lon - o.lon; dl = ((((dl + 180) % 360) + 360) % 360) - 180;
  return { gx: (dl * M_PER_DEG * Math.cos((o.lat * Math.PI) / 180)) / TILE_M, gy: ((o.lat - lat) * M_PER_DEG) / TILE_M };
}
/** tiles once round the globe at the start's latitude */
export const wrapTiles = (o: Origin) => Math.round((360 * M_PER_DEG * Math.cos((o.lat * Math.PI) / 180)) / TILE_M);

// ---- noise on global tile coordinates ----
function hash(x: number, y: number, s: number) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** fractal noise, 0..1 */
export function fbm(x: number, y: number, s: number, oct = 4) {
  let sum = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { sum += vnoise(x * f, y * f, s + i * 17) * amp; norm += amp; f *= 2.03; amp *= 0.5; }
  return sum / norm;
}

/** noise x on the globe: the seam where it wraps sits on the far side of the world from the start */
const wrapX = (gx: number, wrap: number) => ((((gx + wrap / 2) % wrap) + wrap) % wrap) - wrap / 2;

/** the forest noise's own spread, measured once, so a cell with 30% trees comes out 30% forest */
const FOREST_Q = (() => {
  const v: number[] = [];
  for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const x = i * 37.1, y = j * 41.3; v.push(fbm(x / 50, y / 50, 25, 4) * 0.9 + fbm(x / 4, y / 4, 26, 1) * 0.1); }
  return v.sort((a, b) => a - b);
})();
const forestCut = (share: number) => share <= 0.01 ? -1 : share >= 0.99 ? 2 : FOREST_Q[Math.min(FOREST_Q.length - 1, Math.floor(share * FOREST_Q.length))];

export interface GroundPatch {
  /** window origin in global tiles, and size */
  ox: number; oy: number; w: number; h: number;
  tiles: Uint8Array; shade: Float32Array; rock: Uint8Array; tint: Uint8Array;
  /** metres above sea level, per tile */
  height: Float32Array;
  nodes: ResourceNode[];
}

/** what the 10 km data says, read once per 8 x 8 tiles and blended between */
interface Coarse { h: number; relief: number; tree: number; wet: number; bare: number; snow: number }

/** The sea and big lakes as a smooth 0..100 share: open sea counts as all water. */
function wetShare(E: Earth, lat: number, lon: number) {
  const s = E.spot(lat, lon);
  return s.sea ? 100 : s.water;
}

/** Fill a window of the planet: ox, oy is its top-left tile; tiles inside come out the same whatever the window. */
/** The land of a window of global tiles. Built with a margin round it and cropped, so the slopes, shores
 *  and scenery at its edges match the neighbouring window exactly: walking on, there is no seam. */
export function groundPatch(E: Earth, o: Origin, ox: number, oy: number, w: number, h: number, firstId = 1): GroundPatch {
  const M = 4, W = w + 2 * M, r = rawPatch(E, o, ox - M, oy - M, W, h + 2 * M);
  const crop = <T extends Uint8Array | Float32Array>(a: T, out: T) => { for (let y = 0; y < h; y++) out.set(a.subarray((y + M) * W + M, (y + M) * W + M + w), y * w); return out; };
  const nodes: ResourceNode[] = [];
  let id = firstId;
  for (const n of r.nodes) if (n.x >= M && n.y >= M && n.x < M + w && n.y < M + h) nodes.push({ ...n, id: id++, x: n.x - M, y: n.y - M });
  return { ox, oy, w, h, tiles: crop(r.tiles, new Uint8Array(w * h)), shade: crop(r.shade, new Float32Array(w * h)), rock: crop(r.rock, new Uint8Array(w * h)), tint: crop(r.tint, new Uint8Array(w * h)), height: crop(r.height, new Float32Array(w * h)), nodes };
}

/** climate for the painter's tints, read on a 1.28 km lattice of global tiles and blended between */
const CLIM_S = 128;
function rawPatch(E: Earth, o: Origin, ox: number, oy: number, w: number, h: number, firstId = 1): GroundPatch {
  const N = w * h;
  const tiles = new Uint8Array(N), shade = new Float32Array(N), rock = new Uint8Array(N), tint = new Uint8Array(N), height = new Float32Array(N);
  // the coarse layer on a lattice every S tiles (80 m), on global coordinates so neighbouring windows agree
  const S = 8;
  const lx0 = Math.floor(ox / S) - 1, ly0 = Math.floor(oy / S) - 1, LW = Math.ceil(w / S) + 3, LH = Math.ceil(h / S) + 3;
  const lat: Coarse[] = new Array(LW * LH);
  const wrap = wrapTiles(o);
  for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) {
    const gx = (lx0 + i) * S, gy = (ly0 + j) * S, p = tileToLatLon(o, gx, gy), sp = E.spot(p.lat, p.lon);
    lat[j * LW + i] = { h: sp.height, relief: sp.relief, tree: sp.tree, wet: wetShare(E, p.lat, p.lon), bare: sp.bare, snow: sp.snow };
  }
  const coarse = (gx: number, gy: number, k: keyof Coarse) => {
    const fx = gx / S - lx0, fy = gy / S - ly0, i = Math.floor(fx), j = Math.floor(fy), tx = fx - i, ty = fy - j;
    const a = lat[j * LW + i][k], b = lat[j * LW + i + 1][k], c = lat[(j + 1) * LW + i][k], d = lat[(j + 1) * LW + i + 1][k];
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
  // climate for tints, on its own coarse lattice (it changes over tens of km, but must not jump at a window's edge)
  const cx0 = Math.floor(ox / CLIM_S), cy0 = Math.floor(oy / CLIM_S), CW = Math.ceil((ox + w) / CLIM_S) - cx0 + 1, CH = Math.ceil((oy + h) / CLIM_S) - cy0 + 1;
  const cT = new Float32Array(CW * CH), cR = new Float32Array(CW * CH);
  for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
    const p = tileToLatLon(o, (cx0 + i) * CLIM_S, (cy0 + j) * CLIM_S), cl = E.climate(p.lat, p.lon);
    cT[j * CW + i] = cl.tempC.reduce((a, b) => a + b, 0) / 12; cR[j * CW + i] = cl.precip.reduce((a, b) => a + b, 0) / 12;
  }
  const climAt = (a: Float32Array, gx: number, gy: number) => {
    const fx = gx / CLIM_S - cx0, fy = gy / CLIM_S - cy0, i = Math.min(CW - 2, Math.floor(fx)), j = Math.min(CH - 2, Math.floor(fy)), tx = fx - i, ty = fy - j;
    return (a[j * CW + i] * (1 - tx) + a[j * CW + i + 1] * tx) * (1 - ty) + (a[(j + 1) * CW + i] * (1 - tx) + a[(j + 1) * CW + i + 1] * tx) * ty;
  };

  // heights: the real 10 km height, with ruggedness added at 2 km, 400 m and 80 m scales
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = ox + x, gy = oy + y, wx = wrapX(gx, wrap);
    const base = coarse(gx, gy, "h"), rel = Math.max(3, coarse(gx, gy, "relief"));
    const big = fbm(wx / 200, gy / 200, 11, 3) - 0.5, mid2 = fbm(wx / 40, gy / 40, 12, 3) - 0.5, small = fbm(wx / 8, gy / 8, 13, 2) - 0.5;
    const ridge = 1 - Math.abs(fbm(wx / 120, gy / 120, 14, 3) * 2 - 1);
    height[y * w + x] = base + rel * (1.6 * big + 0.6 * mid2 + 0.08 * small) + (rel > 120 ? rel * 0.5 * (ridge - 0.5) : 0);
  }
  // open water: the real 133 m water map, read through a gentle wobble so coasts and banks wander
  // naturally below that scale instead of showing its pixels
  const water = new Uint8Array(N), shore = new Uint8Array(N);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = ox + x, gy = oy + y, wx = wrapX(gx, wrap);
    const jx = (fbm(wx / 14, gy / 14, 61, 3) - 0.5) * 16 + (fbm(wx / 3, gy / 3, 62, 2) - 0.5) * 3, jy = (fbm(wx / 14, gy / 14, 63, 3) - 0.5) * 16 + (fbm(wx / 3, gy / 3, 64, 2) - 0.5) * 3;
    const p = tileToLatLon(o, gx + jx, gy + jy);
    water[y * w + x] = E.isWater(p.lat, p.lon) ? 1 : 0;
  }
  // land within two tiles of water
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (water[y * w + x]) continue;
    search: for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < w && yy < h && water[yy * w + xx]) { shore[y * w + x] = 1; break search; }
    }
  }
  // tiles
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, gx = ox + x, gy = oy + y, wx = wrapX(gx, wrap);
    const H = height[i];
    const hx = height[y * w + Math.min(w - 1, x + 1)] - height[y * w + Math.max(0, x - 1)], hy = height[Math.min(h - 1, y + 1) * w + x] - height[Math.max(0, y - 1) * w + x];
    const slope = Math.hypot(hx, hy) / (2 * TILE_M);
    const tree = coarse(gx, gy, "tree") / 100, bare = coarse(gx, gy, "bare") / 100, snow = coarse(gx, gy, "snow") / 100;
    let t: Tile;
    if (water[i]) t = Tile.Water;
    else if (shore[i] && H < 12) t = Tile.Sand; // the beach
    else if (slope > 0.32 + (fbm(wx / 20, gy / 20, 23, 2) - 0.5) * 0.2) t = Tile.Hill;
    else if (bare > 0.5 && fbm(wx / 30, gy / 30, 24, 3) < bare) t = Tile.Sand;
    else if (fbm(wx / 50, gy / 50, 25, 4) * 0.9 + fbm(wx / 4, gy / 4, 26, 1) * 0.1 < forestCut(tree)) t = Tile.Forest;
    else t = Tile.Grass;
    tiles[i] = t;
    // the painter's tint
    const meanT = climAt(cT, gx, gy), rain = climAt(cR, gx, gy);
    let k = Tint.Temperate;
    if (snow > 0.4 && fbm(wx / 40, gy / 40, 27, 3) < snow) k = Tint.Snow;
    else if (t === Tile.Hill && slope > 0.6) k = Tint.Bare;
    else if (bare > 0.5 || rain < 0.6) k = Tint.Desert;
    else if (meanT < -3 && tree < 0.25) k = Tint.Tundra;
    else if (rain < 1.4) k = Tint.Dry;
    else if (meanT > 22 && rain > 4) k = Tint.Tropical;
    tint[i] = k;
    // shade: light from the north-west on the real slopes, plus a little grain
    const lit = Math.max(-1, Math.min(1, (-hx - hy) / (2 * TILE_M) * 1.5));
    shade[i] = Math.max(0, Math.min(1, 0.5 + lit * 0.35 + (hash(gx, gy, 31) - 0.5) * 0.3));
    // rock: the real rock map isn't reachable yet, so a plausible guess from the land's shape
    const prov = fbm(wx / 900, gy / 900, 41, 3), sedn = fbm(wx / 500, gy / 500, 42, 3);
    rock[i] = t === Tile.Water || t === Tile.Sand ? ROCK_INDEX.alluvium
      : t === Tile.Hill || coarse(gx, gy, "relief") > 250 ? (prov < 0.45 ? ROCK_INDEX.granite : prov < 0.62 ? ROCK_INDEX.gneiss : ROCK_INDEX.basalt)
      : sedn < 0.38 ? ROCK_INDEX.shale : sedn < 0.62 ? ROCK_INDEX.sandstone : ROCK_INDEX.limestone;
  }
  // scenery: trees, bushes, grass and stones, placed by the same dice for the same tile every time
  const nodes: ResourceNode[] = [];
  let id = firstId;
  const put = (type: NodeType, x: number, y: number, gx: number, gy: number) => {
    const r1 = hash(gx, gy, 51), r2 = hash(gx, gy, 52), r3 = hash(gx, gy, 53);
    // 2026-12-07 restart #4: fallen branches and loose stones hold what one spot really has; the rest is scenery
    const st = SPOT_STOCK[type], amt = st ? Math.round(st[0] + (st[1] - st[0]) * hash(gx, gy, 54)) : 1;
    nodes.push({ id: id++, type, x, y, amount: amt, max: amt, ox: (r1 - 0.5) * 0.3, oy: (r2 - 0.5) * 0.3, scale: 0.85 + r3 * 0.3 });
  };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, t = tiles[i], gx = ox + x, gy = oy + y, p = hash(gx, gy, 50), k = tint[i];
    if (k === Tint.Snow) continue;
    if (t === Tile.Forest) { if (p < 0.42) put("tree", x, y, gx, gy); else if (p < 0.47) put("deadwood", x, y, gx, gy); else if (p < 0.5) put("berry", x, y, gx, gy); else if (p < 0.54) put("litter", x, y, gx, gy); }
    else if (t === Tile.Grass) {
      const tree = coarse(gx, gy, "tree") / 100;
      if (p < 0.016) put("grass", x, y, gx, gy); else if (p < 0.024 && k !== Tint.Desert) put("berry", x, y, gx, gy); else if (p < 0.03) put("rock", x, y, gx, gy);
      else if (p < 0.03 + 0.03 * tree) put("tree", x, y, gx, gy);
      else if (p < 0.03 + 0.036 * tree) put("deadwood", x, y, gx, gy); // a fallen limb under the odd tree out in the open
      else if (p < 0.03 + 0.042 * tree && k !== Tint.Desert) put("litter", x, y, gx, gy); // restart #7: leaves drifted under it
    } else if (t === Tile.Hill) { if (p < 0.1) put("rock", x, y, gx, gy); }
    else if (t === Tile.Sand && k === Tint.Desert && p < 0.006) put("rock", x, y, gx, gy);
  }
  return { ox, oy, w, h, tiles, shade, rock, tint, height, nodes };
}

/** the nearest dry, walkable tile to (cx, cy) inside a patch */
export function nearestDry(p: GroundPatch, cx: number, cy: number) {
  for (let r = 0; r < Math.max(p.w, p.h); r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = cx + dx, y = cy + dy;
    if (x < 3 || y < 3 || x >= p.w - 4 || y >= p.h - 4) continue;
    let ok = true;
    for (let j = 0; j < 3 && ok; j++) for (let i = 0; i < 3; i++) { const t = p.tiles[(y + j) * p.w + x + i]; if (t === Tile.Water || t === Tile.Hill) { ok = false; break; } }
    if (ok) return { x, y };
  }
  return { x: cx, y: cy };
}
