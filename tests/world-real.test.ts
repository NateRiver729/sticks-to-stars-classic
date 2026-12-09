// 2026-12-07 restart, item #3: a game started on any spot of the real Earth. The window follows the
// view, people and the camp stay put on the Earth as it moves, and what was seen is kept, also in saves.
import { describe, it, expect } from "vitest";
import { testEarth } from "./earthdata";
import { Game, freshState } from "../src/game/game";
import { Colony } from "../src/world/colony";
import { rng } from "../src/world/map";
import { spotId, spotLocation } from "../src/data/spot";
import { locationOf, originOf } from "../src/core/calendar";
import { Tile } from "../src/world/map";

describe("restart #3: a game on the real Earth", () => {
  testEarth();
  const start = (lat: number, lon: number, seed: number) => { const s = freshState(); s.loc = spotId(lat, lon); const g = new Game(s, rng(seed)); return { g, c: new Colony(g, seed) }; };

  it("any spot on land is a place, with its own climate and sun", () => {
    const id = spotId(-13.1631, -72.5450); // Machu Picchu
    const L = spotLocation(id)!;
    expect(L.elevation).toBeGreaterThan(1800);
    expect(locationOf(id).lat).toBeCloseTo(-13.1631, 3);
    expect(originOf(id)).toEqual({ lat: -13.1631, lon: -72.545 });
  });

  it("starts on dry land with the first person, and the window follows the view", () => {
    const { g, c } = start(51.51, -0.13, 5);
    const w = c.earth;
    expect(w.real).toBe(true);
    expect(w.w).toBe(1024);
    const camp = w.buildings[0], u = w.units[0];
    expect(w.tiles[camp.y * w.w + camp.x]).not.toBe(Tile.Water);
    const seen0 = w.seenCount;
    expect(seen0).toBeGreaterThan(3000);
    // look 3 km east, then 3 km south: the camp and the person move with the land
    const before = { cx: camp.x + w.ox, cy: camp.y + w.oy, ux: u.x + w.ox, uy: u.y + w.oy };
    expect(w.follow(512 + 300, 512)).not.toBeNull();
    expect(w.follow(512, 512 + 300)).not.toBeNull();
    expect(camp.x + w.ox).toBe(before.cx); expect(camp.y + w.oy).toBe(before.cy);
    expect(u.x + w.ox).toBeCloseTo(before.ux, 6); expect(u.y + w.oy).toBeCloseTo(before.uy, 6);
    expect(w.seenCount).toBe(seen0); // nothing seen lost: the start is still inside the window
    for (let i = 0; i < 3000; i++) c.tick(1);
    expect(g.s.over).toBeNull();
  }, 120_000);

  it("keeps land seen far away, and saves and loads the moved window", () => {
    const { g, c } = start(37.98, 23.73, 6);
    const w = c.earth;
    const campG = { x: w.buildings[0].x + w.ox, y: w.buildings[0].y + w.oy };
    for (let k = 0; k < 6; k++) w.follow(512 + 512, 512); // 30 km east: the start leaves the window
    expect(w.ox).toBeGreaterThan(1000);
    expect(w.seenCount).toBe(0);
    for (let i = 0; i < 3000; i++) c.tick(1); // time goes on while the people are out of the window
    expect(g.s.over).toBeNull();
    w.follow(512 - 512 * 6, 512); // and back: what was seen there is still seen
    expect(w.seenCount).toBeGreaterThan(6000);
    for (let i = 0; i < 600; i++) c.tick(1);
    const save = JSON.parse(JSON.stringify({ game: g.s, colony: c.serialize() }));
    expect(save.colony.earth.win).toEqual([w.ox, w.oy]);
    const g2 = new Game(save.game, rng(7)), c2 = new Colony(g2, 99, save.colony), w2 = c2.earth;
    expect([w2.ox, w2.oy]).toEqual([w.ox, w.oy]);
    expect(w2.seenCount).toBe(w.seenCount);
    expect(Array.from(w2.tiles.subarray(0, 4096))).toEqual(Array.from(w.tiles.subarray(0, 4096)));
    expect(w2.buildings[0].x + w2.ox).toBe(campG.x);
    expect(w2.units.length).toBe(w.units.length);
    for (let i = 0; i < 600; i++) c2.tick(1);
    expect(g2.s.over).toBeNull();
  }, 120_000);
});
