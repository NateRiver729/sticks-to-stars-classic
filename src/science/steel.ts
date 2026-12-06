// The iron–carbon system: which phases are stable at each carbon content and temperature, what
// each kind of iron is called, and what quenching and tempering do to its hardness.
// Phase boundaries from the metastable Fe–Fe3C diagram (ASM Handbook vol. 3, Alloy Phase Diagrams,
// 1992): eutectoid 0.76% C at 727 °C, eutectic 4.30% C at 1,147 °C, maximum solubility of carbon in
// austenite 2.14%, pure iron melts at 1,538 °C and turns to austenite at 912 °C.
// Hardness of fresh martensite against carbon follows Krauss, Steels: Processing, Structure and
// Performance (2005): about 38 HRC at 0.1% C, 56 at 0.4% and 65 by 0.6% C, then flat.

export const A1 = 727, EUTECTOID = 0.76, EUTECTIC = 4.3, EUTECTIC_T = 1147, C_MAX_AUSTENITE = 2.14, FE_MELT = 1538, A3_PURE = 912, CEMENTITE_C = 6.67;

/** upper critical line: austenite starts to form ferrite below this (0–0.76% C) */
export function a3(c: number) { return A3_PURE - ((A3_PURE - A1) * Math.min(c, EUTECTOID)) / EUTECTOID; }
/** cementite starts to come out of austenite below this (0.76–2.14% C) */
export function acm(c: number) { return A1 + ((EUTECTIC_T - A1) * (Math.max(c, EUTECTOID) - EUTECTOID)) / (C_MAX_AUSTENITE - EUTECTOID); }
/** liquidus: fully molten above this */
export function liquidus(c: number) {
  if (c <= EUTECTIC) return FE_MELT - ((FE_MELT - EUTECTIC_T) * c) / EUTECTIC;
  return EUTECTIC_T + ((1252 - EUTECTIC_T) * (c - EUTECTIC)) / (CEMENTITE_C - EUTECTIC);
}
/** solidus: starts to melt above this */
export function solidus(c: number) {
  if (c <= C_MAX_AUSTENITE) return FE_MELT - ((FE_MELT - EUTECTIC_T) * c) / C_MAX_AUSTENITE;
  return EUTECTIC_T;
}

export type Phase = "liquid" | "liquid + austenite" | "liquid + cementite" | "austenite" | "ferrite + austenite" | "austenite + cementite" | "ferrite + pearlite" | "pearlite" | "pearlite + cementite" | "ledeburite";
/** What a slowly cooled iron–carbon alloy is made of at this carbon (% by mass) and temperature (°C). */
export function phaseAt(c: number, t: number): Phase {
  if (t >= liquidus(c)) return "liquid";
  if (t >= solidus(c)) return c <= EUTECTIC ? "liquid + austenite" : "liquid + cementite";
  if (c > C_MAX_AUSTENITE) return "ledeburite";
  if (t >= A1) {
    if (c < EUTECTOID) return t >= a3(c) ? "austenite" : "ferrite + austenite";
    return t >= acm(c) ? "austenite" : "austenite + cementite";
  }
  if (Math.abs(c - EUTECTOID) < 0.02) return "pearlite";
  return c < EUTECTOID ? "ferrite + pearlite" : "pearlite + cementite";
}

/** what people call iron with this much carbon */
export function ironName(c: number) {
  if (c < 0.08) return "wrought iron";
  if (c < 0.3) return "mild steel";
  if (c < 0.6) return "medium-carbon steel";
  if (c < C_MAX_AUSTENITE) return "high-carbon (tool) steel";
  return "cast iron";
}
/** carbon content of each iron product, % */
export const CARBON: Record<string, number> = { metal: 0.05, steel: 0.4, pigiron: 4.0 };

/** Rockwell C hardness straight after quenching from austenite (fresh martensite) */
export function quenchHardness(c: number) { return Math.min(66, 20 + 58 * Math.sqrt(Math.max(0, Math.min(c, 0.8)))); }
/** Hardness after tempering at this temperature for an hour: tougher, softer (Hollomon–Jaffe, simplified) */
export function temperedHardness(c: number, temperC: number) {
  const h = quenchHardness(c);
  if (temperC <= 150) return h;
  return Math.max(10, h - (h - 10) * Math.min(1, (temperC - 150) / 550));
}
/** Slowly cooled (annealed) hardness, roughly: ferrite is soft, pearlite harder */
export function annealedHardness(c: number) { return Math.min(30, 5 + 25 * Math.min(1, c / EUTECTOID)); }

// v0.92: phosphorus. Almost all the phosphorus in iron ore goes into the pig iron: the blast furnace cannot take
// it out. Above about 0.1% P steel is "cold short", brittle when cold. Bessemer's acid (silica-lined) converter
// and the acid open hearth leave it all in, so for twenty years only low-phosphorus "Bessemer ores" (Cumbrian and
// Spanish hematite, Lake Superior) made steel, while Lorraine's minette, Cleveland ironstone and the Swedish
// Kiruna magnetite did not. Thomas and Gilchrist (1878) lined the converter with burnt dolomite and added lime:
// the phosphorus goes into a basic slag of 15–20% P2O5, ground into "Thomas meal", the first cheap phosphate
// fertilizer. Puddling (oxidising iron in a slag bath) and the basic oxygen process also take it out.
// Typical phosphorus in ore: Lake Superior hematite 0.03–0.08%; Kiruna magnetite 0.5–2%; minette (goethite)
// 0.5–1.8%; Cleveland and other clay ironstones (siderite) 0.4–0.8% (Gale, Iron and Steel, 1969;
// Birch, The Economic History of the British Iron and Steel Industry, 1967).
/** % P in each iron ore mineral */
export const ORE_P: Record<string, number> = { hematite: 0.05, magnetite: 0.4, goethite: 1.0, siderite: 0.6 };
/** above this % P steel is cold short */
export const COLD_SHORT_P = 0.1;
/** % P in the pig iron from an ore of this % P and iron fraction (P all goes into the iron, about 94% of the pig) */
export const pigP = (oreP: number, fe: number) => Math.min(3, (oreP / Math.max(0.2, fe)) * 0.94);
/** share of an acid process's steel good enough to use, from the pig's % P */
export const acidYield = (p: number) => (p <= COLD_SHORT_P ? 1 : Math.max(0.15, COLD_SHORT_P / p));
/** Thomas meal per kg of pig iron blown, from its % P: the slag is about 18% P2O5 and P2O5 is 43.6% P */
export const THOMAS_P2O5 = 0.18;
export const thomasMeal = (p: number) => (p / 100) / (THOMAS_P2O5 * 0.436);
/** kg of phosphorus in a kg of Thomas meal */
export const MEAL_P = THOMAS_P2O5 * 0.436;
