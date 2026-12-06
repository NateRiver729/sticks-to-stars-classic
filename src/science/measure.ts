// What your people can actually measure. Before the balance scale, masses are guesses; before the
// thermometer, temperatures are words; before fire assay, ore grades are a look and a feel.
import type { Game } from "../game/game";
import type { ResourceId } from "../data/types";
import { mass, num, temp } from "../core/format";
import { settings } from "../core/settings";
import { MATERIAL } from "./materials";

const LB = 0.45359237;

/** One significant figure, for guesses. */
function rough(v: number) {
  if (v <= 0) return "0";
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return num(Math.round(v / p) * p);
}

export function massText(g: Game | null, kg: number) {
  const exact = !g || g.has("balance_scale");
  if (settings.unitSystem === "imperial") {
    const lb = kg / LB;
    const s = lb >= 4000 ? `${exact ? num(lb / 2000) : rough(lb / 2000)} tons` : `${exact ? num(lb) : rough(lb)} lb`;
    return exact ? s : `about ${s}`;
  }
  if (exact) return mass(kg);
  return `about ${kg >= 1000 ? `${rough(kg / 1000)} t` : kg >= 1 ? `${rough(kg)} kg` : `${rough(kg * 1000)} g`}`;
}

const WORDS: [number, string][] = [[-20, "Bitterly cold"], [-5, "Freezing"], [5, "Cold"], [12, "Cool"], [20, "Mild"], [27, "Warm"], [35, "Hot"], [Infinity, "Scorching"]];
export function feelsLike(c: number) { return WORDS.find(([t]) => c < t)![1]; }
export function tempText(g: Game | null, kelvin: number) {
  if (!g || g.has("thermometer")) return temp(kelvin);
  return feelsLike(kelvin - 273.15);
}

/** A stock amount as the player has chosen to see it: a count, or a real mass. */
export function amountText(g: Game | null, res: ResourceId, n: number) {
  const m = MATERIAL[res];
  if (settings.amounts === "mass" && m && m.kgPerUnit > 0) return massText(g, n * m.kgPerUnit);
  return num(n);
}
export function realMass(res: ResourceId, n: number) { return (MATERIAL[res]?.kgPerUnit ?? 0) * n; }

/** Percent of a metal in an ore sample, if fire assay is known. */
export function gradeText(g: Game | null, pct: number) {
  if (g && g.has("fire_assay")) return `${pct.toFixed(1)}%`;
  return pct > 50 ? "looks rich" : pct > 25 ? "looks fair" : "looks poor";
}
