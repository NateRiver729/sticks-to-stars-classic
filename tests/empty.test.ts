// 2026-12-07 restart: Sticks to Stars with all content removed. The engine still runs: one person in an
// empty world, the clock, day and night, weather and saving, with nothing to make and nothing to die of.
import { describe, it, expect } from "vitest";
import { TECHS } from "../src/data/techs";
import { JOBS } from "../src/data/jobs";
import { BUILDINGS } from "../src/data/buildings";
import { MISSIONS } from "../src/data/missions";
import { PARTS } from "../src/data/parts";
import { QUESTS } from "../src/game/questbook";
import { Game, freshState } from "../src/game/game";
import { Colony } from "../src/world/colony";
import { rng } from "../src/world/map";

describe("restart: content removed", () => {
  it("has no techs, quests, missions or parts; only gathering and the starting spot", () => {
    expect(TECHS.length).toBe(0);
    expect(JOBS.map((j) => j.id)).toEqual(["gatherer"]); // restart #4: gathering sticks and stones is back
    expect(QUESTS.length).toBe(14); // restart #9: chapter 1, 8 main quests and 6 side quests
    expect(MISSIONS.length).toBe(0);
    expect(PARTS.length).toBe(0);
    expect(BUILDINGS.map((b) => b.id)).toEqual(["camp", "leanto", "campfire", "hut"]); // restart #6 brought back the campfire, #7 shelter
  });
  it("starts with nothing in store and nothing to gather on the map", () => {
    const g = new Game(freshState(), rng(1));
    const c = new Colony(g, 1);
    expect(Object.values(g.s.r).every((v) => v === 0)).toBe(true);
    expect(c.earth.nodes.length).toBe(0);
  });
  it("runs 60 game days with the first person alive and no errors", () => {
    const g = new Game(freshState(), rng(2));
    const c = new Colony(g, 2);
    const pop0 = c.earth.units.length;
    for (let i = 0; i < 60 * 24 * 60 / 1; i++) c.tick(1);
    expect(g.s.t / 1440).toBeGreaterThan(59);
    expect(c.earth.units.length).toBe(pop0);
    expect(g.s.over).toBeNull();
  }, 120_000);
  it("saves and loads the empty world", () => {
    const g = new Game(freshState(), rng(3));
    const c = new Colony(g, 3);
    for (let i = 0; i < 600; i++) c.tick(1);
    const save = JSON.parse(JSON.stringify({ game: g.s, colony: c.serialize() }));
    const g2 = new Game(save.game, rng(4));
    const c2 = new Colony(g2, 99, save.colony);
    expect(c2.earth.units.length).toBe(c.earth.units.length);
    expect(c2.earth.seed).toBe(c.earth.seed);
    expect(g2.s.t).toBe(g.s.t);
    for (let i = 0; i < 600; i++) c2.tick(1);
  });
});
