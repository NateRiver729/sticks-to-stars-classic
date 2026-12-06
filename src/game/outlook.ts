// v0.332: the outlook strip. Three numbers the player should never have to work out:
// days of food in store, days until the cold season (or until it ends), and days of firewood
// at the rate the hearth burns now. Pure, so the HUD and the tests share it.
import { normalTemp, locationOf, YEAR_DAYS, START_DOY, DAY } from "../core/calendar";

/** below this daily mean the hearth burns for warmth (matches Colony.burnFuel) */
export const HEAT_BELOW_C = 12;

/** Days until the daily mean first drops below HEAT_BELOW_C (cold: false), or, when it already
 *  has, days until it climbs back (cold: true). null where the climate is never that cold. */
export function coldSpell(loc: string | undefined, t: number): { cold: boolean; days: number } | null {
  const L = locationOf(loc), doy = START_DOY + t / DAY;
  if (Math.min(...L.tempC) >= HEAT_BELOW_C) return null;
  const cold = normalTemp(L, doy) < HEAT_BELOW_C;
  for (let d = 1; d <= YEAR_DAYS; d++) if ((normalTemp(L, doy + d) < HEAT_BELOW_C) !== cold) return { cold, days: d };
  return null;
}

export type Tone = "ok" | "warn" | "bad";
export const toneOf = (days: number, warn = 7, bad = 3): Tone => (days < bad ? "bad" : days < warn ? "warn" : "ok");

/** days shown short: "12 d", "3 mo", "40+ d" style */
export function daysText(d: number) {
  if (!isFinite(d)) return "∞";
  if (d < 1) return `${Math.max(1, Math.round(d * 24))} h`;
  if (d < 60) return `${Math.floor(d)} d`;
  if (d < 730) return `${Math.floor(d / 30)} mo`;
  return `${Math.floor(d / 365)} y`;
}
/** the same, spelled out for tooltips */
export function daysLong(d: number) {
  const m = /^(\d+) (h|d|mo|y)$/.exec(daysText(d));
  if (!m) return "ever";
  const unit = { h: "hour", d: "day", mo: "month", y: "year" }[m[2] as "h"];
  return `${m[1]} ${unit}${m[1] === "1" ? "" : "s"}`;
}
