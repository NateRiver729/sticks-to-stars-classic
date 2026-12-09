// The slow clock and real weather. One simulated second is one game minute, so at 1× a game day
// takes 24 real minutes and a year has the real 365 days. Day length comes from the latitude and
// date (the sunrise equation), temperatures and rain from the start location's climate normals.
// Pure functions so the sim and the tests can both use them.
import { LOCATION, DEFAULT_LOCATION, type Location } from "../data/locations";
import { parseSpot, spotLocation } from "../data/spot";

export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"] as const;
export type Season = 0 | 1 | 2 | 3;
export type Weather = "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog";

/** simulated seconds in a game day (1 s = 1 game minute) */
export const DAY = 1440;
export const HOUR = 60;
export const YEAR_DAYS = 365;
/** a new game starts at 07:00 local time on 20 March, the March equinox */
export const START_DOY = 78; // 0-based day of year for 20 March
export const START_HOUR = 7;
/** the real date the sky is drawn for at the start of Year 1 */
export const SKY_EPOCH_UTC = Date.UTC(2026, 2, 20, 0, 0, 0);

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MONTH_SHORT = MONTHS.map((m) => m.slice(0, 3));
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_START = MONTH_DAYS.map((_, i) => MONTH_DAYS.slice(0, i).reduce((a, b) => a + b, 0));

export interface CalendarState { t: number; seed: number; loc?: string }

export interface Moment {
  /** days since the game began */
  day: number;
  /** 0 = midnight, 0.5 = noon, local solar time */
  timeOfDay: number;
  /** look of the land: 0 spring, 1 summer, 2 autumn, 3 winter */
  season: Season;
  /** what people call the season here (hemisphere and tropics aware) */
  seasonName: string;
  /** 0..1 through the current season */
  seasonProgress: number;
  /** 0..1 through the calendar year from 1 January */
  yearFrac: number;
  /** 0 for the first calendar year */
  year: number;
  dayOfYear: number;
  month: number;
  dayOfMonth: number;
  /** fraction of the day the sun is up */
  daylight: number;
  sunrise: number;
  sunset: number;
  /** 0 = dark night, 1 = full day */
  light: number;
  weather: Weather;
  /** 0..1 how hard it is raining, snowing or foggy right now */
  intensity: number;
  /** air temperature now, kelvin */
  kelvin: number;
  /** today's mean temperature, °C */
  meanC: number;
  /** how well plants grow today, 0..1 */
  growth: number;
  /** wind speed 10 m up, m/s */
  wind: number;
  /** real UTC time for the sky */
  skyMs: number;
  lat: number;
  lon: number;
}

function hash(a: number, b: number) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
const smooth = (e0: number, e1: number, x: number) => { const k = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
const RAD = Math.PI / 180;

/** Wind 10 m up, m/s. Each day's wind is drawn from a Weibull distribution (shape 2, the usual fit
 * for surface winds) around the place's mean; winter is windier away from the tropics, afternoons are
 * windier than nights, storms blow hard and fog comes with calm. */
export function windAt(seed: number, day: number, timeOfDay: number, loc: Location, month: number, weather: Weather, intensity: number) {
  const winterish = Math.cos(((month + (loc.lat < 0 ? 6 : 0)) / 12) * 2 * Math.PI); // 1 in January up north
  const season = Math.abs(loc.lat) > 20 ? 1 + 0.2 * winterish : 1;
  const u = Math.min(0.999, hash(seed + 29, day));
  const base = (loc.wind * season / 0.8862) * Math.sqrt(-Math.log(1 - u)); // Weibull k=2: scale = mean / Γ(1.5)
  const diurnal = 1 + 0.25 * Math.cos(2 * Math.PI * (timeOfDay - 0.6));
  const gust = 0.9 + 0.2 * hash(seed + 31, Math.floor((day + timeOfDay) * 24));
  const wx = weather === "storm" ? 1.6 + 1.2 * intensity : weather === "rain" || weather === "snow" ? 1.15 : weather === "fog" ? 0.35 : 1;
  return Math.max(0, base * diurnal * gust * wx);
}
export function locationOf(id?: string): Location { return LOCATION[id ?? DEFAULT_LOCATION] ?? (id && spotLocation(id)) ?? LOCATION[DEFAULT_LOCATION]; }
/** 2026-12-07 restart: where on the globe a game starts (a preset place, or any "@lat,lon" spot) */
export function originOf(id?: string) { const p = id ? parseSpot(id) : null; if (p) return p; const l = locationOf(id); return { lat: l.lat, lon: l.lon }; }

/** Day of year (0-based) to month and day. */
export function monthOf(doy: number) {
  let m = 11;
  while (m > 0 && MONTH_START[m] > doy) m--;
  return { month: m, dayOfMonth: doy - MONTH_START[m] + 1 };
}

/** Climate normal for a fractional day of year, smoothly between mid-month values. */
export function normalTemp(loc: Location, doy: number) {
  const x = (doy - 15) / (YEAR_DAYS / 12); // month index from mid-January
  const i = Math.floor(x), f = x - i;
  const a = loc.tempC[((i % 12) + 12) % 12], b = loc.tempC[(((i + 1) % 12) + 12) % 12];
  const s = f * f * (3 - 2 * f);
  return a + (b - a) * s;
}
function wetChance(loc: Location, month: number) { return loc.wetDays[month] / MONTH_DAYS[month]; }

/** Sun declination (degrees) and day length (fraction of a day) at a latitude, by the sunrise equation. */
export function dayLength(lat: number, doy: number) {
  const decl = 23.44 * Math.sin((2 * Math.PI * (284 + doy + 1)) / YEAR_DAYS); // Cooper (1969)
  // -0.833° accounts for refraction and the size of the Sun's disc
  const c = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl * RAD)) / (Math.cos(lat * RAD) * Math.cos(decl * RAD));
  if (c >= 1) return { decl, daylight: 0 }; // polar night
  if (c <= -1) return { decl, daylight: 1 }; // midnight sun
  return { decl, daylight: (2 * Math.acos(c)) / RAD / 360 };
}

/** Day-to-day weather swings: a smooth random wobble of a few degrees. */
function anomaly(seed: number, day: number) {
  const a = Math.floor(day / 3), f = day / 3 - a;
  const v0 = hash(seed + 101, a) * 2 - 1, v1 = hash(seed + 101, a + 1) * 2 - 1;
  return (v0 + (v1 - v0) * (f * f * (3 - 2 * f))) * 3.2;
}

export function weatherFor(seed: number, day: number, loc: Location, month: number, meanC: number): Weather {
  const r = hash(seed, day);
  const wet = wetChance(loc, month);
  if (r < wet) {
    if (meanC < 0.5) return "snow";
    if (meanC > 17 && hash(seed + 3, day) < 0.3) return "storm";
    return "rain";
  }
  const r2 = hash(seed + 5, day);
  if (r2 < 0.12 + wet * 0.9) return "cloudy";
  if (r2 > 0.96 - wet * 0.2 && meanC < 16 && wet > 0.12) return "fog";
  return "clear";
}

/** How well plants grow at a daily mean temperature (photosynthesis stops below about 5 °C). */
export function growthAt(meanC: number, loc?: Location, month = 0) {
  let g = smooth(4, 16, meanC) * (1 - smooth(33, 42, meanC));
  if (loc && loc.wetDays.every((d) => d === 0)) g *= 0.85; // desert: only the irrigated river strip grows
  else if (loc && loc.wetDays[month] <= 1 && meanC > 20) g *= 0.6; // summer drought
  return g;
}

/** Where the calendar is, given simulated seconds since the start. */
export function moment(c: CalendarState): Moment {
  const loc = locationOf(c.loc);
  const t = c.t + START_HOUR * HOUR;
  const day = Math.floor(t / DAY);
  const timeOfDay = (t / DAY) % 1;
  const absDoy = START_DOY + day;
  const year = Math.floor(absDoy / YEAR_DAYS);
  const dayOfYear = ((absDoy % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS;
  const { month, dayOfMonth } = monthOf(dayOfYear);
  const yearFrac = (dayOfYear + timeOfDay) / YEAR_DAYS;
  const { daylight } = dayLength(loc.lat, dayOfYear + timeOfDay);
  const sunrise = 0.5 - daylight / 2, sunset = 0.5 + daylight / 2;
  const tw = 0.03;
  const light = daylight <= 0 ? 0 : daylight >= 1 ? 1 : smooth(sunrise - tw, sunrise + tw, timeOfDay) * (1 - smooth(sunset - tw, sunset + tw, timeOfDay));

  const meanC = normalTemp(loc, dayOfYear + timeOfDay) + anomaly(c.seed, day + timeOfDay);
  const dayMean = normalTemp(loc, dayOfYear + 0.5) + anomaly(c.seed, day + 0.5);
  const weather = weatherFor(c.seed, day, loc, month, dayMean);
  let intensity = 0;
  if (weather !== "clear" && weather !== "cloudy") {
    const a = 0.05 + hash(c.seed + 7, day) * 0.45, len = 0.2 + hash(c.seed + 13, day) * 0.45;
    const b = Math.min(1, a + len);
    intensity = smooth(a, a + 0.06, timeOfDay) * (1 - smooth(b - 0.06, b, timeOfDay));
    if (weather === "fog") intensity *= 1 - light * 0.6; // fog burns off in the day
  } else if (weather === "cloudy") intensity = 0.5;
  // coldest just before dawn, warmest mid-afternoon; clouds and rain flatten the curve
  const range = loc.dayRange * (weather === "clear" ? 1 : weather === "cloudy" || weather === "fog" ? 0.6 : 0.45);
  const dayCurve = Math.cos(2 * Math.PI * (timeOfDay - 0.625));
  const kelvin = 273.15 + meanC + dayCurve * range / 2;

  const wind = windAt(c.seed, day, timeOfDay, loc, month, weather, intensity);
  // seasons as people here would name them
  const south = loc.lat < 0;
  const tropics = Math.abs(loc.lat) < 20;
  const met = Math.floor((((month - 2) % 12) + 12) % 12 / 3); // 0 = Mar-May
  const hemi = (((met + (south ? 2 : 0)) % 4) as Season);
  const seasonProgress = (((((month - 2) % 12) + 12) % 12) % 3 + (dayOfMonth - 1) / MONTH_DAYS[month]) / 3;
  let seasonName: string = SEASONS[hemi];
  let look: Season = hemi;
  if (tropics) {
    const wet = loc.wetDays[month] >= 8;
    seasonName = wet ? "Wet season" : "Dry season";
    look = wet ? 0 : 1;
  } else if (look === 3 && dayMean > 4) look = 2; // a mild winter looks like late autumn, not snow
  return {
    day, timeOfDay, season: look, seasonName, seasonProgress, yearFrac, year, dayOfYear, month, dayOfMonth,
    daylight, sunrise, sunset, light, weather, intensity, kelvin, meanC: dayMean, growth: growthAt(dayMean, loc, month), wind,
    skyMs: SKY_EPOCH_UTC + ((absDoy - START_DOY) + timeOfDay) * 86_400_000 - (loc.lon / 15) * 3_600_000,
    lat: loc.lat, lon: loc.lon,
  };
}

/** Snow lying on the ground, 0..1, from the last few weeks of weather (for drawing). */
export function snowCover(c: CalendarState) {
  const loc = locationOf(c.loc);
  const now = Math.floor((c.t + START_HOUR * HOUR) / DAY);
  let pack = 0; // centimetres
  for (let d = now - 30; d <= now; d++) {
    const doy = (((START_DOY + d) % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS;
    const mean = normalTemp(loc, doy + 0.5) + anomaly(c.seed, d + 0.5);
    const w = weatherFor(c.seed, d, loc, monthOf(doy).month, mean);
    if (w === "snow") pack += 6;
    pack = Math.max(0, pack - Math.max(0, mean) * 1.2); // melts about 1 cm per degree-day
    if (mean < -5) pack = Math.max(pack, 2); // deep cold keeps old snow
  }
  return Math.min(1, pack / 10);
}

export function clockText(m: Moment) {
  const mins = Math.floor(m.timeOfDay * 24 * 60);
  const h = Math.floor(mins / 60), mm = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
export function dateText(m: Moment, long = false) {
  return `${m.dayOfMonth} ${long ? MONTHS[m.month] : MONTH_SHORT[m.month]}`;
}
/** "07:12" for a fraction of a day */
export function timeText(f: number) {
  const mins = Math.round(((f % 1) + 1) % 1 * 24 * 60);
  return `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

export const WEATHER_NAME: Record<Weather, string> = { clear: "Clear", cloudy: "Cloudy", rain: "Rain", storm: "Thunderstorm", snow: "Snow", fog: "Fog" };
