// v0.88: coal smoke and smog. Every kilogram of coal burnt in a grate gives off soot and tar from its volatile
// matter and sulfur dioxide from its sulfur. Over a town the smoke mixes into the air below the "lid" of the
// boundary layer and blows away with the wind: concentration ≈ emission ÷ (wind × mixing height × town width),
// the box model (Hanna, Briggs and Hosker, Handbook on Atmospheric Diffusion, 1982). On a calm winter night the
// ground cools, a temperature inversion forms a few hundred metres up or less, and the smoke has nowhere to go.
// London, 5–9 December 1952: fog and calm under an inversion; smoke reached 4,460 µg/m³ and SO2 3,830 µg/m³ at
// County Hall, and about 4,000 more people died than usual that week, most of bronchitis and pneumonia
// (Ministry of Health report no. 95, 1954; Bell and Davis, Environ Health Perspect 2001). The WHO's guide today
// is 45 µg/m³ of fine particles and 40 µg/m³ of SO2 in a day (WHO Air Quality Guidelines, 2021).
// Emission factors: a hand-fired grate turns 1–4% of bituminous coal into smoke (Royal Commission on Smoke,
// Fuel Research Board, 1920s); anthracite and coke burn almost clear. Sulfur: British coals average about
// 1.6%, low-rank western coals 0.5%; each 1% sulfur gives 20 g of SO2 per kg burnt (S → SO2 doubles the mass).
// What helped: tall chimneys, which put the smoke above the lid (Glasgow's Townsend's stack, 1859, 139 m);
// furnaces that burn their own smoke with secondary air and mechanical stokers (Smoke Nuisance Abatement Act,
// 1853); smokeless zones where only coke, gas and electricity may be burnt (Clean Air Act, 1956); and washing the
// SO2 out of flue gas with lime (Battersea power station, 1931).
import { rankOf } from "./coal";

export const SMOG = {
  /** smoke, g per kg, per % of volatile matter, from a hand-fired grate */
  smokePerVolatile: 0.5,
  /** smoke from coke and charcoal, g/kg */
  cleanSmoke: { coke: 0.5, charcoal: 1 },
  /** SO2 g/kg per % sulfur */
  so2PerS: 20,
  /** share of the coal's sulfur still in the coke */
  cokeSulfur: 0.6,
  /** mixing height, m: sunny day, night, inversion */
  mixDay: 800, mixNight: 250, mixInversion: 80,
  /** the inversion forms below this wind, m/s, and this daily mean, °C */
  calm: 2, coldC: 8,
  /** smallest town, m across */
  minTown: 200,
  /** the stack carries this share of the smoke down to the street */
  tallChimney: 0.35,
  /** a furnace that burns its own smoke gives this share of the soot */
  abatement: 0.2,
  /** smokeless fuel in the houses and works */
  smokeless: 0.15,
  /** lime scrubbing takes out this share of the SO2 */
  scrubber: 0.9,
  /** bouts of bronchitis per person per day per µg/m³ of smoke and SO2 together, above the threshold */
  bronchitisRate: 0.02 / 500,
  threshold: 100,
  /** WHO daily guides, µg/m³ */
  whoSmoke: 45, whoSO2: 40,
};

/** sulfur, % by mass, by coal rank */
export const RANK_SULFUR: Record<string, number> = { lignite: 1.2, subbituminous: 0.5, bituminous: 1.6, anthracite: 0.8 };

/** grams of smoke and SO2 per kg of a fuel burnt; mj is the coal's heat (its rank) */
export function emission(fuel: string, mj: number): { smoke: number; so2: number } {
  const r = rankOf(mj), s = RANK_SULFUR[r.id] ?? 1.6;
  if (fuel === "coal") return { smoke: r.volatiles * SMOG.smokePerVolatile, so2: s * SMOG.so2PerS };
  if (fuel === "coke") return { smoke: SMOG.cleanSmoke.coke, so2: s * SMOG.cokeSulfur * SMOG.so2PerS };
  if (fuel === "charcoal") return { smoke: SMOG.cleanSmoke.charcoal, so2: 0 };
  return { smoke: 0, so2: 0 };
}

/** height of the lid the smoke mixes under, m */
export function mixingHeight(night: boolean, wind: number, meanC: number, fog: boolean) {
  if ((night || fog) && wind < SMOG.calm && meanC < SMOG.coldC) return SMOG.mixInversion;
  return night ? SMOG.mixNight : SMOG.mixDay;
}

/** ground concentration, µg/m³, from an emission rate in g/min (box model) */
export function boxConcentration(gPerMin: number, wind: number, mixM: number, townM: number) {
  return ((gPerMin / 60) * 1e6) / (Math.max(0.5, wind) * mixM * Math.max(SMOG.minTown, townM));
}

/** how bad the air is, in words */
export function airWord(smoke: number, so2: number) {
  const x = Math.max(smoke / SMOG.whoSmoke, so2 / SMOG.whoSO2);
  return x < 1 ? "clean" : x < 4 ? "hazy" : x < 20 ? "smoky" : x < 60 ? "smog" : "killing smog";
}

/** a steady 0..1 number from two integers (no dice: the same colony gets the same smog) */
export function hash01(a: number, b: number) {
  let h = Math.imul(a ^ 0x2545f491, 0x9e3779b1) ^ Math.imul(b + 0x6c8e9cf5, 0x85ebca77);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}

// Near a chimney the smoke is not yet mixed through the town: it travels downwind as a plume that widens
// with distance. Ground concentration from a stack of height H (Gaussian plume, with the ground reflecting):
// C = Q / (π u σy σz) · exp(−y²/2σy²) · exp(−H²/2σz²). The spreads σy, σz grow with distance x, fast in sunny
// turbulent air (Pasquill class D) and slowly on a still clear night (class F), from Briggs's fits for open
// country (Briggs, 1973). So a low chimney fouls the street just downwind, a tall one puts it down far away
// and thin, and on a calm night the plume stays aloft in a thin flat ribbon ("fanning").
/** chimney height by building, m (beehive coke ovens vent at the oven mouth) */
export const STACK_H: Record<string, number> = { steamengine: 18, powerstation: 60, blastfurnace: 30, steelmill: 40, cokeoven: 3, gasworks: 20, furnace: 8, kiln: 6, clamp: 2, chemworks: 25, limekiln: 6, workshop: 8, glassworks: 15, refinery: 30 };
export const TALL_STACK_M = 100;
/** Briggs rural σy, σz (m) at x m downwind; stable = class F, else class D */
export function plumeSpread(x: number, stable: boolean) {
  return stable
    ? { y: 0.04 * x / Math.sqrt(1 + 0.0001 * x), z: 0.016 * x / (1 + 0.0003 * x) }
    : { y: 0.08 * x / Math.sqrt(1 + 0.0001 * x), z: 0.06 * x / Math.sqrt(1 + 0.0015 * x) };
}
/** ground concentration, µg/m³, from a stack emitting g/min, at x m downwind and y m to the side */
export function plumeAt(gPerMin: number, x: number, y: number, h: number, wind: number, stable: boolean) {
  if (x <= 0) return 0;
  const s = plumeSpread(Math.max(20, x), stable), u = Math.max(0.5, wind);
  return ((gPerMin / 60) * 1e6) / (Math.PI * u * s.y * s.z) * Math.exp(-(y * y) / (2 * s.y * s.y)) * Math.exp(-(h * h) / (2 * s.z * s.z));
}
/** where the wind blows toward, radians (0 = east, π/2 = south on the map): the westerlies in the middle
 *  latitudes, the trade winds from the east in the tropics and polar easterlies near the poles, swinging
 *  with each day's weather */
export function windToward(lat: number, day: number) {
  const a = Math.abs(lat);
  const base = a < 30 ? Math.PI + (lat >= 0 ? -0.4 : 0.4) : a < 60 ? (lat >= 0 ? 0.25 : -0.25) : Math.PI;
  return base + (hash01(day, Math.round(lat * 10)) - 0.5) * 2.4;
}
/** the compass point a direction (radians, 0 = east, π/2 = south on the map) points to */
export function compass(a: number) {
  const pts = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
  const i = Math.round((((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4)) % 8;
  return pts[i];
}
