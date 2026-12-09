// 2026-12-07 restart, item #3: the game's Earth agrees with the real Earth at twenty places.
import { describe, it, expect } from "vitest";
import { testEarth } from "./earthdata";
import { PLACES } from "./earthplaces";
import { koppen } from "../src/data/spot";

const DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
describe("restart #3: real Earth data", () => {
  const E = testEarth();
  for (const P of PLACES) it(`${P.name}: height, climate and land match the real place`, () => {
    const s = E.spot(P.lat, P.lon), c = E.climate(P.lat, P.lon);
    expect(s.sea).toBe(false);
    expect(Math.abs(s.height - P.elev)).toBeLessThan(Math.max(150, P.elev * 0.2));
    const t = c.tempC.reduce((a, b) => a + b, 0) / 12;
    expect(Math.abs(t - P.tMean)).toBeLessThan(3);
    const rain = c.precip.reduce((a, d, i) => a + d * DAYS[i], 0);
    // satellite-era reanalysis rain is coarse: within a factor of 1.8 (or 60 mm in deserts)
    if (P.rain > 100) { expect(rain / P.rain).toBeGreaterThan(1 / 1.8); expect(rain / P.rain).toBeLessThan(1.8); }
    else expect(rain).toBeLessThan(P.rain + 60);
    expect(P.koppen.map((k) => k.slice(0, 2))).toContain(koppen(c.tempC, c.precip.map((d, i) => d * DAYS[i]), P.lat).slice(0, 2));
  });
  it("knows open sea, big lakes and big rivers", () => {
    for (const [la, lo] of [[30, -40], [0, -150], [35, 18], [-40, 80], [42, 51]]) { expect(E.spot(la, lo).sea || E.isWater(la, lo)).toBe(true); }
    expect(E.isWater(-1.0, 33.0)).toBe(true); // Lake Victoria
    expect(E.isWater(46.45, 6.55)).toBe(true); // Lake Geneva
    expect(E.isWater(-1.93, -55.52)).toBe(true); // the Amazon at Óbidos
    for (const P of PLACES) if (P.name !== "Singapore" && P.name !== "Manaus") expect(E.isWater(P.lat + 0.3, P.lon + 0.3) && E.isWater(P.lat, P.lon)).toBe(false);
  });
});
