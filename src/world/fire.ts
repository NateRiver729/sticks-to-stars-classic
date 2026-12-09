// 2026-12-08 restart, plan item #6: fire and the campfire.
//
// The first thing people make. A ring of stones and a stack of kindling by the pile, then a hand drill: a straight
// stick spun between the palms on a soft hearth board until the dust smoulders. Skilled people get an ember in a
// minute or two of hard drilling; with rests, a fresh drill and tinder to find and dry, a try takes half an hour,
// and damp wood, rain and wind make it fail (Hough, "Fire by friction", Smithsonian Report 1890; Mithen,
// "After the Ice", 2003). A small cooking or warming fire burns about 1–2 kg of wood an hour (FAO, "Wood fuel
// surveys", 1983, about 1.5 kg/h for an open three-stone fire); banked under its ash it holds embers on a few
// hundred grams an hour. Its light lets people see the ground to about 30 m.
import type { Weather } from "../core/calendar";

/** what the first campfire takes from the pile: stones for the ring, sticks for kindling and the first fuel */
export const FIRE_COST = { sticks: 30, stones: 12 };
/** sticks that go up in the lighting; the rest of the cost is the first fuel */
export const KINDLING = 10;
/** an armful of 20 sticks is about 8 kg (gather.ts): one stick is about 0.4 kg */
export const STICK_KG = 0.4;
/** game minutes to lay the ring and stack the kindling */
export const LAY_MIN = 30;
/** game minutes one try with the hand drill takes */
export const DRILL_MIN: [number, number] = [20, 40];
/** kg of wood an hour: burning (evenings, nights, cold days) and banked under ash (warm days) */
export const BURN_KGH = 1.5, BANK_KGH = 0.4;
/** below this air temperature the fire is kept burning by day too, °C */
export const COLD_DAY_C = 5;
/** hours embers stay hot enough to blow back into flame with fresh sticks; after that it must be drilled again */
export const EMBER_H = 1.5;
/** how far the firelight reaches: about 30 m (3 tiles of 10 m) */
export const LIGHT_TILES = 3;
/** how far from the starting spot the fire can go, tiles (60 m) */
export const PLACE_TILES = 6;
/** a free person tops the fire up when it has less than this many hours of wood left */
export const FEED_BELOW_H = 1;
/** most sticks one person puts on at a time (an armful) */
export const FEED_STICKS = 10;
/** sleeping near the fire: within this many tiles */
export const WARM_TILES = 4;
/** below this night air temperature, sleeping without a fire leaves people stiff, °C */
export const STIFF_C = 10;
/** at its worst (−15 °C or colder), stiffness slows people by this share */
export const STIFF_SLOW = 0.35;
/** hours of moving about that work off stiffness; a few minutes by a burning fire does it much faster */
export const STIFF_WEAR_H = 4, STIFF_FIRE_MIN = 20;

export type FireStage = "lay" | "cold" | "lit" | "embers";
export interface FireState {
  /** the campfire building */
  uid: number;
  stage: FireStage;
  /** minutes of work done on the current step (laying, or this drill try) */
  work: number;
  /** minutes this drill try needs */
  need?: number;
  /** kg of wood on the fire */
  kg: number;
  /** hours the embers have left */
  ember: number;
  /** drill tries so far, and the first success (game minute) */
  tries: number;
  litAt?: number;
  /** sticks burnt in all, for the record and the tests */
  burnt: number;
  /** sticks taken from the pile for the fire in all, the first 30 included */
  taken?: number;
}

/** chance one drill try gets an ember, in this weather and wind (m/s) */
export function drillChance(weather: Weather, intensity: number, wind: number) {
  let p = 0.6;
  if (weather === "rain") p *= 1 - 0.6 * intensity;
  else if (weather === "storm") p *= 0.15;
  else if (weather === "snow") p *= 1 - 0.5 * intensity;
  else if (weather === "fog") p *= 0.8; // damp tinder
  if (wind > 8) p *= Math.max(0.3, 1 - (wind - 8) * 0.07); // the ember blows out before it takes
  return Math.max(0.05, p);
}

/** chance an hour that the weather puts a burning fire out (it falls back to embers) */
export function douseChance(weather: Weather, intensity: number, kg: number) {
  const small = kg < 2 ? 2 : 1; // a low fire drowns more easily than a well-fed one
  if (weather === "storm") return Math.min(0.9, 0.35 * small);
  if (weather === "rain") return Math.min(0.9, 0.1 * intensity * small);
  if (weather === "snow") return Math.min(0.9, 0.05 * intensity * small);
  return 0;
}

/** how stiff a night at this air temperature (°C) leaves someone who slept without a fire, 0..1 */
export const stiffFrom = (airC: number) => Math.max(0, Math.min(1, (STIFF_C - airC) / 25));
/** speed left after stiffness */
export const limber = (stiff: number | undefined) => 1 - STIFF_SLOW * (stiff ?? 0);
