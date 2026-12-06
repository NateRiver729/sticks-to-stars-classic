// The real sky over the camp: where the Sun, Moon, planets and bright stars are for any date,
// latitude and longitude. Sun: Astronomical Almanac low-precision formulas (good to 0.01°).
// Moon: the main terms of Meeus, Astronomical Algorithms ch. 47 (good to about 0.5°).
// Planets: JPL Keplerian elements (data/ephemeris.ts). Stars: Yale Bright Star Catalogue, J2000.
import { daysSinceJ2000, helio } from "../data/ephemeris";

const RAD = Math.PI / 180;
const wrap = (d: number) => ((d % 360) + 360) % 360;

export interface SkyPos { ra: number; dec: number }
export interface HorizonPos { alt: number; az: number }

export function obliquity(ms: number) { return 23.439 - 0.0000004 * daysSinceJ2000(ms); }

function eclToEq(lon: number, lat: number, eps: number): SkyPos {
  const l = lon * RAD, b = lat * RAD, e = eps * RAD;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / RAD;
  const dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / RAD;
  return { ra: wrap(ra), dec };
}

/** Sun's apparent ecliptic longitude, degrees. */
export function sunLongitude(ms: number) {
  const n = daysSinceJ2000(ms);
  const L = 280.46 + 0.9856474 * n, g = (357.528 + 0.9856003 * n) * RAD;
  return wrap(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
}
export function sunEq(ms: number): SkyPos { return eclToEq(sunLongitude(ms), 0, obliquity(ms)); }

/** Moon's geocentric ecliptic longitude and latitude, degrees. */
export function moonEcliptic(ms: number) {
  const d = daysSinceJ2000(ms);
  const L = 218.316 + 13.176396 * d;
  const Mm = (134.963 + 13.064993 * d) * RAD, D = (297.85 + 12.190749 * d) * RAD, Ms = (357.529 + 0.98560028 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD;
  const lon = L + 6.289 * Math.sin(Mm) + 1.274 * Math.sin(2 * D - Mm) + 0.658 * Math.sin(2 * D) + 0.214 * Math.sin(2 * Mm) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * F);
  const lat = 5.128 * Math.sin(F) + 0.281 * Math.sin(Mm + F) + 0.278 * Math.sin(Mm - F);
  return { lon: wrap(lon), lat };
}
export function moonEq(ms: number): SkyPos { const m = moonEcliptic(ms); return eclToEq(m.lon, m.lat, obliquity(ms)); }

/** 0 = new, 0.5 = full, back to 1 = new. And the lit fraction of the disc. */
export function moonPhase(ms: number) {
  const elong = wrap(moonEcliptic(ms).lon - sunLongitude(ms));
  return { age: elong / 360, lit: (1 - Math.cos(elong * RAD)) / 2, waxing: elong < 180 };
}
export function phaseName(age: number) {
  const names = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
  return names[Math.round(age * 8) % 8];
}

/** Greenwich mean sidereal time, degrees. */
export function gmst(ms: number) { return wrap(280.46061837 + 360.98564736629 * daysSinceJ2000(ms)); }

export function toHorizon(p: SkyPos, ms: number, lat: number, lon: number): HorizonPos {
  const H = (gmst(ms) + lon - p.ra) * RAD, d = p.dec * RAD, f = lat * RAD;
  const alt = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H));
  const az = Math.atan2(-Math.sin(H) * Math.cos(d), Math.cos(f) * Math.sin(d) - Math.sin(f) * Math.cos(d) * Math.cos(H));
  return { alt: alt / RAD, az: wrap(az / RAD) };
}

export const SKY_PLANETS: { id: string; name: string; mag: number; color: string }[] = [
  { id: "mercury", name: "Mercury", mag: 0, color: "#c9b9a6" },
  { id: "venus", name: "Venus", mag: -4.2, color: "#fff4d8" },
  { id: "mars", name: "Mars", mag: 0.7, color: "#ff9a6a" },
  { id: "jupiter", name: "Jupiter", mag: -2.3, color: "#ffe9c4" },
  { id: "saturn", name: "Saturn", mag: 0.6, color: "#f2dca0" },
];
/** Where a planet appears from Earth. */
export function planetEq(id: string, ms: number): SkyPos | null {
  const p = helio(id, ms), e = helio("earth", ms);
  if (!p || !e) return null;
  const x = p.x - e.x, y = p.y - e.y, z = p.z - e.z;
  const eps = obliquity(ms) * RAD;
  const ye = y * Math.cos(eps) - z * Math.sin(eps), ze = y * Math.sin(eps) + z * Math.cos(eps);
  return { ra: wrap(Math.atan2(ye, x) / RAD), dec: Math.atan2(ze, Math.hypot(x, ye)) / RAD };
}

/** [name, RA hours, Dec degrees, visual magnitude, B−V color index] (Yale BSC, J2000) */
export const STARS: [string, number, number, number, number][] = [
  ["Sirius", 6.752, -16.716, -1.46, 0], ["Canopus", 6.399, -52.696, -0.74, 0.15], ["Arcturus", 14.261, 19.182, -0.05, 1.23], ["Rigil Kentaurus", 14.66, -60.834, -0.27, 0.71],
  ["Vega", 18.616, 38.784, 0.03, 0], ["Capella", 5.278, 45.998, 0.08, 0.8], ["Rigel", 5.242, -8.202, 0.13, -0.03], ["Procyon", 7.655, 5.225, 0.34, 0.42],
  ["Achernar", 1.629, -57.237, 0.46, -0.16], ["Betelgeuse", 5.919, 7.407, 0.5, 1.85], ["Hadar", 14.064, -60.373, 0.61, -0.23], ["Altair", 19.846, 8.868, 0.76, 0.22],
  ["Acrux", 12.443, -63.099, 0.76, -0.24], ["Aldebaran", 4.599, 16.509, 0.86, 1.54], ["Antares", 16.49, -26.432, 0.96, 1.83], ["Spica", 13.42, -11.161, 0.97, -0.23],
  ["Pollux", 7.755, 28.026, 1.14, 1], ["Fomalhaut", 22.961, -29.622, 1.16, 0.09], ["Deneb", 20.69, 45.28, 1.25, 0.09], ["Mimosa", 12.795, -59.689, 1.25, -0.24],
  ["Regulus", 10.14, 11.967, 1.35, -0.11], ["Adhara", 6.977, -28.972, 1.5, -0.21], ["Castor", 7.577, 31.888, 1.58, 0.03], ["Shaula", 17.56, -37.104, 1.62, -0.22],
  ["Gacrux", 12.519, -57.113, 1.63, 1.6], ["Bellatrix", 5.419, 6.35, 1.64, -0.22], ["Elnath", 5.438, 28.608, 1.65, -0.13], ["Miaplacidus", 9.22, -69.717, 1.67, 0.07],
  ["Alnilam", 5.604, -1.202, 1.69, -0.18], ["Alnitak", 5.679, -1.943, 1.77, -0.21], ["Mintaka", 5.533, -0.299, 2.23, -0.22], ["Alnair", 22.137, -46.961, 1.74, -0.13],
  ["Alioth", 12.9, 55.96, 1.77, -0.02], ["Dubhe", 11.062, 61.751, 1.79, 1.07], ["Mirfak", 3.405, 49.861, 1.79, 0.48], ["Wezen", 7.14, -26.393, 1.83, 0.68],
  ["Kaus Australis", 18.403, -34.385, 1.85, -0.03], ["Alkaid", 13.792, 49.313, 1.86, -0.1], ["Menkalinan", 5.992, 44.947, 1.9, 0.03], ["Polaris", 2.53, 89.264, 1.98, 0.6],
  ["Mizar", 13.399, 54.925, 2.04, 0.02], ["Merak", 11.031, 56.382, 2.37, 0.03], ["Phecda", 11.897, 53.695, 2.44, 0.04], ["Megrez", 12.257, 57.033, 3.31, 0.08],
  ["Saiph", 5.796, -9.67, 2.09, -0.17], ["Hamal", 2.12, 23.462, 2, 1.15], ["Diphda", 0.727, -17.987, 2.02, 1.01], ["Nunki", 18.921, -26.297, 2.05, -0.13],
  ["Alpheratz", 0.14, 29.091, 2.06, -0.11], ["Mirach", 1.162, 35.621, 2.05, 1.58], ["Schedar", 0.675, 56.537, 2.24, 1.17], ["Caph", 0.153, 59.15, 2.27, 0.34],
  ["Navi", 0.945, 60.717, 2.47, -0.15], ["Ruchbah", 1.43, 60.235, 2.68, 0.13], ["Segin", 1.907, 63.67, 3.37, -0.15], ["Sadr", 20.37, 40.257, 2.23, 0.67],
  ["Albireo", 19.512, 27.96, 3.08, 1.09], ["Denebola", 11.818, 14.572, 2.14, 0.09], ["Rasalhague", 17.582, 12.56, 2.08, 0.15], ["Algol", 3.136, 40.956, 2.12, -0.05],
  ["Kochab", 14.845, 74.156, 2.08, 1.47],
];
/** Lines of a few famous star patterns, by star name. */
export const FIGURES: [string, string][] = [
  ["Betelgeuse", "Bellatrix"], ["Bellatrix", "Mintaka"], ["Mintaka", "Alnilam"], ["Alnilam", "Alnitak"], ["Alnitak", "Saiph"], ["Saiph", "Rigel"], ["Rigel", "Mintaka"], ["Betelgeuse", "Alnitak"],
  ["Dubhe", "Merak"], ["Merak", "Phecda"], ["Phecda", "Megrez"], ["Megrez", "Dubhe"], ["Megrez", "Alioth"], ["Alioth", "Mizar"], ["Mizar", "Alkaid"],
  ["Caph", "Schedar"], ["Schedar", "Navi"], ["Navi", "Ruchbah"], ["Ruchbah", "Segin"],
  ["Acrux", "Gacrux"], ["Deneb", "Sadr"], ["Sadr", "Albireo"],
];

/** Star color from its B−V index (roughly blue-white to orange-red). */
export function starColor(bv: number) {
  if (bv < 0) return "#b5c8ff";
  if (bv < 0.3) return "#e4ecff";
  if (bv < 0.6) return "#fff8e8";
  if (bv < 1.0) return "#ffe6b8";
  if (bv < 1.5) return "#ffcf94";
  return "#ffb27a";
}

export interface SkyNow {
  sun: HorizonPos;
  moon: HorizonPos & { lit: number; age: number; waxing: boolean };
  planets: (HorizonPos & { id: string; name: string; mag: number; color: string })[];
  stars: (HorizonPos & { name: string; mag: number; color: string })[];
}
export function skyAt(ms: number, lat: number, lon: number): SkyNow {
  const ph = moonPhase(ms);
  return {
    sun: toHorizon(sunEq(ms), ms, lat, lon),
    moon: { ...toHorizon(moonEq(ms), ms, lat, lon), ...ph },
    planets: SKY_PLANETS.map((p) => ({ ...p, ...toHorizon(planetEq(p.id, ms)!, ms, lat, lon) })),
    stars: STARS.map(([name, ra, dec, mag, bv]) => ({ name, mag, color: starColor(bv), ...toHorizon({ ra: ra * 15, dec }, ms, lat, lon) })),
  };
}

/** Next time (ms) the Moon reaches a phase age (0 new, 0.5 full), searching forward. */
export function nextPhase(ms: number, target: number) {
  const step = 3_600_000 * 6;
  let prev = moonPhase(ms).age, t = ms;
  for (let i = 0; i < 4 * 31; i++) {
    t += step;
    const a = moonPhase(t).age;
    const crossed = target === 0 ? a < prev : prev < target && a >= target;
    if (crossed) return t;
    prev = a;
  }
  return t;
}

/** Moonlight on the ground, 0..1: how full the Moon is and how high. */
export function moonlight(ms: number, lat: number, lon: number) {
  const m = toHorizon(moonEq(ms), ms, lat, lon);
  if (m.alt <= 0) return 0;
  return moonPhase(ms).lit * Math.min(1, m.alt / 25);
}
