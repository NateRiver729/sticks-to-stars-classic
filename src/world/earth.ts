// 2026-12-07 restart, plan item #3: the real Earth. Real measured data for the whole planet, about
// every 10 km, baked by scripts/world/*.py into public/world/earth.bin.gz (height, relief, land cover,
// monthly climate) and public/world/water.bin.gz (rivers and lakes). Everything smaller is generated
// from it in world/ground.ts. The data loads once at start; after that every lookup is synchronous.

export interface ArrayInfo { name: string; dtype: string; shape: number[]; offset: number; scale: number; grid: "fine" | "clim" }
interface Header { arrays: ArrayInfo[]; sources: string[] }
type Num = Int16Array | Uint16Array | Uint8Array;

/** the land cover classes of ESA WorldCover, in the order the data stores them (index + 1; 0 = open sea) */
export const COVER = ["tree", "shrub", "grass", "crop", "built", "bare", "snow", "water", "wetland", "mangrove", "moss"] as const;
export type Cover = (typeof COVER)[number] | "sea";

export interface Climate {
  /** monthly means, Jan..Dec */
  tempC: number[]; tmaxC: number[]; tminC: number[];
  /** mm a day */
  precip: number[];
  /** % */
  rh: number[];
  /** m/s at 10 m */
  wind: number[];
  frostDays: number[];
  /** cm */
  snowDepth: number[];
}

export interface Spot {
  lat: number; lon: number;
  /** metres; sea floor is negative */
  height: number;
  /** spread of height inside the 10 km cell, m: how rugged the land is */
  relief: number;
  cover: Cover;
  /** % of the cell under trees, open water, bare ground, snow and ice */
  tree: number; water: number; bare: number; snow: number;
  sea: boolean;
}

/** One river or lake outline, in degrees. hole: an island inside the water. */
export interface WaterRing { lake: boolean; hole: boolean; pts: Float64Array }

export class Earth {
  private a: Record<string, Num> = {};
  readonly sources: string[];
  private cells = new Map<number, { off: number; len: number }>();
  private ringCache = new Map<number, WaterRing[]>();

  private maskIdx = new Map<number, { off: number; len: number }>();
  private maskCache = new Map<number, Uint8Array>();

  constructor(earthBin: ArrayBuffer, private waterBin?: ArrayBuffer, private maskBin?: ArrayBuffer) {
    const dv = new DataView(earthBin);
    if (String.fromCharCode(...new Uint8Array(earthBin, 0, 4)) !== "STE1") throw new Error("not an earth data file");
    const hl = dv.getUint32(4, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(earthBin, 8, hl))) as Header;
    this.sources = head.sources;
    const base = 8 + hl;
    for (const x of head.arrays) {
      const n = x.shape.reduce((p, q) => p * q, 1), off = base + x.offset;
      this.a[x.name] = x.dtype === "<i2" ? new Int16Array(earthBin, off, n) : x.dtype === "<u2" ? new Uint16Array(earthBin, off, n) : new Uint8Array(earthBin, off, n);
    }
    if (maskBin) {
      const m = new DataView(maskBin), count = m.getUint32(4, true);
      for (let i = 0; i < count; i++) {
        const p = 8 + i * 12;
        this.maskIdx.set(cellKey(m.getInt16(p, true), m.getInt16(p + 2, true)), { off: m.getUint32(p + 4, true), len: m.getUint32(p + 8, true) });
      }
    }
    if (waterBin) {
      const w = new DataView(waterBin);
      const count = w.getUint32(4, true);
      let p = 8;
      for (let i = 0; i < count; i++) {
        const la = w.getInt16(p, true), lo = w.getInt16(p + 2, true), len = w.getUint32(p + 4, true);
        this.cells.set(cellKey(la, lo), { off: p + 8, len });
        p += 8 + len;
      }
    }
  }

  // ---- the fine grid: 0.1 degree cells, 1800 rows from 90N, 3600 columns from 180W ----
  private fineIdx(lat: number, lon: number) {
    const r = Math.max(0, Math.min(1799, Math.floor((90 - lat) * 10)));
    const c = ((Math.floor((lon + 180) * 10) % 3600) + 3600) % 3600;
    return r * 3600 + c;
  }
  /** a fine value, bilinear between cell centres (wraps east-west) */
  private fine(name: string, lat: number, lon: number) {
    const arr = this.a[name];
    const fy = (90 - lat) * 10 - 0.5, fx = (lon + 180) * 10 - 0.5;
    const y0 = Math.floor(fy), x0 = Math.floor(fx), ty = fy - y0, tx = fx - x0;
    const at = (y: number, x: number) => arr[Math.max(0, Math.min(1799, y)) * 3600 + (((x % 3600) + 3600) % 3600)];
    const a = at(y0, x0) + (at(y0, x0 + 1) - at(y0, x0)) * tx;
    const b = at(y0 + 1, x0) + (at(y0 + 1, x0 + 1) - at(y0 + 1, x0)) * tx;
    return a + (b - a) * ty;
  }
  /** height in metres, smooth between cells */
  height(lat: number, lon: number) { return this.fine("height", lat, lon); }
  relief(lat: number, lon: number) { return this.fine("relief", lat, lon) * 4; }
  /** a smooth 0..100 share of the cell (tree, water, bare, snow) */
  share(name: "tree" | "water" | "bare" | "snow" | "crop" | "built", lat: number, lon: number) { return this.fine(name, lat, lon); }

  spot(lat: number, lon: number): Spot {
    const i = this.fineIdx(lat, lon), cls = this.a.cls[i];
    const height = this.height(lat, lon);
    const sea = cls === 0 && height <= 5;
    return {
      lat, lon, height, relief: this.relief(lat, lon), cover: cls === 0 ? (sea ? "sea" : "bare") : COVER[cls - 1],
      tree: this.share("tree", lat, lon), water: sea ? 100 : this.share("water", lat, lon), bare: this.share("bare", lat, lon), snow: this.share("snow", lat, lon), sea,
    };
  }

  /** monthly climate at a place, bilinear on the 0.5 x 0.625 degree grid */
  climate(lat: number, lon: number): Climate {
    const R = 361, C = 576;
    const fy = (90 - lat) / 0.5, fx = (lon + 180) / 0.625;
    const y0 = Math.max(0, Math.min(R - 2, Math.floor(fy))), x0 = Math.floor(fx), ty = Math.max(0, Math.min(1, fy - y0)), tx = fx - x0;
    const get = (name: string, scale: number) => {
      const arr = this.a[name], out: number[] = [];
      for (let m = 0; m < 12; m++) {
        const at = (y: number, x: number) => arr[m * R * C + y * C + (((x % C) + C) % C)];
        const a = at(y0, x0) + (at(y0, x0 + 1) - at(y0, x0)) * tx, b = at(y0 + 1, x0) + (at(y0 + 1, x0 + 1) - at(y0 + 1, x0)) * tx;
        out.push(Math.round((a + (b - a) * ty) * scale * 100) / 100);
      }
      return out;
    };
    // the climate grid is coarse: move its temperatures to this spot's real height (6.5 °C per km)
    const ce = this.a.celev, at0 = (y: number, x: number) => ce[y * C + (((x % C) + C) % C)];
    const cellH = (at0(y0, x0) * (1 - tx) + at0(y0, x0 + 1) * tx) * (1 - ty) + (at0(y0 + 1, x0) * (1 - tx) + at0(y0 + 1, x0 + 1) * tx) * ty;
    const dT = -0.0065 * (Math.max(0, this.height(lat, lon)) - cellH);
    const adj = (xs: number[]) => xs.map((t) => Math.round((t + dT) * 10) / 10);
    return { tempC: adj(get("t2m", 0.1)), tmaxC: adj(get("tmax", 0.1)), tminC: adj(get("tmin", 0.1)), precip: get("prec", 0.01), rh: get("rh", 1), wind: get("wind", 0.1), frostDays: get("frost", 1), snowDepth: get("snowdp", 1) };
  }

  // ---- open water at about 133 m (ESA WorldCover): every coast, lake and wide river ----
  /** pixels per side of a 3-degree mask tile */
  static readonly MASK = 2250;
  /** the decoded water mask of the 3-degree tile holding a point (1 = water), or null where WorldCover has
   *  no tile at all: open ocean */
  maskTile(lat: number, lon: number): Uint8Array | null {
    const la = Math.floor(lat / 3) * 3, lo = Math.floor((((lon + 180) % 360 + 360) % 360 - 180) / 3) * 3, key = cellKey(la, lo);
    const hit = this.maskCache.get(key);
    if (hit) return hit;
    const ix = this.maskIdx.get(key);
    if (!ix || !this.maskBin) return null;
    const N = Earth.MASK, out = new Uint8Array(N * N), dv = new DataView(this.maskBin, ix.off, ix.len);
    let p = 0;
    for (let r = 0; r < N; r++) {
      const n = dv.getUint16(p, true); p += 2;
      for (let k = 0; k < n; k++) { const s0 = dv.getUint16(p, true), len = dv.getUint16(p + 2, true); p += 4; out.fill(1, r * N + s0, r * N + s0 + len); }
    }
    this.maskCache.set(key, out);
    if (this.maskCache.size > 9) this.maskCache.delete(this.maskCache.keys().next().value!);
    return out;
  }
  /** is this exact point open water? */
  isWater(lat: number, lon: number) {
    const t = this.maskTile(lat, lon);
    if (!this.maskBin) return this.spot(lat, lon).sea;
    if (!t) return true;
    const N = Earth.MASK, la = Math.floor(lat / 3) * 3, lo = Math.floor((((lon + 180) % 360 + 360) % 360 - 180) / 3) * 3;
    const r = Math.min(N - 1, Math.max(0, Math.floor((la + 3 - lat) / 3 * N))), c = Math.min(N - 1, Math.max(0, Math.floor(((((lon - lo) % 360) + 360) % 360) / 3 * N)));
    return t[r * N + c] === 1;
  }

  /** the river and lake outlines in the 1-degree cell holding this point */
  waterRings(lat: number, lon: number): WaterRing[] {
    const la = Math.floor(lat), lo = ((Math.floor(lon) + 180) % 360 + 360) % 360 - 180, key = cellKey(la, lo);
    const hit = this.ringCache.get(key);
    if (hit) return hit;
    const out: WaterRing[] = [], cell = this.cells.get(key);
    if (cell && this.waterBin) {
      const dv = new DataView(this.waterBin, cell.off, cell.len);
      const n = dv.getUint16(0, true);
      let p = 2;
      for (let i = 0; i < n; i++) {
        const kind = dv.getUint8(p), cnt = dv.getUint32(p + 1, true); p += 5;
        const pts = new Float64Array(cnt * 2);
        for (let k = 0; k < cnt; k++) { pts[k * 2] = lo + dv.getInt16(p, true) / 32767; pts[k * 2 + 1] = la + dv.getInt16(p + 2, true) / 32767; p += 4; }
        out.push({ lake: (kind & 1) === 1, hole: kind >= 2, pts });
      }
    }
    this.ringCache.set(key, out);
    if (this.ringCache.size > 64) this.ringCache.delete(this.ringCache.keys().next().value!);
    return out;
  }
}
const cellKey = (la: number, lo: number) => (la + 90) * 1000 + (lo + 180);

// ---- loading ----
let EARTH: Earth | null = null;
/** the loaded Earth, or null before loadEarth() finishes */
export function earth(): Earth | null { return EARTH; }
export function setEarth(e: Earth | null) { EARTH = e; }

async function gunzip(buf: ArrayBuffer): Promise<ArrayBuffer> {
  const b = new Uint8Array(buf);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf; // the server already unpacked it
  const ds = new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(ds).arrayBuffer();
}

export const WATER_PARTS = ["watermask.bin.gz.0", "watermask.bin.gz.1", "watermask.bin.gz.2"];
/** Load the world data (once). In the app it comes from /world/; tests pass the bytes in. */
export async function loadEarth(base = "world/"): Promise<Earth> {
  if (EARTH) return EARTH;
  const raw = async (f: string) => { const r = await fetch(base + f); if (!r.ok) throw new Error(`${f}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };
  // the water map is stored in parts (each under GitHub's file limit), joined before unpacking
  const parts = await Promise.all(WATER_PARTS.map((f) => raw(f)));
  const joined = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  parts.reduce((at, p) => { joined.set(p, at); return at + p.length; }, 0);
  const [e, m] = await Promise.all([raw("earth.bin.gz").then((b) => gunzip(b.buffer as ArrayBuffer)), gunzip(joined.buffer)]);
  EARTH = new Earth(e, undefined, m);
  return EARTH;
}
