// 2026-12-07 restart, item #3: any spot on Earth as a starting place. Its climate comes from the real
// data (NASA POWER, 2001-2020 monthly means) instead of a city's weather station.
import { earth } from "../world/earth";
import type { Location } from "./locations";

/** a spot's id: "@lat,lon" to four decimals (about 10 m) */
export const spotId = (lat: number, lon: number) => `@${lat.toFixed(4)},${lon.toFixed(4)}`;
export function parseSpot(id: string): { lat: number; lon: number } | null {
  const m = /^@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(id);
  return m ? { lat: +m[1], lon: +m[2] } : null;
}
const DAYS = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Köppen-Geiger climate code from monthly mean temperature (°C) and rainfall (mm a month) */
export function koppen(t: number[], p: number[], lat: number): string {
  const tmin = Math.min(...t), tmax = Math.max(...t), tann = t.reduce((a, b) => a + b, 0) / 12, pann = p.reduce((a, b) => a + b, 0);
  const north = lat >= 0, summer = north ? [3, 4, 5, 6, 7, 8] : [9, 10, 11, 0, 1, 2], winter = north ? [9, 10, 11, 0, 1, 2] : [3, 4, 5, 6, 7, 8];
  const ps = summer.reduce((a, m) => a + p[m], 0), pw = winter.reduce((a, m) => a + p[m], 0);
  const pth = ps >= 0.7 * pann ? 2 * tann + 28 : pw >= 0.7 * pann ? 2 * tann : 2 * tann + 14;
  if (tmax < 10) return tmax > 0 ? "ET" : "EF";
  if (pann < 10 * pth) return (pann < 5 * pth ? "BW" : "BS") + (tann >= 18 ? "h" : "k");
  if (tmin >= 18) { const pdry = Math.min(...p); return pdry >= 60 ? "Af" : pdry >= 100 - pann / 25 ? "Am" : "Aw"; }
  const psmin = Math.min(...summer.map((m) => p[m])), psmax = Math.max(...summer.map((m) => p[m])), pwmin = Math.min(...winter.map((m) => p[m])), pwmax = Math.max(...winter.map((m) => p[m]));
  const second = psmin < 40 && psmin < pwmax / 3 && pw > ps ? "s" : pwmin < psmax / 10 ? "w" : "f";
  const warm = t.filter((x) => x >= 10).length;
  const third = tmax >= 22 ? "a" : warm >= 4 ? "b" : tmin < -38 ? "d" : "c";
  return (tmin > 0 ? "C" : "D") + second + third;
}

function blurbOf(t: number[], p: number[], code: string): string {
  const lo = Math.min(...t), hi = Math.max(...t), pann = p.reduce((a, b) => a + b, 0);
  const summer = hi >= 28 ? "Hot summers" : hi >= 20 ? "Warm summers" : hi >= 10 ? "Cool summers" : "No real summer";
  const winter = lo >= 18 ? "no winter at all" : lo >= 5 ? "mild winters" : lo >= -5 ? "cold winters" : lo >= -20 ? "hard winters" : "brutal winters";
  const rain = pann < 250 ? "Almost no rain." : pann < 500 ? "Little rain." : code[1] === "s" ? "Rain mostly in winter." : code[1] === "w" ? "Rain mostly in summer." : pann > 2000 ? "Rain all year, and a lot of it." : "Rain through the year.";
  return `${summer}, ${winter}. ${rain}`;
}

const cache = new Map<string, Location>();
/** a Location for any spot on land, worked out from the real data (null before the data has loaded) */
export function spotLocation(id: string): Location | null {
  const hit = cache.get(id);
  if (hit) return hit;
  const at = parseSpot(id), E = earth();
  if (!at || !E) return null;
  const c = E.climate(at.lat, at.lon), s = E.spot(at.lat, at.lon);
  const pMonth = c.precip.map((d, i) => d * DAYS[i]);
  const code = koppen(c.tempC, pMonth, at.lat);
  const lo = Math.min(...c.tempC);
  const loc: Location = {
    id, name: `${Math.abs(at.lat).toFixed(2)}° ${at.lat >= 0 ? "N" : "S"}, ${Math.abs(at.lon).toFixed(2)}° ${at.lon >= 0 ? "E" : "W"}`,
    station: "your own spot", country: "", lat: at.lat, lon: at.lon, elevation: Math.round(Math.max(0, s.height)), koppen: code,
    blurb: blurbOf(c.tempC, pMonth, code), tempC: c.tempC,
    dayRange: Math.round(c.tmaxC.reduce((a, x, i) => a + x - c.tminC[i], 0) / 12),
    // days with 1 mm or more, estimated from the monthly rainfall (the data has totals, not counts)
    wetDays: c.precip.map((d, i) => Math.round(DAYS[i] * 0.85 * (1 - Math.exp(-d / 5)))),
    wind: Math.round((c.wind.reduce((a, b) => a + b, 0) / 12) * 10) / 10,
    land: { trees: 1, berries: 1, grass: 1, deadwood: 1, rock: 1, clay: 1, ore: 1 },
    difficulty: lo >= 5 ? "Gentle" : lo >= -5 ? "Moderate" : lo >= -15 ? "Hard" : "Brutal",
    source: "NASA POWER monthly climate (MERRA-2, 2001-2020); wet days estimated from rainfall",
  };
  cache.set(id, loc);
  return loc;
}
