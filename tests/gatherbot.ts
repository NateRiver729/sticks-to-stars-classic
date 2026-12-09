// 2026-12-07 restart, plan items #4 and #5: a bot plays at real places, clicking the nearest fallen branches
// (or stones, every third trip) for every free person. Nobody may get stuck, what is in stock must match every
// load carried home, levels come at the planned pace, and every newcomer walks in and reaches camp.
import { describe, it, expect } from "vitest";
import type { Place } from "./earthplaces";
import { start } from "./gatherhelp";
import { fireSpot } from "./firehelp";
import { shelterSpot } from "./firehelp";
import { SHELTER } from "../src/world/shelter";
import { Colony } from "../src/world/colony";
import { Game, migrate } from "../src/game/game";
import { rng } from "../src/world/map";
import { MAIN_LINE } from "../src/game/firsthour";
import { isDone } from "../src/game/questbook";

/** restart #11: save the game the way the app does (JSON), load it back, and check it comes back exactly */
export function roundTrip(c: Colony) {
  const p = JSON.parse(JSON.stringify({ game: c.game.s, colony: c.serialize() }));
  const g2 = new Game(migrate(p.game), rng(1)), c2 = new Colony(g2, p.colony.earth.seed, p.colony);
  const again = JSON.parse(JSON.stringify({ game: g2.s, colony: c2.serialize() }));
  return { same: JSON.stringify(again) === JSON.stringify(p), a: p, b: again, c2 };
}

export function botWeek(c: Colony, days = 7) {
  const w = c.earth, g = c.game;
  let trips = 0, longest = 0, k = 0;
  let firstFire: number | undefined, litAt: number | undefined, litMin = 0, litNight = 0, nightMin = 0;
  const spent = { sticks: 0, stones: 0, leaves: 0 }, built: Record<string, number> = {};
  let sleepMin = 0, roofMin = 0;
  const quests: Record<string, number> = {}; let saves = 0, badSave = "";
  const loads = { sticks: 0, stones: 0, leaves: 0 }, busy = new Map<number, number>(), reached = new Set<number>(), levelAt: number[] = [];
  for (let t = 0; t < days * 1440; t++) {
    for (const u of w.units) {
      const cx = w.camp.x + 1, cy = w.camp.y + 1;
      const fb = w.fireSpot;
      if (Math.hypot(u.x - cx, u.y - cy) < 6 || (fb && Math.hypot(u.x - fb.x, u.y - fb.y) < 4) || w.buildings.some((b) => SHELTER[b.kind] && Math.hypot(u.x - b.x, u.y - b.y) < 2.5)) reached.add(u.id); // at the pile, round the fire, or in a shelter
      if (!u.job && !u.carry && !u.chore) {
        longest = Math.max(longest, busy.get(u.id) ?? 0); busy.set(u.id, 0);
        if (u.state === "walk" || u.state === "sleep" || !reached.has(u.id)) continue; // a newcomer still walking in, or asleep
        const type = ["deadwood", "deadwood", "rock", "litter"][k++ % 4];
        let best: (typeof w.nodes)[number] | undefined, bd = Infinity;
        for (const n of w.nodes) if (n.type === type && w.canHarvest(n)) { const d = Math.hypot(n.x - cx, n.y - cy) + (w.units.some((o) => o !== u && (o.orderNode === n.id || o.node === n.id)) ? 1e6 : 0); if (d < bd) { bd = d; best = n; } }
        if (best && bd < 1e6) { w.sendTo(u, best); trips++; }
      } else busy.set(u.id, (busy.get(u.id) ?? 0) + 1);
    }
    // restart #6: make the campfire as soon as the pile allows
    if (!w.fire && w.canBuild("campfire")) { const at = fireSpot(c); if (at && w.place("campfire", at.x, at.y)) firstFire = g.s.t; }
    // restart #7: a lean-to once the fire is lit, a hut from 3 people, while anyone sleeps out
    if (w.fire?.litAt != null && !w.sites.length && w.roofs < w.units.length) {
      const kind = w.canBuild("hut") && w.buildings.some((b) => b.kind === "leanto") ? "hut" : "leanto";
      const at = w.canBuild(kind) ? shelterSpot(c, kind) : undefined;
      if (at && w.place(kind, at.x, at.y)) { const sh = SHELTER[kind].cost; spent.sticks += sh.sticks; spent.stones += sh.stones ?? 0; spent.leaves += sh.leaves; built[kind] ??= g.s.t; }
    }
    const f0 = w.fire?.taken ?? 0, s0 = g.s.r.sticks + f0, r0 = g.s.r.stones, v0 = g.s.r.leaves, l0 = g.s.level;
    c.tick(1);
    const f1 = w.fire?.taken ?? 0;
    if (g.s.r.sticks + f1 > s0) loads.sticks += g.s.r.sticks + f1 - s0;
    if (g.s.r.stones > r0) loads.stones += g.s.r.stones - r0;
    if (g.s.r.leaves > v0) loads.leaves += g.s.r.leaves - v0;
    if (w.night) { sleepMin += w.units.length; roofMin += w.units.filter((u) => u.roofed).length; }
    if (w.fire?.stage === "lit") { litMin++; litAt ??= g.s.t; if (w.night) litNight++; }
    if (w.night) nightMin++;
    if (g.s.level > l0) levelAt.push(g.s.t);
    // restart #9/#11: note when each main quest is done, and save + load right then
    for (const q of MAIN_LINE) if (quests[q] == null && isDone(g, q)) {
      quests[q] = g.s.t; saves++;
      const rt = roundTrip(c);
      if (!rt.same && !badSave) { const A = JSON.stringify(rt.a), B = JSON.stringify(rt.b); let i = 0; while (A[i] === B[i]) i++; badSave = `${q}: …${A.slice(Math.max(0, i - 80), i + 80)}… vs …${B.slice(Math.max(0, i - 80), i + 80)}…`; }
    }
  }
  return { quests, saves, badSave, ideas: Object.keys(g.s.techs).filter((k) => k.startsWith("r_")), stuck: c.earth.units.filter((u) => u.state === "walk" && !u.path?.length).length, spent, built, roofs: w.roofs, roofShare: sleepMin ? roofMin / sleepMin : 0, leaves: g.s.r.leaves, trips, longest, loads, sticks: g.s.r.sticks, stones: g.s.r.stones, fireTaken: w.fire?.taken ?? 0, burnt: w.fire?.burnt ?? 0, stonesUsed: w.fire ? 12 : 0, firstFire, litAt, litShare: litMin / (days * 1440), nightLit: nightMin ? litNight / nightMin : 0, tries: w.fire?.tries ?? 0, over: g.s.over, level: g.s.level, people: w.units.length, reached: reached.size, levelAt };
}

export function botAt(places: Place[]) {
  describe("restart #4/#5: a bot gathers for two game weeks", () => {
    places.forEach((P, i) => it(`${P.name}: trips, levels and newcomers, nobody stuck`, () => {
      const { c } = start(P.lat, P.lon, 10 + i);
      const r = botWeek(c, 14);
      expect(r.over).toBeNull();
      expect(r.longest).toBeLessThan(1440); // no trip takes a whole day
      expect(r.sticks + r.fireTaken + r.spent.sticks).toBeCloseTo(r.loads.sticks, 6); // nothing appears or vanishes: what isn't in the pile went on the fire or into shelters
      expect(r.stones + r.stonesUsed + r.spent.stones).toBeCloseTo(r.loads.stones, 6);
      expect(r.leaves + r.spent.leaves).toBeCloseTo(r.loads.leaves, 6);
      // restart #7: where there are leaves and wood, a lean-to goes up, and a hut once there are 3 people
      if (r.loads.leaves >= 200 && r.loads.sticks >= 600) { expect(r.built.leanto).toBeDefined(); expect(r.roofs).toBeGreaterThanOrEqual(2); }
      // restart #6: every camp makes its fire, lights it, and keeps it going through most of the nights
      // (where there's next to no fallen wood, as on the bare Tibetan plateau, there may never be enough for one)
      if (r.loads.sticks >= 60) { expect(r.firstFire).toBeDefined(); expect(r.litAt).toBeDefined(); expect(r.nightLit).toBeGreaterThan(0.5); }
      // restart #9: the first chapter is played to its end wherever there's wood and leaves enough, every step saved and loaded back exactly
      expect(r.badSave).toBe("");
      if (r.loads.leaves >= 200 && r.loads.sticks >= 600) { expect(r.quests["h:hut"]).toBeDefined(); expect(r.ideas.length).toBeGreaterThanOrEqual(5); }
      if (r.loads.sticks >= 60) expect(r.quests["h:fire"]).toBeDefined();
      expect(r.people).toBe(r.level); // one person a level
      expect(r.reached).toBe(r.people); // every newcomer made it to camp
      expect(r.level).toBeGreaterThanOrEqual(3);
      expect(r.levelAt[0] / 1440).toBeGreaterThan(0.3); // level 2 takes a good part of a day (quest XP since v0.0.8 brings it a little sooner)
      console.log(`${P.name}: level ${r.level}, ${r.loads.sticks} sticks gathered (${r.levelAt.map((t) => (t / 1440).toFixed(1)).join(", ")} days), ${r.trips} trips, ${r.sticks} sticks, ${r.stones} stones, longest ${r.longest} min · fire made day ${((r.firstFire ?? 0) / 1440).toFixed(1)}, lit day ${((r.litAt ?? 0) / 1440).toFixed(1)} after ${r.tries} tries, ${Math.round(r.burnt)} sticks burnt, lit ${Math.round(r.nightLit * 100)}% of nights · ${r.loads.leaves} leaves, lean-to day ${r.built.leanto != null ? (r.built.leanto / 1440).toFixed(1) : "-"}, hut day ${r.built.hut != null ? (r.built.hut / 1440).toFixed(1) : "-"}, roofs ${r.roofs}, ${Math.round(r.roofShare * 100)}% of nights under a roof · chapter 1: ${MAIN_LINE.map((q) => r.quests[q] != null ? (r.quests[q] / 1440).toFixed(1) : "-").join(" ")} days · ideas ${r.ideas.length} · ${r.saves} saves loaded back`);
    }, 300_000));
  });
}
