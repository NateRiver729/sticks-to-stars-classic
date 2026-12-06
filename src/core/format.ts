// Numbers and units, formatted the way the player chose in settings.
// Pure functions: each takes an optional format so tests and code can call them directly.
import { settings, type NumberFormat, type TempUnit } from "./settings";

const SHORT = ["", "k", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];

/** A count or amount: 1,234 → "1.23k" in short format. */
export function num(n: number, f: NumberFormat = settings.numberFormat): string {
  if (!Number.isFinite(n)) return n > 0 ? "∞" : n < 0 ? "-∞" : "–";
  const a = Math.abs(n), sign = n < 0 ? "-" : "";
  if (a < 100) return sign + trim(a < 10 ? a.toFixed(a === Math.floor(a) ? 0 : 1) : Math.floor(a).toString());
  switch (f) {
    case "full": return sign + Math.floor(a).toLocaleString("en-US");
    case "scientific": {
      if (a < 1e4) return sign + Math.floor(a).toString();
      const e = Math.floor(Math.log10(a));
      return `${sign}${(a / 10 ** e).toFixed(2)}e${e}`;
    }
    case "engineering": {
      if (a < 1e4) return sign + Math.floor(a).toString();
      const e = Math.floor(Math.log10(a) / 3) * 3;
      return `${sign}${trim((a / 10 ** e).toFixed(2))}e${e}`;
    }
    default: {
      if (a < 1e4) return sign + Math.floor(a).toString();
      const tier = Math.min(SHORT.length - 1, Math.floor(Math.log10(a) / 3));
      if (tier >= SHORT.length - 1 && a >= 1e36) return num(n, "scientific");
      const v = a / 10 ** (tier * 3);
      return sign + trim(v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0)) + SHORT[tier];
    }
  }
}

function trim(s: string) { return s.includes(".") ? s.replace(/\.?0+$/, "") : s; }

/** A rate per game minute (one simulated second) shown in the player's chosen unit of game time. */
export const RATE_MULT = { s: 1 / 60, min: 1, h: 60, day: 1440 } as const;
export function rate(perMinute: number, unit: keyof typeof RATE_MULT = settings.rateUnit, f?: NumberFormat) {
  const v = perMinute * RATE_MULT[unit];
  const s = Math.abs(v) < 10 ? trim(Math.abs(v).toFixed(Math.abs(v) < 1 ? 2 : 1)) : num(Math.abs(v), f);
  return `${v > 0 ? "+" : v < 0 ? "-" : ""}${s}/${unit}`;
}

/** Mass in kg: picks g, kg, t, kt, Mt, Gt... */
export function mass(kg: number) {
  const a = Math.abs(kg);
  if (a < 1) return `${trim((kg * 1000).toFixed(1))} g`;
  if (a < 1000) return `${trim(kg.toFixed(1))} kg`;
  const units = ["t", "kt", "Mt", "Gt", "Tt"];
  let v = kg / 1000, i = 0;
  while (Math.abs(v) >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  return `${trim(v.toFixed(Math.abs(v) < 10 ? 2 : 1))} ${units[i]}`;
}

/** Temperature given in kelvin. */
export function temp(kelvin: number, u: TempUnit = settings.tempUnit) {
  if (u === "K") return `${Math.round(kelvin)} K`;
  if (u === "F") return `${Math.round((kelvin - 273.15) * 9 / 5 + 32)} °F`;
  return `${Math.round(kelvin - 273.15)} °C`;
}

/** Pressure given in pascals. */
export function pressure(pa: number) {
  const a = Math.abs(pa);
  if (a >= 1e9) return `${trim((pa / 1e9).toFixed(2))} GPa`;
  if (a >= 1e6) return `${trim((pa / 1e6).toFixed(2))} MPa`;
  if (a >= 1e3) return `${trim((pa / 1e3).toFixed(1))} kPa`;
  return `${trim(pa.toFixed(1))} Pa`;
}

const AU_M = 1.495978707e11, LY_M = 9.4607304725808e15, PC_M = 3.0856775814913673e16;
/** Distance given in metres: m, km, AU, light years, parsecs, kpc, Mpc. */
export function distance(m: number) {
  const a = Math.abs(m);
  if (a < 1000) return `${trim(m.toFixed(0))} m`;
  if (a < 0.01 * AU_M) return `${num(m / 1000)} km`;
  if (a < 0.05 * LY_M) return `${trim((m / AU_M).toFixed(a / AU_M < 10 ? 2 : 1))} AU`;
  if (a < 1000 * PC_M) return `${trim((m / LY_M).toFixed(m / LY_M < 10 ? 2 : 1))} ly`;
  if (a < 1e6 * PC_M) return `${trim((m / PC_M / 1e3).toFixed(1))} kpc`;
  return `${num(m / PC_M / 1e6)} Mpc`;
}

export function power(w: number) {
  const units = ["W", "kW", "MW", "GW", "TW", "PW", "EW", "ZW", "YW"];
  let v = w, i = 0;
  while (Math.abs(v) >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  if (Math.abs(v) >= 1000) return `${(w).toExponential(2)} W`;
  return `${trim(v.toFixed(Math.abs(v) < 10 ? 2 : 1))} ${units[i]}`;
}

/** Real seconds as m:ss or h:mm:ss. */
export function clock(sec: number) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

/** Playtime in words: "3 h 12 min". */
export function duration(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h} h ${m} min` : m ? `${m} min` : `${Math.floor(sec)} s`;
}

export function year(y: number, style = settings.dateStyle) {
  const n = Math.floor(y).toLocaleString("en-US");
  return style === "ce" ? `Year ${n} of the colony` : `Year ${n}`;
}

export function when(ms: number) {
  const d = new Date(ms);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) + " " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

/** "a" or "an" before a word, by its first letter */
export function aAn(word: string) { return /^[aeiou]/i.test(word) ? "an" : "a"; }
