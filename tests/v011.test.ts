// v0.11: haulage. Roads, footpaths worn by feet, mud after rain, handcarts and ox carts.
import { describe, it, expect } from "vitest";
import { Game, freshState } from "../src/game/game";
import { Colony } from "../src/world/colony";
import { rng, Tile } from "../src/world/map";
import { WEAR_TO_PATH } from "../src/data/roads";

function setup(seed = 4) {
  const g = new Game(freshState(), rng(seed));
  const c = new Colony(g, seed);
  g.s.r.food = 300;
  return { g, c, w: c.earth };
}
/** a straight run of dry land east of camp */
function dryRow(w: Colony["earth"], len: number) {
  for (let y = w.camp.y + 4; y < w.h - 2; y++) for (let x0 = 2; x0 < w.w - len - 2; x0++) {
    let ok = true;
    for (let x = x0; x < x0 + len && ok; x++) ok = w.tiles[y * w.w + x] === Tile.Grass && !w.buildingAt(x, y) && !w.nodes.some((n) => n.x === x && n.y === y);
    if (ok) return { x0, y };
  }
  throw new Error("no dry row");
}

describe("v0.11 roads", () => {
  it("are faster than open ground and stay firm in the mud", () => {
    const { g, w } = setup();
    g.s.techs.the_wheel = 1; g.s.techs.road_building = 1; g.s.techs.masonry = 1; g.s.techs.paving = 1;
    Object.assign(g.s.r, { stones: 100, bricks: 50 });
    const { x0, y } = dryRow(w, 4);
    expect(w.buildRoad("gravel", x0, y)).toBe(true);
    expect(w.buildRoad("paved", x0 + 1, y)).toBe(true);
    expect(g.s.r.stones).toBe(92);
    expect(g.s.r.bricks).toBe(48);
    expect(w.groundSpeed(x0, y)).toBeCloseTo(1.35);
    expect(w.groundSpeed(x0 + 1, y)).toBeCloseTo(1.5);
    expect(w.groundSpeed(x0 + 2, y)).toBe(1);
    w.mud = 1;
    expect(w.groundSpeed(x0 + 2, y)).toBeCloseTo(0.55); // Tobler: mud halves your pace, or near it
    expect(w.groundSpeed(x0, y)).toBeCloseTo(1.35);
    // slag does for stone; digging up gives half back
    g.s.r.slag = 10;
    expect(w.buildRoad("gravel", x0 + 2, y)).toBe(true);
    expect(g.s.r.slag).toBe(6);
    expect(w.removeRoad(x0, y)).toBe(true);
    expect(g.s.r.stones).toBe(94);
  });

  it("need the technology, and can't go on water or under buildings", () => {
    const { g, w } = setup();
    g.s.r.stones = 100;
    const { x0, y } = dryRow(w, 2);
    expect(w.buildRoad("gravel", x0, y)).toBe(false);
    g.s.techs.road_building = 1;
    const water = w.tiles.findIndex((t) => t === Tile.Water);
    expect(w.buildRoad("gravel", water % w.w, Math.floor(water / w.w))).toBe(false);
    expect(w.buildRoad("gravel", w.camp.x, w.camp.y)).toBe(false);
  });

  it("get people there sooner", () => {
    const time = (road: boolean) => {
      const { g, c, w } = setup();
      g.s.techs.road_building = 1; g.s.r.stones = 500;
      const { x0, y } = dryRow(w, 22);
      if (road) for (let x = x0; x < x0 + 22; x++) w.buildRoad("gravel", x, y);
      const u = w.workers[0];
      u.x = x0 + 0.5; u.y = y + 0.5;
      (w as unknown as { walk: (u: unknown, x: number, y: number, then: string) => void }).walk(u, x0 + 21.5, y + 0.5, "idle");
      let t = 0;
      while (u.state === "walk" && t < 100) { w.tick(0.05); t += 0.05; }
      void c;
      return t;
    };
    const off = time(false), on = time(true);
    expect(off / on).toBeGreaterThan(1.25);
    expect(off / on).toBeLessThan(1.45);
  });
});

describe("v0.11 paths, mud and carts", () => {
  it("wears a footpath where people keep walking", () => {
    const { w } = setup();
    const { x0, y } = dryRow(w, 6);
    const u = w.workers[0];
    for (let trip = 0; trip < WEAR_TO_PATH + 2; trip++) {
      u.x = x0 + 0.5; u.y = y + 0.5;
      (w as unknown as { walk: (u: unknown, x: number, y: number, then: string) => void }).walk(u, x0 + 5.5, y + 0.5, "idle");
      for (let i = 0; i < 200 && u.state === "walk"; i++) w.tick(0.05);
    }
    expect(w.roads[y * w.w + x0 + 3]).toBe(1);
    expect(w.roadAt(x0 + 3, y).name).toBe("Footpath");
  });

  it("gets muddy in the rain, dries in the sun, and stays hard when frozen", () => {
    const { w } = setup();
    w.env = { ...w.env!, weather: "rain", intensity: 1, kelvin: 288 };
    for (let i = 0; i < 300; i++) w.tick(1);
    expect(w.mud).toBeGreaterThan(0.9);
    w.env = { ...w.env!, weather: "clear", intensity: 0, kelvin: 298 };
    for (let i = 0; i < 1440; i++) w.tick(1);
    expect(w.mud).toBeLessThan(0.4);
    w.mud = 1;
    w.env = { ...w.env!, weather: "clear", kelvin: 263 };
    for (let i = 0; i < 200; i++) w.tick(1);
    expect(w.mud).toBe(0);
  });

  it("lets haulers carry more with carts", () => {
    const { g, w } = setup();
    const u = w.workers[0];
    w.setJob(u, "hauler");
    expect(w.haulLoad(u)).toBe(15);
    g.s.techs.the_wheel = 1;
    expect(w.haulLoad(u)).toBe(60);
    g.s.techs.ox_carts = 1;
    expect(w.haulLoad(u)).toBe(160);
    u.carry = { res: "stones", amt: 160, hauled: true };
    expect(w.cartOf(u)).toBe("oxcart");
  });

  it("keeps roads and paths in the save", () => {
    const { g, c, w } = setup();
    g.s.techs.road_building = 1; g.s.r.stones = 50;
    const { x0, y } = dryRow(w, 3);
    w.buildRoad("gravel", x0, y); w.roads[y * w.w + x0 + 1] = 1;
    const c2 = new Colony(new Game(JSON.parse(JSON.stringify(g.s))), 4, JSON.parse(JSON.stringify(c.serialize())));
    expect(c2.earth.roads[y * w.w + x0]).toBe(2);
    expect(c2.earth.roads[y * w.w + x0 + 1]).toBe(1);
  });
});
