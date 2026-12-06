import { describe, it, expect } from "vitest";
import { helio, moonOffset, orbitPath, dist, AU_KM, MOONS, PLANET_ELEMENTS, SMALL_BODIES } from "../src/data/ephemeris";

const SUN = { x: 0, y: 0, z: 0 };
const at = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);

describe("v0.06 real solar system", () => {
  it("puts Earth about 1 AU from the Sun all year", () => {
    for (let m = 1; m <= 12; m++) {
      const r = dist(helio("earth", at(2026, m, 1))!, SUN) / AU_KM;
      expect(r).toBeGreaterThan(0.98); expect(r).toBeLessThan(1.02);
    }
  });
  it("keeps Mars between perihelion and aphelion", () => {
    for (let d = 0; d < 700; d += 25) {
      const r = dist(helio("mars", at(2026, 1, 1) + d * 864e5)!, SUN) / AU_KM;
      expect(r).toBeGreaterThan(1.37); expect(r).toBeLessThan(1.68);
    }
  });
  it("matches Earth's real heliocentric longitude on 3 Dec 2026 (about 71 degrees)", () => {
    const e = helio("earth", at(2026, 12, 3))!;
    const lon = (Math.atan2(e.y, e.x) * 180 / Math.PI + 360) % 360;
    expect(Math.abs(lon - 71)).toBeLessThan(2);
  });
  it("brings Halley's Comet to about 0.59 AU at its 1986 perihelion", () => {
    const r = dist(helio("halley", Date.UTC(1986, 1, 9, 11))!, SUN) / AU_KM;
    expect(r).toBeGreaterThan(0.57); expect(r).toBeLessThan(0.6);
  });
  it("keeps every moon at its real orbital distance", () => {
    for (const [id, m] of Object.entries(MOONS)) {
      const o = moonOffset(id, at(2026, 6, 1))!;
      expect(Math.hypot(o.x, o.y, o.z)).toBeCloseTo(m.a, 0);
    }
  });
  it("draws closed orbits for every planet and small body", () => {
    for (const id of [...Object.keys(PLANET_ELEMENTS), ...Object.keys(SMALL_BODIES)]) {
      const pts = orbitPath(id, at(2026, 1, 1), 64);
      expect(pts.length).toBe(65);
      expect(dist(pts[0], pts[64]) / AU_KM).toBeLessThan(1e-6);
    }
  });
  it("returns nothing for unknown bodies", () => {
    expect(helio("vulcan", Date.now())).toBeNull();
    expect(moonOffset("nemesis", Date.now())).toBeNull();
  });
});
