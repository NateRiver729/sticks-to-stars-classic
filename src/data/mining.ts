// Deep mining: shafts sunk below the worked-out surface, timbering, water, bad air and firedamp.
// Rates follow pre-industrial and early industrial practice: Agricola, De Re Metallica (1556,
// Hoover translation 1912); Hollister-Short on mine drainage; Galloway, Annals of Coal Mining (1898).
// - A hand-sunk shaft goes down about half a metre to a metre a day with a small crew.
// - Shaft and gallery timbering takes roughly a tonne of timber per few metres.
// - A horse gin lifts on the order of 30–60 m³ of water a day; a Newcomen engine (1712) about
//   ten times that; a man bailing with buckets a couple of cubic metres.
// - Firedamp (methane) explodes at 5–15% in air. Ventilation furnaces (from the 1600s) and the
//   Davy and Stephenson safety lamps (1815) made deep coal mining survivable.
export const MINING = {
  /** worker-minutes to sink a shaft one metre */
  sinkWork: 900,
  /** wood to timber one metre of shaft and its galleries */
  timberPerM: 4,
  /** the first level is this deep: below the old surface workings */
  firstLevel: 10,
  /** ore taken out per metre of new depth once working: the mine deepens as it's worked */
  orePerM: 40,
  /** the deep reserve under a deposit, as a multiple of what the surface held */
  reserveMult: 5,
  /** m³ of water a day per metre below the water table, per 1000 L/day the rock gives a well */
  inflowPerM: 0.12,
  /** the mine floods (work stops) above this much water in the sump, m³ */
  floodAt: 25,
  /** m³ a day: one miner bailing with buckets; a horse gin (engines and wheels lift by their power, see data/power.ts) */
  bail: 3,
  gin: 45,
  /** below this depth the air goes bad without ventilation shafts */
  badAir: 40,
  /** chance per day of a firedamp explosion in a coal mine, per 100 m of depth, unventilated, with open flames */
  firedamp: 0.01,
};

/** Which resource each deposit gives from a shaft. */
export const SHAFT_DEPOSITS = ["ore", "coppervein", "galena", "tinlode", "coal"];
