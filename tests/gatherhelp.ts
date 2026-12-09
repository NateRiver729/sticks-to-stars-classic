// Helpers for the restart #4 gathering tests.
import { IDEAS } from "../src/world/ideas";
import { testEarth } from "./earthdata";
import { Game, freshState } from "../src/game/game";
import { Colony } from "../src/world/colony";
import { rng } from "../src/world/map";
import { spotId } from "../src/data/spot";

export const start = (lat: number, lon: number, seed = 1) => { testEarth(); const s = freshState(); s.loc = spotId(lat, lon); const g = new Game(s, rng(seed)); return { g, c: new Colony(g, seed) }; };
/** the nearest seen spot of a kind to the camp */
export function nearest(c: Colony, type: string) {
  const w = c.earth, cx = w.camp.x + 1, cy = w.camp.y + 1;
  let best: (typeof w.nodes)[number] | undefined, bd = Infinity;
  for (const n of w.nodes) if (n.type === type && w.canHarvest(n)) { const d = Math.hypot(n.x - cx, n.y - cy); if (d < bd) { bd = d; best = n; } }
  return best;
}
/** click, then run the clock until the person is free again; returns game minutes taken */
export function trip(c: Colony, n: { x: number; y: number }, max = 600) {
  const w = c.earth, note = w.send(n.x, n.y);
  if (!note || note.startsWith("Needs") || note.startsWith("Nobody")) return -1;
  const u = w.units[0];
  for (let t = 1; t <= max; t++) { c.tick(1); if (!u.job && !u.carry) return t; }
  return Infinity;
}

/** restart #10: a start where every first-era idea is already had (for tests of the things they open) */
export const startKnowing = (lat: number, lon: number, seed = 1) => { const r = start(lat, lon, seed); for (const i of IDEAS) r.g.s.techs[i.id] = 0; return r; };
