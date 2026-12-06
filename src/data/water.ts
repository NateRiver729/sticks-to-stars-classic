// Water: what a hand-dug well gives in each kind of rock, how much the soil holds for crops,
// and how often people fall sick from dirty water.
// Well depths and yields: Driscoll, Groundwater and Wells (2nd ed., 1986); British Geological Survey,
// "Groundwater in hard rock" and aquifer properties manual (Allen et al., 1997): unconsolidated sand
// and gravel and karst limestone are the best aquifers, crystalline rock the poorest.
// Soil water: available water capacity of the root zone, FAO Irrigation and Drainage Paper 56 (Allen
// et al., 1998); water use: about 0.15 mm a day per °C (a simplified Hargreaves estimate) for a crop
// in full growth. People: WHO, Guidelines for Drinking-water Quality (4th ed., 2017): 20 L per person
// a day covers drinking, cooking and basic washing.
import type { Rock } from "../science/rocks";

export interface Aquifer {
  /** depth to the water table, m */
  depth: number;
  /** a hand-dug well's steady yield, litres a day */
  yield: number;
  /** soil water the root zone can hold for plants, mm */
  awc: number;
  note: string;
}
export const AQUIFER: Record<string, Aquifer> = {
  alluvium: { depth: 4, yield: 6000, awc: 150, note: "River sand and gravel: water a few metres down, and plenty of it." },
  sandstone: { depth: 15, yield: 3500, awc: 60, note: "Porous rock that holds water like a sponge." },
  limestone: { depth: 25, yield: 4000, awc: 90, note: "Water runs through cracks widened by solution: deep, but generous when you hit a fissure." },
  marble: { depth: 20, yield: 2000, awc: 80, note: "Cracked marble holds some water in its joints." },
  basalt: { depth: 18, yield: 2000, awc: 110, note: "Water moves along cooling cracks between old lava flows." },
  shale: { depth: 12, yield: 700, awc: 120, note: "Tight mudrock: water seeps in slowly." },
  slate: { depth: 14, yield: 600, awc: 100, note: "Water only in fractures." },
  granite: { depth: 15, yield: 600, awc: 70, note: "Solid crystalline rock: only the weathered top and its cracks hold water." },
  gneiss: { depth: 15, yield: 600, awc: 80, note: "Crystalline rock with water only in fractures." },
};
export const aquiferOf = (r: Rock) => AQUIFER[r.id] ?? AQUIFER.shale;

/** v0.83: a gravity aqueduct from a hillside spring. A spring drains a whole hillside, so it gives many times what a
 * well in the same rock does: karst limestone springs the most (the Fontaine d'Eure fed Nîmes 35,000 m³ a day),
 * crystalline rock the least. The channel's flow follows Manning's equation for a masonry conduit (n = 0.015);
 * Roman channels were about 0.6 m wide, ran half full, and fell gently (Hodge, Roman Aqueducts and Water Supply,
 * 2nd ed., 2002; Chanson, Hydraulics of Roman aqueducts, 2002). Unlined channels lost about a quarter to leaks;
 * opus signinum, lime mortar with crushed tile, sealed them. */
export const AQUEDUCT = {
  /** tiles the channel can reach to find a hill spring */
  range: 40,
  /** a spring gives this many times a well's yield in the same rock */
  springMult: 40,
  /** how far the spring sits above the town, m */
  drop: 15,
  /** channel width and water depth, m, and Manning roughness */
  width: 0.6, depth: 0.3, n: 0.015,
  /** the channel winds along the contours: this much longer than the straight line */
  wind: 1.4,
  /** share lost to leaks, unlined and with lime mortar */
  leak: 0.25, leakLined: 0.08,
};
/** Manning's equation: m³ a second down an open rectangular channel of this slope */
export function channelFlow(width: number, depth: number, n: number, slope: number) {
  const a = width * depth, r = a / (width + 2 * depth);
  return a * (1 / n) * Math.pow(r, 2 / 3) * Math.sqrt(Math.max(0, slope));
}
/** litres one person needs a day, drinking, cooking and washing */
export const WATER_PER_PERSON = 20;
/** Bouts of dysentery per person per day drinking untreated surface water in a small settlement,
 * before crowding and heat (a few episodes a person a year: WHO diarrhoeal disease estimates). */
export const SICK_RATE = 0.004;
/** how long a bout lasts, game minutes, and the health it costs a day */
export const SICK_MIN = 3 * 1440, SICK_SPAN = 3 * 1440, SICK_HURT_PER_DAY = 7;
/** fields this close to a river or lake can be watered by ditches */
export const DITCH_RANGE = 10;
