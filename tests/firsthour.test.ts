// 2026-12-09 restart, plan items #8–#12: ideas come from doing, the first chapter's quests pay XP, saves come back.
import { describe, it, expect } from "vitest";
import { start, nearest, trip } from "./gatherhelp";
import { fireSpot } from "./firehelp";
import { IDEAS, checkIdeas, nextIdea } from "../src/world/ideas";
import { QUESTS, isDone } from "../src/game/questbook";
import { MAIN_LINE } from "../src/game/firsthour";
import { PAGES } from "../src/game/questpages";
import { roundTrip } from "./gatherbot";
import { soundRegion } from "../src/audio/regions";
import { SaveStore, MemoryStorage } from "../src/core/saves";
import { testEarth } from "./earthdata";
import { spotId } from "../src/data/spot";

describe("restart #8–#12: the first hour", () => {
  it("has 8 main quests in order and 6 side quests on one page, each paying XP", () => {
    expect(QUESTS.filter((q) => !q.side).map((q) => q.id)).toEqual(MAIN_LINE);
    expect(QUESTS.filter((q) => q.side).length).toBe(6);
    for (const q of QUESTS) { expect(q.xp).toBeGreaterThan(0); expect(q.reward).toBeUndefined(); }
    expect(PAGES.length).toBe(1);
    expect(PAGES[0].title).toBe("The first hour");
    for (const id of PAGES[0].quests) expect(PAGES[0].at[id]).toBeDefined();
  });
  it("the campfire waits on the idea of fire, which comes from gathering 30 sticks", () => {
    const { g, c } = start(51.51, -0.13, 21), w = c.earth;
    g.s.r.sticks = 100; g.s.r.stones = 20; // in the pile, but not gathered
    expect(w.canBuild("campfire")).toBe(false);
    expect(nextIdea(g)?.id).toBe("r_fire");
    g.s.r.sticks = 0; g.s.r.stones = 0;
    let n = 0;
    while (!g.has("r_fire") && n++ < 6) { trip(c, nearest(c, "deadwood")!, 900); c.checkQuests(); }
    expect(g.has("r_fire")).toBe(true);
    expect(isDone(g, "h:armful")).toBe(true);
  }, 120_000);
  it("quests pay XP once, and lighting the fire brings the idea of a lean-to", () => {
    const { g, c } = start(51.51, -0.13, 22), w = c.earth;
    g.s.made = { sticks: 40, stones: 12 }; g.s.r.sticks = 40; g.s.r.stones = 12;
    const xp0 = g.s.xp + g.xpFor(1) * 0;
    c.checkQuests();
    expect(isDone(g, "h:armful") && isDone(g, "h:stones")).toBe(true);
    expect(g.s.xp - xp0).toBeGreaterThanOrEqual(60);
    expect(g.has("r_fire")).toBe(true);
    const at = fireSpot(c)!;
    expect(w.place("campfire", at.x, at.y)).toBe(true);
    for (let t = 0; t < 600 && w.fire!.litAt == null; t++) c.tick(1);
    c.checkQuests();
    expect(w.fire!.litAt).toBeDefined();
    expect(g.has("r_leanto")).toBe(true);
    expect(isDone(g, "h:fire")).toBe(true);
    const xp1 = g.s.xp; c.checkQuests(); expect(g.s.xp).toBe(xp1); // nothing paid twice
  }, 120_000);
  it("ideas need the ones before them", () => {
    const { g } = start(51.51, -0.13, 23);
    g.s.made = { leaves: 500 };
    checkIdeas(g);
    expect(g.has("r_bedding")).toBe(false); // needs the lean-to idea first
    expect(IDEAS.every((i) => i.needs.every((n) => IDEAS.some((j) => j.id === n)))).toBe(true);
  });
  it("a game with a fire, a site going up and leaves saves and loads back exactly", () => {
    const { g, c } = start(51.51, -0.13, 24), w = c.earth;
    g.s.made = { sticks: 200, stones: 40, leaves: 100 }; g.s.r.sticks = 200; g.s.r.stones = 40; g.s.r.leaves = 100;
    c.checkQuests();
    const at = fireSpot(c)!; w.place("campfire", at.x, at.y);
    for (let t = 0; t < 900; t++) c.tick(1);
    const rt = roundTrip(c);
    expect(rt.same).toBe(true);
    expect(rt.c2.earth.fire?.stage).toBe(w.fire?.stage);
    expect(rt.c2.game.s.feats).toEqual(g.s.feats);
    expect(rt.c2.game.s.quests).toEqual(g.s.quests);
  }, 120_000);
  it("keeps three slots, each with the place and the day", () => {
    const st = new SaveStore(new MemoryStorage(), () => 1);
    const info = { playtime: 1, year: 0, era: "", people: 2, techs: 3, level: 2, place: "51.51° N, 0.13° W", day: 4, classic: true };
    st.saveSlot(2, { a: 1 }, info);
    st.saveSlot(2, { a: 2 }, { ...info, day: 5 });
    expect(st.list().length).toBe(1);
    expect(st.slot(2)?.day).toBe(5);
    expect(st.read<{ a: number }>(st.slot(2)!.id)?.a).toBe(2);
    expect(st.slot(1)).toBeNull();
  });
  it("hears the animals of the place's own climate", () => {
    testEarth();
    expect(soundRegion("amazon")).toBe("amazon");
    expect(soundRegion(spotId(-0.5, 25))).toBe("jungle"); // the Congo basin
    expect(soundRegion(spotId(51.51, -0.13))).toBe("thames");
    expect(soundRegion(spotId(70, -150))).toBe("tundra"); // the Alaskan north slope
  });
});
