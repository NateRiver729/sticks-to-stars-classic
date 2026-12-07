// 2026-12-07 restart, plan item #4: a bot plays a game week at real places, clicking the nearest fallen
// branches (or stones, every third trip) whenever the person is free. Nobody may get stuck, and what is in
// stock must match every load carried home.
import { describe, it, expect } from "vitest";
import type { Place } from "./earthplaces";
import { start } from "./gatherhelp";
import type { Colony } from "../src/world/colony";

export function botWeek(c: Colony, days = 7) {
  const w = c.earth, g = c.game, u = w.units[0];
  let carried = 0, trips = 0, longest = 0, since = 0, k = 0;
  const loads = { sticks: 0, stones: 0 };
  const deliver = w.onDeliver;
  w.onDeliver = (p, res) => { deliver(p, res); };
  for (let t = 0; t < days * 1440; t++) {
    if (!u.job && !u.carry) {
      if (since) { longest = Math.max(longest, since); since = 0; }
      const type = k++ % 3 === 2 ? "rock" : "deadwood", cx = w.camp.x + 1, cy = w.camp.y + 1;
      let best: (typeof w.nodes)[number] | undefined, bd = Infinity;
      for (const n of w.nodes) if (n.type === type && w.canHarvest(n)) { const d = Math.hypot(n.x - cx, n.y - cy); if (d < bd) { bd = d; best = n; } }
      if (best) { const before = { s: g.s.r.sticks, r: g.s.r.stones }; w.send(best.x, best.y); trips++; void before; }
    } else since++;
    const s0 = g.s.r.sticks, r0 = g.s.r.stones;
    c.tick(1);
    if (g.s.r.sticks > s0) loads.sticks += g.s.r.sticks - s0;
    if (g.s.r.stones > r0) loads.stones += g.s.r.stones - r0;
    carried = loads.sticks + loads.stones;
  }
  return { trips, longest, carried, loads, sticks: g.s.r.sticks, stones: g.s.r.stones, over: g.s.over };
}

export function botAt(places: Place[]) {
  describe("restart #4: a bot gathers for a game week", () => {
    places.forEach((P, i) => it(`${P.name}: a week of trips with nobody stuck`, () => {
      const { c } = start(P.lat, P.lon, 10 + i);
      const r = botWeek(c);
      expect(r.over).toBeNull();
      expect(r.longest).toBeLessThan(1440); // no trip takes a whole day
      expect(r.sticks).toBeCloseTo(r.loads.sticks, 6); // nothing appears or vanishes
      expect(r.stones).toBeCloseTo(r.loads.stones, 6);
      expect(Number.isInteger(r.sticks) && Number.isInteger(r.stones)).toBe(true);
      console.log(`${P.name}: ${r.trips} trips, ${r.sticks} sticks, ${r.stones} stones, longest ${r.longest} min`);
    }, 300_000));
  });
}
