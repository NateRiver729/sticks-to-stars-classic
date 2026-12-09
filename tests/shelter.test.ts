// 2026-12-09 restart, plan item #7: shelter and the first hut, and leaves to thatch them.
import { describe, it, expect } from "vitest";
import { SHELTER } from "../src/world/shelter";
import { LOAD_OF } from "../src/world/gather";
import type { Colony } from "../src/world/colony";
import { startKnowing as start, nearest, trip } from "./gatherhelp";
import { fireSpot, shelterSpot } from "./firehelp";

/** a camp with its fire lit */
function withFire(c: Colony) {
  const w = c.earth, g = c.game;
  g.s.r.sticks += 30; g.s.r.stones += 12;
  const at = fireSpot(c)!;
  w.place("campfire", at.x, at.y);
  w.fire!.stage = "lit"; w.fire!.kg = 12; w.fire!.litAt = g.s.t;
  return at;
}
describe("restart #7: leaves, shelter and the first hut", () => {
  it("leaf litter lies under the trees: an armful comes home in one trip", () => {
    const { g, c } = start(51.51, -0.13, 11);
    const n = nearest(c, "litter")!;
    expect(n).toBeTruthy();
    expect(trip(c, n)).toBeLessThan(600);
    expect(g.s.r.leaves).toBe(Math.min(LOAD_OF.litter, n.max));
  }, 60_000);

  it("there's far more leaf litter in a forest than in a desert", () => {
    const count = (lat: number, lon: number) => start(lat, lon, 12).c.earth.nodes.filter((n) => n.type === "litter").length;
    expect(count(-3.12, -60.02)).toBeGreaterThan(count(30.04, 31.24) * 5 + 20);
  }, 60_000);

  it("a lean-to needs the fire first, goes up near it, and is built by whoever is free", () => {
    const { g, c } = start(51.51, -0.13, 13);
    const w = c.earth;
    g.s.r.sticks = 200; g.s.r.leaves = 100;
    expect(w.canBuild("leanto")).toBe(false); // no fire yet
    withFire(c);
    expect(w.canBuild("leanto")).toBe(true);
    expect(w.canBuild("hut")).toBe(false); // the hut waits for 3 people
    const f = w.fireSpot!;
    expect(w.canPlace("leanto", f.x + SHELTER.leanto.nearFire + 3, f.y)).toBe(false); // too far from the fire
    const at = shelterSpot(c, "leanto")!;
    const sticks = g.s.r.sticks;
    expect(w.place("leanto", at.x, at.y)).toBe(true);
    expect(g.s.r.sticks).toBe(sticks - SHELTER.leanto.cost.sticks);
    const b = w.buildings[w.buildings.length - 1];
    expect(b.work).toBe(SHELTER.leanto.min);
    expect(w.roofs).toBe(0);
    // morning: the free person comes and builds it in about three hours
    while (c.env.timeOfDay < 8 / 24 || c.env.timeOfDay > 9 / 24) c.tick(1);
    let t = 0;
    const left = b.work!;
    while ((b.work ?? 0) > 0 && t < 10 * 60) { c.tick(1); t++; }
    expect(b.work).toBeUndefined();
    expect(t).toBeGreaterThan(left * 0.9); // one person, minute for minute (stiff mornings slow it a little)
    expect(w.roofs).toBe(2);
    expect(w.roofOf(w.units[0])).toBe(b);
  }, 120_000);

  it("two people build a hut about twice as fast as one", () => {
    const time = (people: number) => {
      const { g, c } = start(51.51, -0.13, 14);
      const w = c.earth;
      g.s.level = 3; c.earth.syncUnits();
      for (let i = 0; i < 300; i++) c.tick(1); // let the newcomers walk in
      g.s.r.sticks = 400; g.s.r.stones = 50; g.s.r.leaves = 300;
      withFire(c);
      const at = shelterSpot(c, "hut")!;
      expect(w.place("hut", at.x, at.y)).toBe(true);
      const b = w.buildings[w.buildings.length - 1];
      // keep all but `people` of them busy on a far errand
      for (let i = people; i < w.units.length; i++) { w.units[i].job = "gatherer"; w.units[i].state = "hold"; }
      let t = 0;
      while ((b.work ?? 0) > 0 && t < 5 * 1440) { c.tick(1); t++; }
      return t;
    };
    const one = time(1), two = time(2);
    expect(two).toBeLessThan(one * 0.75);
  }, 240_000);

  it("a roof keeps a rainy, cold night from leaving people stiff", () => {
    const res: number[] = [];
    for (const roof of [false, true]) {
      const { g, c } = start(55.76, 37.62, 15); // Moscow
      const w = c.earth;
      g.s.t += 215 * 1440; c.refreshEnv(); // a chilly October night
      withFire(c);
      w.fire!.stage = "cold"; w.fire!.kg = 0; // no fire tonight
      if (roof) { g.s.r.sticks = 100; g.s.r.leaves = 60; const at = shelterSpot(c, "leanto")!; w.place("leanto", at.x, at.y); w.buildings[w.buildings.length - 1].work = undefined; }
      while (c.env.timeOfDay < 18 / 24) c.tick(1);
      w.units[0].stiff = undefined;
      for (let i = 0; i < 14 * 60; i++) c.tick(1);
      if (roof) expect(w.units[0].roofed || w.units[0].state !== "sleep").toBe(true);
      res.push(w.units[0].stiff ?? 0);
    }
    expect(res[0]).toBeGreaterThan(0.1);
    expect(res[1]).toBeLessThan(res[0]);
  }, 120_000);

  it("saves keep a half-built site", () => {
    const { g, c } = start(51.51, -0.13, 16);
    const w = c.earth;
    g.s.r.sticks = 100; g.s.r.leaves = 60;
    withFire(c);
    const at = shelterSpot(c, "leanto")!;
    w.place("leanto", at.x, at.y);
    w.buildings[w.buildings.length - 1].work = 77;
    const save = JSON.parse(JSON.stringify(c.serialize()));
    expect(save.earth.buildings.find((b: { kind: string }) => b.kind === "leanto").work).toBe(77);
  }, 60_000);
});
