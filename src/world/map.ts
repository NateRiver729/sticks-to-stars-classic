// Procedural terrain and resource placement. Same seed, same world.
import type { NodeType, Surface } from "../data/types";
import { NODE_KIND } from "../data/nodes";
import { ORE_TYPE, ROCKS, ROCK_INDEX } from "../science/rocks";
import { MINERAL } from "../science/minerals";
import { massPercent } from "../science/chem";

export const MAP_SIZE: Record<Surface, { w: number; h: number }> = {
  // v0.36: four times the land of v0.35 (150 x 110), so there is a world to go out and find
  earth: { w: 300, h: 220 },
  moon: { w: 90, h: 70 },
};
/** the size older saves were made with */
export const OLD_MAP_SIZE: Record<Surface, { w: number; h: number }> = { earth: { w: 150, h: 110 }, moon: { w: 90, h: 70 } };

/** On the Moon: Sand = dark mare, Grass = grey highland, Forest = bright ejecta, Hill = crater rim, Water = shadowed crater floor. */
export enum Tile { Water, Sand, Grass, Forest, Hill }

export interface ResourceNode {
  id: number;
  type: NodeType;
  x: number;
  y: number;
  amount: number;
  max: number;
  /** small random offset and scale so the map doesn't look gridded */
  ox: number;
  oy: number;
  scale: number;
  /** ore deposits: the main ore mineral and the grade (mass fraction of metal in sorted ore) */
  mineral?: string;
  grade?: number;
  /** buried: only a prospector can find it */
  hidden?: boolean;
  /** v0.133: a trail of a passing herd, gone at this game minute */
  migrant?: number;
}

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function valueNoise(seed: number, scale: number, w: number, h: number) {
  const r = rng(seed);
  const gw = Math.ceil(w / scale) + 3, gh = Math.ceil(h / scale) + 3;
  const grid = Array.from({ length: gw * gh }, r);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const gx = Math.max(0, x / scale), gy = Math.max(0, y / scale);
    const x0 = Math.min(gw - 2, Math.floor(gx)), y0 = Math.min(gh - 2, Math.floor(gy));
    const tx = smooth(Math.min(1, gx - x0)), ty = smooth(Math.min(1, gy - y0));
    const v = (i: number, j: number) => grid[j * gw + i];
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx;
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx;
    return a + (b - a) * ty;
  };
}

export interface MapData {
  w: number;
  h: number;
  tiles: Uint8Array;
  /** 0..1 per tile, for subtle color variation */
  shade: Float32Array;
  /** rock type under each tile (index into ROCKS) */
  rock: Uint8Array;
  nodes: ResourceNode[];
  camp: { x: number; y: number };
  /** Water tiles block walking on Earth. On the Moon nothing blocks. */
  blocks: (t: number) => boolean;
}

export function generateMap(seed: number, surface: Surface = "earth", size = MAP_SIZE[surface]): MapData {
  const { w, h } = size;
  const r = rng(seed * 7 + 3);
  const tiles = new Uint8Array(w * h);
  const shade = new Float32Array(w * h);
  const elev = new Float32Array(w * h);
  const cx = w / 2, cy = h / 2;
  const n1 = valueNoise(seed + 1, 16, w, h), n2 = valueNoise(seed + 2, 6, w, h), n3 = valueNoise(seed + 3, 3, w, h);
  const m1 = valueNoise(seed + 4, 12, w, h), m2 = valueNoise(seed + 5, 4, w, h);

  if (surface === "earth") {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const edge = Math.min(x, y, w - 1 - x, h - 1 - y) / 12;
      let e = n1(x, y) * 0.6 + n2(x, y) * 0.3 + n3(x, y) * 0.1;
      e = e * Math.min(1, 0.55 + edge * 0.45);
      const d = Math.hypot(x - cx, y - cy);
      if (d < 10) e = Math.max(e, 0.5 - d * 0.005); // keep the start area dry
      const m = m1(x, y) * 0.7 + m2(x, y) * 0.3;
      let t: Tile;
      if (e < 0.3) t = Tile.Water;
      else if (e < 0.34) t = Tile.Sand;
      else if (e > 0.66) t = Tile.Hill;
      else if (m > 0.56 && d > 4) t = Tile.Forest;
      else t = Tile.Grass;
      tiles[y * w + x] = t;
      elev[y * w + x] = e;
      shade[y * w + x] = n3(x, y) * 0.5 + r() * 0.5;
    }
  } else {
    // grey highlands with dark maria, pocked with craters
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = n1(x, y) * 0.7 + n2(x, y) * 0.3;
      tiles[y * w + x] = e < 0.42 ? Tile.Sand : (m2(x, y) > 0.7 ? Tile.Forest : Tile.Grass);
      shade[y * w + x] = n3(x, y) * 0.5 + r() * 0.5;
    }
    for (let i = 0; i < 26; i++) {
      const rad = 2 + r() * (i < 4 ? 6 : 3);
      const ccx = r() * w, ccy = r() * h;
      if (Math.hypot(ccx - cx, ccy - cy) < rad + 5) continue;
      for (let y = Math.floor(ccy - rad - 1); y <= ccy + rad + 1; y++) for (let x = Math.floor(ccx - rad - 1); x <= ccx + rad + 1; x++) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const d = Math.hypot(x - ccx, y - ccy);
        if (d < rad - 0.8) tiles[y * w + x] = Tile.Water;
        else if (d < rad + 0.8) tiles[y * w + x] = Tile.Hill;
      }
    }
  }

  const camp = { x: Math.round(cx) - 1, y: Math.round(cy) - 1 };
  const rock = new Uint8Array(w * h).fill(ROCK_INDEX.basalt);
  const nodes: ResourceNode[] = [];
  const taken = new Set<number>();
  for (let y = camp.y - 2; y <= camp.y + 3; y++) for (let x = camp.x - 2; x <= camp.x + 3; x++) taken.add(y * w + x);
  const blocks = surface === "earth" ? (t: number) => t === Tile.Water : () => false;

  const nutRand = rng(seed * 13 + 5);
  const place = (type: NodeType, x: number, y: number, rand = r) => {
    const k = y * w + x;
    if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1 || taken.has(k) || blocks(tiles[k])) return false;
    taken.add(k);
    const kind = NODE_KIND[type];
    const amount = Math.round(kind.amount * (0.8 + rand() * 0.4));
    nodes.push({ id: nodes.length + 1, type, x, y, amount, max: amount, ox: (rand() - 0.5) * 0.3, oy: (rand() - 0.5) * 0.3, scale: 0.85 + rand() * 0.3 });
    return true;
  };
  const nearWater = (x: number, y: number) => {
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (tiles[(y + j) * w + x + i] === Tile.Water) return true;
    return false;
  };

  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const t = tiles[y * w + x], p = r();
    if (surface === "earth") {
      if (t === Tile.Forest) { if (p < 0.42) place("tree", x, y); else if (p < 0.49) place("deadwood", x, y); else if (p < 0.52) place("berry", x, y); }
      else if (t === Tile.Grass) {
        if (p < 0.018) place("grass", x, y); else if (p < 0.028) place("berry", x, y); else if (p < 0.037) place("rock", x, y);
        else if (p < 0.044) place("deadwood", x, y); else if (p < 0.054) place("tree", x, y);
      } else if (t === Tile.Hill) { if (p < 0.11) place("rock", x, y); else if (p < 0.15) place("ore", x, y); else if (p < 0.18) place("coal", x, y); }
      else if (t === Tile.Sand) { if (p < 0.1 && nearWater(x, y)) place("clay", x, y); else if (p < 0.012) place("oil", x, y); }
    } else {
      if (t === Tile.Water) { if (p < 0.18) place("ice", x, y); }
      else if (t === Tile.Hill) { if (p < 0.1) place("ilmenite", x, y); }
      else if (t === Tile.Sand) { if (p < 0.03) place("helium3", x, y); else if (p < 0.05) place("regolith", x, y); }
      else { if (p < 0.035) place("regolith", x, y); else if (p < 0.045) place("ilmenite", x, y); }
    }
  }

  // Make sure what the early game needs is within walking distance of camp.
  const ensure = (type: NodeType, count: number, minR: number, maxR: number, rand = r, ok: (x: number, y: number) => boolean = () => true) => {
    const ccx = camp.x + 0.5, ccy = camp.y + 0.5;
    let have = nodes.filter((n) => n.type === type && !n.hidden && Math.hypot(n.x - ccx, n.y - ccy) <= maxR).length;
    for (let tries = 0; have < count && tries < 4000; tries++) {
      const a = rand() * Math.PI * 2, d = minR + rand() * (maxR - minR);
      const x = Math.round(ccx + Math.cos(a) * d), y = Math.round(ccy + Math.sin(a) * d);
      if ((tries > 3000 || ok(x, y)) && place(type, x, y, rand)) have++;
    }
  };
  if (surface === "earth") {
    ensure("deadwood", 5, 3, 8);
    ensure("rock", 4, 3, 8);
    ensure("grass", 4, 3, 8);
    ensure("berry", 5, 3, 9);
    ensure("tree", 10, 4, 12);
    ensure("clay", 3, 7, 18);
    ensure("ore", 6, 10, 20);
    ensure("coal", 6, 12, 22);
    ensure("oil", 4, 14, 24);
    // ---- v0.09: geology, ore types and grades. A separate random stream keeps every node above
    // exactly where older versions put it, so old saves still line up. ----
    const rg = rng(seed * 13 + 5);
    geology(w, h, tiles, elev, rock, seed);
    const rockAt = (x: number, y: number) => ROCKS[rock[y * w + x]].id;
    const pick = <T,>(opts: [T, number][]) => { let t = rg() * opts.reduce((a, [, p]) => a + p, 0); for (const [v, p] of opts) { t -= p; if (t <= 0) return v; } return opts[0][0]; };
    for (const n of nodes) {
      if (n.type !== "ore") continue;
      const rk = rockAt(n.x, n.y);
      const type: NodeType = rk === "granite" ? pick([["coppervein", 5], ["tinlode", 2], ["ore", 3]]) : rk === "basalt" ? pick([["coppervein", 1], ["ore", 1]]) : rk === "gneiss" ? pick([["ore", 7], ["coppervein", 3]]) : ["limestone", "marble", "slate"].includes(rk) ? pick([["galena", 3], ["ore", 2]]) : "ore";
      if (type !== n.type) { n.type = type; n.amount = n.max = Math.round(NODE_KIND[type].amount * (0.8 + rg() * 0.4)); }
    }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const t = tiles[y * w + x], rk = rockAt(x, y), p = rg();
      if (t === Tile.Sand && p < 0.07 && nearWater(x, y)) place("placer", x, y, rg);
      else if ((rk === "limestone" || rk === "marble") && t !== Tile.Water && p < 0.003) place("galena", x, y, rg);
    }
    const sandy = (x: number, y: number) => tiles[y * w + x] === Tile.Sand || (tiles[y * w + x] !== Tile.Water && nearWater(x, y));
    const hilly = (x: number, y: number) => tiles[y * w + x] === Tile.Hill;
    ensure("ore", 4, 10, 20, rg, hilly);
    ensure("coppervein", 3, 10, 22, rg, hilly);
    ensure("galena", 2, 12, 24, rg);
    ensure("tinlode", 1, 14, 26, rg, hilly);
    ensure("placer", 3, 6, 24, rg, sandy);
    // buried deposits, richer than the outcrops, for prospectors to find
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const t = tiles[y * w + x], p = rg();
      if (t === Tile.Water || p > (t === Tile.Hill ? 0.03 : 0.006)) continue;
      const ores = ROCKS[rock[y * w + x]].ores.filter((o) => o !== "placer");
      if (!ores.length) continue;
      if (place(ores[Math.floor(rg() * ores.length)], x, y, rg)) { const n = nodes[nodes.length - 1]; n.hidden = true; n.amount = n.max = n.max * 2; }
    }
    for (const n of nodes) {
      const o = ORE_TYPE[n.type];
      if (!o) continue;
      n.mineral = pick(o.minerals);
      const g = o.grade[0] + rg() * (o.grade[1] - o.grade[0]);
      // never richer than the pure mineral itself
      const pure = (massPercent(MINERAL[n.mineral].formula)[o.metal] ?? 100) / 100;
      n.grade = Math.round(Math.min(o.grade[1] * 1.3, pure * 0.95, g * (n.hidden ? 1.3 : 1)) * 1000) / 1000;
    }
    // ---- v0.38: game trails in grass and woods, fishing spots on the banks, flint in limestone country.
    // Their own random stream again, so everything above stays where it was. ----
    const rs = rng(seed * 17 + 9);
    const shore = (x: number, y: number) => tiles[y * w + x] !== Tile.Water && (tiles[y * w + x - 1] === Tile.Water || tiles[y * w + x + 1] === Tile.Water || tiles[(y - 1) * w + x] === Tile.Water || tiles[(y + 1) * w + x] === Tile.Water);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const t = tiles[y * w + x], p = rs();
      if (t === Tile.Water || Math.abs(x - camp.x) + Math.abs(y - camp.y) < 12) continue; // leave the ground round camp free to build on
      if (shore(x, y)) {
        if (p < 0.012 && place("fish", x, y, rs)) { // the ripples sit out on the water, not on the bank
          const n = nodes[nodes.length - 1], wet = (dx: number, dy: number) => tiles[(y + dy) * w + x + dx] === Tile.Water;
          n.ox = wet(1, 0) ? 0.6 : wet(-1, 0) ? -0.6 : 0; n.oy = wet(0, 1) ? 0.6 : wet(0, -1) ? -0.6 : 0;
        }
      }
      else if ((t === Tile.Grass || t === Tile.Forest) && p < 0.004) place("game", x, y, rs);
      else if (rockAt(x, y) === "limestone" && t !== Tile.Sand && p < 0.006) place("flint", x, y, rs);
    }
    ensure("game", 3, 8, 22, rs, (x, y) => tiles[y * w + x] === Tile.Grass || tiles[y * w + x] === Tile.Forest);
    // ---- v0.57: rare finds, far out: obsidian on volcanic rock, salt licks, and one or two fallen stars. Their own stream too. ----
    const rf = rng(seed * 31 + 5);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const t = tiles[y * w + x], p = rf();
      if (t === Tile.Water || Math.abs(x - camp.x) + Math.abs(y - camp.y) < 16) continue;
      if (rockAt(x, y) === "basalt" && t !== Tile.Sand && p < 0.0025) place("obsidian", x, y, rf);
      else if ((t === Tile.Grass || t === Tile.Sand) && p > 0.9993) place("saltlick", x, y, rf);
    }
    for (let k = 0, tries = 0; k < 2 && tries < 500; tries++) {
      const x = 1 + Math.floor(rf() * (w - 2)), y = 1 + Math.floor(rf() * (h - 2));
      if (Math.hypot(x - camp.x, y - camp.y) > 45 && place("meteorite", x, y, rf)) k++;
    }
    ensure("fish", 2, 6, 30, rs, shore);
    // ---- v0.105: pitchblende veins in granite and gneiss, buried, far from camp. Their own stream, placed last. ----
    const ru = rng(seed * 37 + 11);
    let veins = 0;
    for (let k = 0, tries = 0; k < 3 && tries < 4000; tries++) {
      const x = 1 + Math.floor(ru() * (w - 2)), y = 1 + Math.floor(ru() * (h - 2)), rk = rockAt(x, y);
      if ((rk !== "granite" && rk !== "gneiss" && tries < 3000) || Math.hypot(x - camp.x, y - camp.y) < 30) continue;
      if (place("pitchblende", x, y, ru)) { nodes[nodes.length - 1].hidden = true; k++; veins++; }
    }
    void veins;
    // v0.122: nut trees in the woods, placed last with their own dice so the rest of the map comes out as before
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (tiles[y * w + x] === Tile.Forest && nutRand() < 0.015 && Math.hypot(x - camp.x, y - camp.y) > 16) place("nut", x, y, nutRand);
    ensure("nut", 2, 4, 12, nutRand);
    // v0.135: wild bees' nests in hollow trees, deep in the woods, with their own dice
    const hiveRand = rng(seed * 17 + 3);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (tiles[y * w + x] === Tile.Forest && hiveRand() < 0.004 && Math.hypot(x - camp.x, y - camp.y) > 16) place("hive", x, y, hiveRand);
    // v0.196: wild roots on damp grassland near water, with their own dice, placed last and away from camp
    const rootRand = rng(seed * 41 + 7);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (tiles[y * w + x] === Tile.Grass && rootRand() < 0.01 && nearWater(x, y) && Math.hypot(x - camp.x, y - camp.y) > 16) place("roots", x, y, rootRand);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (tiles[y * w + x] === Tile.Grass && rootRand() < 0.0015 && Math.hypot(x - camp.x, y - camp.y) > 16) place("roots", x, y, rootRand);
  } else {
    ensure("regolith", 6, 3, 10);
    ensure("ilmenite", 4, 5, 14);
    ensure("ice", 5, 8, 22);
    ensure("helium3", 4, 8, 20);
  }
  return { w, h, tiles, shade, rock, nodes, camp, blocks };
}

/** What the ground is made of: hard igneous and metamorphic rock in the hills, layered sediments in
 * the lowlands (baked to slate and marble near the hills), and river sand and gravel by the water. */
function geology(w: number, h: number, tiles: Uint8Array, elev: Float32Array, rock: Uint8Array, seed: number) {
  const prov = valueNoise(seed + 21, 22, w, h), sed = valueNoise(seed + 22, 14, w, h), flow = valueNoise(seed + 23, 18, w, h);
  const R = ROCK_INDEX;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, t = tiles[i], e = elev[i], p = prov(x, y), s = sed(x, y);
    let k: number;
    if (t === Tile.Water || t === Tile.Sand) k = R.alluvium;
    else if (t === Tile.Hill) k = p < 0.45 ? R.granite : p < 0.62 ? R.gneiss : R.basalt;
    else if (flow(x, y) > 0.74) k = R.basalt; // an old lava flow
    else {
      k = s < 0.38 ? R.shale : s < 0.62 ? R.sandstone : R.limestone;
      if (e > 0.6) k = k === R.shale ? R.slate : k === R.limestone ? R.marble : k;
    }
    rock[i] = k;
  }
}
