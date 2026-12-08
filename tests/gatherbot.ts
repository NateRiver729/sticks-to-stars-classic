// 2026-12-07 restart, plan items #4 and #5: a bot plays at real places, clicking the nearest fallen branches
// (or stones, every third trip) for every free person. Nobody may get stuck, what is in stock must match every
// load carried home, levels come at the planned pace, and every newcomer walks in and reaches camp.
import { describe, it, expect } from "vitest";
import type { Place } from "./earthplaces";
import { start } from "./gatherhelp";
import { fireSpot } from "./firehelp";
import type { Colony } from "../src/world/colony";

export function botWeek(c: Colony, days = 7) {
  const w = c.earth, g = c.game;
  let trips = 0, longest = 0, k = 0;
  let firstFire: number | undefined, litAt: number | undefined, litMin = 0, litNight = 0, nightMin = 0;
  const loads = { sticks: 0, stones: 0 }, busy = new Map<number, number>(), reached = new Set<number>(), levelAt: number[] = [];
  for (let t = 0; t < days * 1440; t++) {
    for (const u of w.units) {
      const cx = w.camp.x + 1, cy = w.camp.y + 1;
      const fb = w.fireSpot;
      if (Math.hypot(u.x - cx, u.y - cy) < 6 || (fb && Math.hypot(u.x - fb.x, u.y - fb.y) < 4)) reached.add(u.id); // at the pile, or asleep round the fire
      if (!u.job && !u.carry && !u.chore) {
        longest = Math.max(longest, busy.get(u.id) ?? 0); busy.set(u.id, 0);
        if (u.state === "walk" || !reached.has(u.id)) continue; // a newcomer still walking in
        const type = k++ % 3 === 2 ? "rock" : "deadwood";
        let best: (typeof w.nodes)[number] | undefined, bd = Infinity;
        for (const n of w.nodes) if (n.type === type && w.canHarvest(n)) { const d = Math.hypot(n.x - cx, n.y - cy) + (w.units.some((o) => o !== u && (o.orderNode === n.id || o.node === n.id)) ? 1e6 : 0); if (d < bd) { bd = d; best = n; } }
        if (best && bd < 1e6) { w.sendTo(u, best); trips++; }
      } else busy.set(u.id, (busy.get(u.id) ?? 0) + 1);
    }
    // restart #6: make the campfire as soon as the pile allows
    if (!w.fire && w.canBuild("campfire")) { const at = fireSpot(c); if (at && w.place("campfire", at.x, at.y)) firstFire = g.s.t; }
    const f0 = w.fire?.taken ?? 0, s0 = g.s.r.sticks + f0, r0 = g.s.r.stones, l0 = g.s.level;
    c.tick(1);
    const f1 = w.fire?.taken ?? 0;
    if (g.s.r.sticks + f1 > s0) loads.sticks += g.s.r.sticks + f1 - s0;
    if (g.s.r.stones > r0) loads.stones += g.s.r.stones - r0;
    if (w.fire?.stage === "lit") { litMin++; litAt ??= g.s.t; if (w.night) litNight++; }
    if (w.night) nightMin++;
    if (g.s.level > l0) levelAt.push(g.s.t);
  }
  return { trips, longest, loads, sticks: g.s.r.sticks, stones: g.s.r.stones, fireTaken: w.fire?.taken ?? 0, burnt: w.fire?.burnt ?? 0, stonesUsed: w.fire ? 12 : 0, firstFire, litAt, litShare: litMin / (days * 1440), nightLit: nightMin ? litNight / nightMin : 0, tries: w.fire?.tries ?? 0, over: g.s.over, level: g.s.level, people: w.units.length, reached: reached.size, levelAt };
}

export function botAt(places: Place[]) {
  describe("restart #4/#5: a bot gathers for two game weeks", () => {
    places.forEach((P, i) => it(`${P.name}: trips, levels and newcomers, nobody stuck`, () => {
      const { c } = start(P.lat, P.lon, 10 + i);
      const r = botWeek(c, 14);
      expect(r.over).toBeNull();
      expect(r.longest).toBeLessThan(1440); // no trip takes a whole day
      expect(r.sticks + r.fireTaken).toBeCloseTo(r.loads.sticks, 6); // nothing appears or vanishes: what isn't in the pile went on the fire
      expect(r.stones + r.stonesUsed).toBeCloseTo(r.loads.stones, 6);
      // restart #6: every camp makes its fire, lights it, and keeps it going through most of the nights
      // (where there's next to no fallen wood, as on the bare Tibetan plateau, there may never be enough for one)
      if (r.loads.sticks >= 60) { expect(r.firstFire).toBeDefined(); expect(r.litAt).toBeDefined(); expect(r.nightLit).toBeGreaterThan(0.5); }
      expect(r.people).toBe(r.level); // one person a level
      expect(r.reached).toBe(r.people); // every newcomer made it to camp
      expect(r.level).toBeGreaterThanOrEqual(3);
      expect(r.levelAt[0] / 1440).toBeGreaterThan(0.4); // level 2 takes a good part of a day or more
      console.log(`${P.name}: level ${r.level}, ${r.loads.sticks} sticks gathered (${r.levelAt.map((t) => (t / 1440).toFixed(1)).join(", ")} days), ${r.trips} trips, ${r.sticks} sticks, ${r.stones} stones, longest ${r.longest} min · fire made day ${((r.firstFire ?? 0) / 1440).toFixed(1)}, lit day ${((r.litAt ?? 0) / 1440).toFixed(1)} after ${r.tries} tries, ${Math.round(r.burnt)} sticks burnt, lit ${Math.round(r.nightLit * 100)}% of nights`);
    }, 300_000));
  });
}
