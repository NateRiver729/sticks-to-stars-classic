// 2026-12-08 restart, plan item #6: fire and the campfire.
import { describe, it, expect } from "vitest";
import { BANK_KGH, BURN_KGH, FIRE_COST, LIGHT_TILES, PLACE_TILES, STICK_KG, drillChance, douseChance, limber, stiffFrom } from "../src/world/fire";
import type { Colony } from "../src/world/colony";
import { Colony as ColonyClass } from "../src/world/colony";
import { Game } from "../src/game/game";
import { rng } from "../src/world/map";
import { startKnowing as start } from "./gatherhelp";
import { fireSpot } from "./firehelp";

/** run the clock until a test passes (or give up) */
function until(c: Colony, ok: () => boolean, max: number) { for (let t = 0; t < max; t++) { if (ok()) return t; c.tick(1); } return ok() ? max : -1; }
/** jump the clock to a time of day */
function toHour(c: Colony, h: number) { const g = c.game; while (Math.abs(((c.env.timeOfDay * 24 - h) % 24 + 24) % 24) > 0.05) { g.s.t += 1; c.refreshEnv(); } }

describe("restart #6: the campfire", () => {
  it("the rules: drill odds by weather, rain putting it out, stiffness by night temperature", () => {
    expect(drillChance("clear", 0, 3)).toBeCloseTo(0.6, 5);
    expect(drillChance("rain", 1, 3)).toBeLessThan(0.3);
    expect(drillChance("storm", 1, 15)).toBeLessThan(0.1);
    expect(drillChance("clear", 0, 14)).toBeLessThan(drillChance("clear", 0, 4));
    expect(douseChance("clear", 0, 1)).toBe(0);
    expect(douseChance("storm", 1, 8)).toBeGreaterThan(douseChance("rain", 0.5, 8));
    expect(stiffFrom(15)).toBe(0);
    expect(stiffFrom(0)).toBeCloseTo(0.4, 5);
    expect(stiffFrom(-30)).toBe(1);
    expect(limber(1)).toBeCloseTo(0.65, 5);
    // a small open fire: about 4 sticks an hour, about 40 for a long night
    expect(BURN_KGH / STICK_KG).toBeCloseTo(3.75, 2);
    expect(BANK_KGH).toBeLessThan(BURN_KGH / 3);
  });

  it("is made from the pile, only close to it, then laid, drilled and lit by whoever is free", () => {
    const { g, c } = start(51.51, -0.13, 4);
    const w = c.earth;
    expect(w.canBuild("campfire")).toBe(false); // nothing in the pile yet
    g.s.r.sticks = 50; g.s.r.stones = 15;
    expect(w.canBuild("campfire")).toBe(true);
    expect(w.canPlace("campfire", w.camp.x + 1 + PLACE_TILES + 3, w.camp.y + 1)).toBe(false); // too far from the pile
    const at = fireSpot(c)!;
    toHour(c, 9);
    const xp0 = g.s.xp + 0;
    expect(w.place("campfire", at.x, at.y)).toBe(true);
    expect(g.s.r.sticks).toBe(50 - FIRE_COST.sticks);
    expect(g.s.r.stones).toBe(15 - FIRE_COST.stones);
    expect(w.fire?.stage).toBe("lay");
    expect(w.canBuild("campfire")).toBe(false); // one campfire
    expect(until(c, () => w.fire!.stage !== "lay", 120)).toBeGreaterThan(25); // about half an hour to lay
    expect(w.fire!.stage).toBe("cold");
    const t = until(c, () => w.fire!.stage === "lit", 8 * 60);
    expect(t).toBeGreaterThan(15); // at least one try of 20+ minutes
    expect(w.fireLit).toBe(true);
    expect(g.s.xp + (g.s.level - 1) * 1e9).toBeGreaterThan(xp0); // laying and drilling earn XP
    expect(w.units[0].chore).toBeUndefined();
  }, 60_000);

  it("burns sticks at a real rate, gets fed from the pile, dies to embers and goes cold without them", () => {
    const { g, c } = start(51.51, -0.13, 5);
    const w = c.earth;
    g.s.r.sticks = 30; g.s.r.stones = 12;
    toHour(c, 10);
    w.place("campfire", fireSpot(c)!.x, fireSpot(c)!.y);
    until(c, () => w.fire!.stage === "lit", 10 * 60);
    expect(w.fire!.stage).toBe("lit");
    // the pile is empty: the fire burns what's on it, then embers, then cold
    expect(g.s.r.sticks).toBe(0);
    const kg = w.fire!.kg;
    expect(kg).toBeGreaterThan(5);
    expect(until(c, () => w.fire!.stage === "embers", 40 * 60)).toBeGreaterThan((kg / BURN_KGH) * 60 * 0.9);
    expect(until(c, () => w.fire!.stage === "cold", 3 * 60)).toBeGreaterThan(60);
    // with sticks in the pile, someone free relights it towards evening and keeps it fed
    g.s.r.sticks = 200;
    toHour(c, 17);
    expect(until(c, () => w.fire!.stage === "lit", 12 * 60)).toBeGreaterThanOrEqual(0);
    const s0 = g.s.r.sticks;
    for (let i = 0; i < 24 * 60; i++) c.tick(1);
    const used = s0 - g.s.r.sticks;
    expect(used).toBeGreaterThan(20); // a night's burning and a day banked low
    expect(used).toBeLessThan(110);
    expect(w.fire!.taken).toBe(30 + 200 - g.s.r.sticks); // every stick is accounted for
  }, 120_000);

  it("people only go out after dark to spots inside the firelight", () => {
    const { g, c } = start(51.51, -0.13, 6);
    delete g.s.techs.r_torch; // without the idea of carrying fire
    const w = c.earth;
    toHour(c, 23.5);
    for (let i = 0; i < 5; i++) c.tick(1);
    expect(w.dark).toBe(true);
    const far = w.nodes.find((n) => n.type === "deadwood" && w.canHarvest(n) && Math.hypot(n.x - w.camp.x, n.y - w.camp.y) > 10)!;
    expect(w.send(far.x, far.y)).toMatch(/dark/i);
    g.s.r.sticks = 60; g.s.r.stones = 12;
    const at = fireSpot(c)!;
    w.place("campfire", at.x, at.y);
    w.fire!.stage = "lit"; w.fire!.kg = 10; c.tick(1);
    expect(w.inLight(at.x + 0.5 + LIGHT_TILES - 0.5, at.y + 0.5)).toBe(true);
    expect(w.inLight(at.x + 0.5 + LIGHT_TILES + 2, at.y + 0.5)).toBe(false);
    expect(w.send(far.x, far.y)).toMatch(/firelight/);
    // restart #10: with Carrying fire, a burning brand takes people out to 120 m
    g.s.techs.r_torch = 0;
    expect(w.inLight(at.x + 0.5 + LIGHT_TILES + 2, at.y + 0.5)).toBe(true);
  }, 60_000);

  it("a cold night without a fire leaves people stiff and slow; sleeping by it doesn't", () => {
    for (const fire of [false, true]) {
      const { g, c } = start(62.03, 129.73, 7); // Yakutsk
      const w = c.earth;
      g.s.t += 330 * 1440; c.refreshEnv(); // late November: far below freezing
      if (fire) { g.s.r.sticks = 400; g.s.r.stones = 12; const at = fireSpot(c)!; w.place("campfire", at.x, at.y); w.fire!.stage = "lit"; w.fire!.kg = 15; w.fire!.litAt = g.s.t; }
      toHour(c, 18);
      for (let i = 0; i < 14 * 60; i++) c.tick(1); // through the night to 8 in the morning
      const u = w.units[0];
      expect(c.env.meanC).toBeLessThan(-10);
      if (fire) expect(u.stiff ?? 0).toBeLessThan(0.05);
      else { expect(u.stiff ?? 0).toBeGreaterThan(0.5); expect(limber(u.stiff)).toBeLessThan(0.85); }
    }
  }, 120_000);

  it("saves keep the fire: its state, its wood and where it stands", () => {
    const { g, c } = start(51.51, -0.13, 8);
    const w = c.earth;
    g.s.r.sticks = 60; g.s.r.stones = 12;
    const at = fireSpot(c)!;
    w.place("campfire", at.x, at.y);
    w.fire!.stage = "lit"; w.fire!.kg = 7.5; w.fire!.litAt = 5;
    const save = JSON.parse(JSON.stringify(c.serialize()));
    const g2 = new Game(JSON.parse(JSON.stringify(g.s)), rng(1));
    const c2 = new ColonyClass(g2, 8, save);
    expect(c2.earth.fire?.stage).toBe("lit");
    expect(c2.earth.fire?.kg).toBeCloseTo(7.5, 5);
    expect(c2.earth.fireSpot?.x).toBe(at.x);
  }, 60_000);
});
