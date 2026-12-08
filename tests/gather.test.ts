// 2026-12-07 restart, plan item #4: one person gathers sticks and stones on the real Earth, one trip per click.
import { describe, it, expect } from "vitest";
import { rng } from "../src/world/map";
import { Game } from "../src/game/game";
import { Colony } from "../src/world/colony";
import { LOAD_OF } from "../src/world/gather";

import { start, nearest, trip } from "./gatherhelp";

describe("restart #4: gathering", () => {
  it("one click is one trip: an armful of sticks comes home, and the person is free again", () => {
    const { g, c } = start(51.51, -0.13, 1);
    const n = nearest(c, "deadwood")!;
    expect(n).toBeTruthy();
    const before = n.amount, t = trip(c, n);
    expect(t).toBeGreaterThan(5);
    expect(t).toBeLessThan(400);
    expect(g.s.r.sticks).toBe(Math.min(before, LOAD_OF.deadwood));
    expect(n.amount).toBeCloseTo(before - g.s.r.sticks, 2);
    expect(c.earth.units[0].job).toBeNull();
  }, 60_000);
  it("stones come home three at a time", () => {
    const { g, c } = start(37.98, 23.73, 2);
    const n = nearest(c, "rock")!;
    expect(trip(c, n)).toBeLessThan(600);
    expect(g.s.r.stones).toBe(Math.min(3, n.max));
  }, 60_000);
  it("walks at a forager's pace: about 3.6 km an hour on the flat", () => {
    const { c } = start(52.2, 5.3, 3); // flat Dutch polder land
    const w = c.earth, u = w.units[0];
    const far = w.nodes.filter((n) => n.type === "deadwood" && w.canHarvest(n)).sort((a, b) => Math.hypot(b.x - u.x, b.y - u.y) - Math.hypot(a.x - u.x, a.y - u.y))[0];
    w.send(far.x, far.y);
    c.tick(1);
    const x0 = u.x, y0 = u.y; let d = 0, px = x0, py = y0;
    for (let i = 0; i < 10; i++) { c.tick(1); d += Math.hypot(u.x - px, u.y - py); px = u.x; py = u.y; }
    const kmh = (d * 10 / 1000) / (10 / 60);
    expect(kmh).toBeGreaterThan(2.4);
    expect(kmh).toBeLessThan(3.9);
  }, 60_000);
  it("picked-over spots stay picked over when the view moves away and back, and fallen wood builds back over a year", () => {
    const { g, c } = start(51.51, -0.13, 4);
    const w = c.earth, n = nearest(c, "deadwood")!, gx = n.x + w.ox, gy = n.y + w.oy;
    trip(c, n);
    const left = n.amount;
    w.follow(512 + 768, 512); w.follow(512 - 768, 512);
    const again = w.nodes.find((m) => m.x + w.ox === gx && m.y + w.oy === gy)!;
    expect(again.amount).toBeCloseTo(left, 1);
    const save = JSON.parse(JSON.stringify({ game: g.s, colony: c.serialize() }));
    save.game.t += 365 * 1440; // a year later
    const g2 = new Game(save.game, rng(5)), c2 = new Colony(g2, 9, save.colony), w2 = c2.earth;
    const later = w2.nodes.find((m) => m.x + w2.ox === gx && m.y + w2.oy === gy)!;
    expect(later.amount).toBeGreaterThan(Math.min(later.max - 0.5, left + 30));
  }, 120_000);
  it("a person out of view still brings the load home", () => {
    const { g, c } = start(51.51, -0.13, 6);
    const w = c.earth, n = nearest(c, "deadwood")!;
    w.send(n.x, n.y);
    for (let i = 0; i < 3; i++) c.tick(1);
    w.follow(512 + 1024, 512); w.follow(512 + 1024, 512); // look 20 km away: the camp and the person leave the window
    expect(w.inWindow(w.units[0])).toBe(false);
    for (let i = 0; i < 600 && !(g.s.r.sticks > 0); i++) c.tick(1);
    expect(g.s.r.sticks).toBeGreaterThan(0);
    expect(w.units[0].job).toBeNull();
    w.follow(512 - 2048, 512); // and back
    expect(w.inWindow(w.units[0])).toBe(true);
  }, 120_000);
});

describe("restart #4: each place is different", () => {
  it("a forest start brings in sticks much faster than a desert start", async () => {
    const { botWeek } = await import("./gatherbot");
    const forest = botWeek(start(-3.05, -60.1, 21).c, 2); // the Amazon
    const desert = botWeek(start(25.02, 16.34, 22).c, 2); // the Sahara
    expect(forest.sticks).toBeGreaterThan(Math.max(40, desert.sticks * 3));
  }, 300_000);
});
