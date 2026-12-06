// v0.119: telling the time. With no clock at all you know the time of day only from the Sun's height: morning,
// midday, evening. A sundial gives the hour while the Sun shines (Egyptian shadow clocks, about 1500 BC); a water clock
// (the Karnak clepsydra, about 1400 BC) drips through the night and the clouds but wanders by a quarter of an hour a
// day with the temperature of the water. Weight-driven clocks with a verge escapement rang the hours from church
// towers (Salisbury Cathedral, 1386) and kept no better time. Huygens's pendulum clock (1656) cut the error to about ten
// seconds a day, close enough to time star transits to the second (Flamsteed, Greenwich, 1676). Harrison's marine
// chronometer H4 lost five seconds in 81 days at sea (1761–62): carry home's time with you, and the difference from
// local noon is your longitude.

export interface ClockKind { tech: string | null; name: string; /** seconds gained or lost a day */ drift: number; /** what the HUD can show: 0 part of day, 1 the hour by day, 2 the hour, 3 the quarter hour, 4 the minute */ shows: number }
export const CLOCKS: ClockKind[] = [
  { tech: null, name: "the Sun's height", drift: Infinity, shows: 0 },
  { tech: "sundials", name: "a sundial", drift: 900, shows: 1 },
  { tech: "water_clocks", name: "a water clock", drift: 900, shows: 2 },
  { tech: "mechanical_clocks", name: "a weight-driven clock", drift: 900, shows: 3 },
  { tech: "pendulum_clocks", name: "a pendulum clock", drift: 10, shows: 4 },
  { tech: "marine_chronometer", name: "a marine chronometer", drift: 0.06, shows: 4 },
];
/** the best timekeeper the colony knows */
export function bestClock(has: (t: string) => boolean): ClockKind {
  let best = CLOCKS[0];
  for (const k of CLOCKS) if (k.tech && has(k.tech)) best = k;
  return best;
}
const PARTS: [number, string][] = [[5, "night"], [7, "dawn"], [11, "morning"], [13, "midday"], [17, "afternoon"], [20, "evening"], [24, "night"]];
/** the part of the day an hour falls in */
export function partOfDay(h: number) { return PARTS.find(([end]) => h < end)![1]; }
const hhmm = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
/** the time of day as well as this clock can tell it; a sundial needs the Sun up and out */
export function readClock(shows: number, timeOfDay: number, sunOut: boolean) {
  const mins = Math.floor((((timeOfDay % 1) + 1) % 1) * 1440);
  if (shows >= 4) return hhmm(mins);
  if (shows >= 3) return `about ${hhmm(Math.round(mins / 15) * 15)}`;
  if (shows >= 2 || (shows >= 1 && sunOut)) return `about ${hhmm(Math.round(mins / 60) * 60)}`;
  return partOfDay(mins / 60);
}
