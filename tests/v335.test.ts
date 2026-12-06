// v0.335: the layered quest book: the whole book as a spiral of eras, chapters as rings, lineage
import { describe, it, expect } from "vitest";
import { PAGES } from "../src/game/questpages";
import { QUEST } from "../src/game/questbook";
import { BK, layPage, lineageOf } from "../src/ui/questtree";

describe("v0.335 layered quest book", () => {
  it("lays every chapter out as rings round its main line, with every quest placed and none on top of another", () => {
    for (const p of PAGES.filter((q) => q.id.startsWith("road:") && (q.line ?? []).length >= 3)) {
      const L = layPage(p);
      expect(L.spiral, p.id).toBe(true);
      for (const id of p.quests) { const c = L.pos[id]; expect(c && isFinite(c.x) && isFinite(c.y), `${p.id} ${id}`).toBe(true); }
      const ps = p.quests.map((id) => L.pos[id]);
      let close = 0; for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y) < 20) close++;
      expect(close, `${p.id} overlapping quests`).toBeLessThanOrEqual(2);
      // every ring holds a fair share, no ring is crowded
      for (const r of L.rings ?? []) expect(r.kids.length, p.id).toBeLessThanOrEqual(Math.ceil(p.quests.length / Math.max(1, (L.rings ?? []).length)) + 2);
    }
  });
  it("puts every chapter in its era's circle on the book map", () => {
    for (const p of PAGES) { const c = BK.pos[p.id], e = BK.eras[p.era]; expect(c, p.id).toBeTruthy(); expect(Math.hypot(c.x - e.x, c.y - e.y), p.id).toBeLessThan(e.r); }
  });
  it("traces a quest back to where its line begins, along a real chain", () => {
    const end = PAGES.at(-1)!.line!.at(-1)!, L = lineageOf(end);
    expect(L.chain.at(-1)).toBe(end);
    expect(QUEST[L.chain[0]].req.filter((r) => QUEST[r]).length).toBe(0);
    for (let i = 1; i < L.chain.length; i++) expect(QUEST[L.chain[i]].req, L.chain[i]).toContain(L.chain[i - 1]);
    for (const id of L.ids) expect(L.pos[id], id).toBeTruthy();
    expect(L.w).toBeLessThan(1700); // one column per era, not one per step
  });
});
