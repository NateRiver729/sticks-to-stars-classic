// v0.328: nobody dies alone. The lone first person collapses for a day instead of dying.
import { describe, it, expect } from "vitest";
import { Game, freshState } from "../src/game/game";
import { Colony } from "../src/world/colony";
import { rng } from "../src/world/map";
import { DAY } from "../src/core/calendar";

describe("v0.328 nobody dies alone", () => {
  it("a lone starving person collapses and loses time, but the game goes on", () => {
    const s = freshState(); s.loc = "aegean";
    const g = new Game(s, rng(3)); const c = new Colony(g, 3);
    g.s.r.food = 0;
    for (const n of c.earth.nodes) if (n.type === "berry") n.amount = 0;
    let over = false; c.onGameOver = () => { over = true; };
    let collapsed = false;
    for (let i = 0; i < 6 * DAY && !g.s.over; i++) { c.tick(1); if (c.earth.workers[0]?.collapsed) collapsed = true; }
    expect(over).toBe(false);
    expect(g.s.dead).toBe(0);
    expect(collapsed).toBe(true);
    expect(c.earth.workers[0].state).toBe("sleep");
  });
});
