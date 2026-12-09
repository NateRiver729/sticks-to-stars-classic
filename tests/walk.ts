// Walk 100 km in a straight line from each place, building the land window by window as the game does
// when the view moves. Every window must build without error, give sane land, and agree tile for tile
// with the window before it where they overlap: no seams.
import { describe, it, expect } from "vitest";
import { testEarth } from "./earthdata";
import type { Place } from "./earthplaces";
import { groundPatch } from "../src/world/ground";

const STEP = 256, SIZE = 384, KM = 100, TILE_M = 10;
export function walkFrom(places: Place[]) {
  describe("restart #3: 100 km walks", () => {
    places.forEach((P, n) => it(`${P.name}: 100 km with no errors and no seams`, () => {
      const E = testEarth(), o = { lat: P.lat, lon: P.lon };
      const ang = (n * 72 + P.lat * 7) * (Math.PI / 180), steps = Math.ceil((KM * 1000) / TILE_M / STEP);
      let prev: ReturnType<typeof groundPatch> | null = null;
      for (let k = 0; k <= steps; k++) {
        const ox = Math.round((Math.cos(ang) * k * STEP) / 8) * 8 - SIZE / 2, oy = Math.round((Math.sin(ang) * k * STEP) / 8) * 8 - SIZE / 2;
        const p = groundPatch(E, o, ox, oy, SIZE, SIZE);
        for (let i = 0; i < p.tiles.length; i += 97) { expect(p.tiles[i]).toBeLessThan(5); expect(Number.isFinite(p.height[i])).toBe(true); expect(p.shade[i]).toBeGreaterThanOrEqual(0); }
        for (const nd of p.nodes) { expect(nd.x).toBeGreaterThanOrEqual(0); expect(nd.x).toBeLessThan(SIZE); }
        if (prev) {
          const x0 = Math.max(prev.ox, p.ox), x1 = Math.min(prev.ox + SIZE, p.ox + SIZE), y0 = Math.max(prev.oy, p.oy), y1 = Math.min(prev.oy + SIZE, p.oy + SIZE);
          let diff = 0, n2 = 0;
          for (let gy = y0; gy < y1; gy++) for (let gx = x0; gx < x1; gx++) {
            const a = (gy - prev.oy) * SIZE + gx - prev.ox, b = (gy - p.oy) * SIZE + gx - p.ox; n2++;
            if (prev.tiles[a] !== p.tiles[b] || prev.tint[a] !== p.tint[b] || Math.abs(prev.height[a] - p.height[b]) > 1e-3 || Math.abs(prev.shade[a] - p.shade[b]) > 1e-4) diff++;
          }
          expect(n2).toBeGreaterThan(1000);
          expect(diff).toBe(0);
          const key = (q: typeof p) => new Set(q.nodes.map((m) => `${m.x + q.ox},${m.y + q.oy},${m.type}`).filter((s) => { const [x, y] = s.split(",").map(Number); return x >= x0 && x < x1 && y >= y0 && y < y1; }));
          const ka = key(prev), kb = key(p);
          expect(kb.size).toBe(ka.size); for (const s of ka) expect(kb.has(s)).toBe(true);
        }
        prev = p;
      }
    }, 300_000));
  });
}
