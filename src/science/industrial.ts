// Heavy chemicals: chlorine and caustic soda from salt by electrolysis, ammonia from the air by
// Haber–Bosch, nitric acid by Ostwald, and the nitrogen fertilizers made from them.
// Cell energy: mercury cells about 3,300 kWh, diaphragm 2,900 and membrane cells 2,400 kWh per tonne
// of chlorine (O'Brien, Bommaraju & Hine, Handbook of Chlor-Alkali Technology, 2005).
// Ammonia: 28–30 GJ of natural gas per tonne in a modern reforming plant, 40–50 GJ from coal
// (Appl, Ammonia: Principles and Industrial Practice, 1999). Haber–Bosch loops run at 150–300 bar
// and 400–500 °C over an iron catalyst, converting 15–25% of the gas on each pass.
import { molarMass } from "./chem";

/** kWh of electricity per tonne of chlorine, by cell */
export const CELL_KWH = { mercury: 3300, membrane: 2400 };
/** mass of products per kg of salt, from 2 NaCl + 2 H2O -> Cl2 + 2 NaOH + H2 */
export function chlorAlkali(saltKg: number) {
  const mol = saltKg / molarMass("NaCl");
  return { chlorine: (mol / 2) * molarMass("Cl2"), caustic: mol * molarMass("NaOH"), hydrogen: (mol / 2) * molarMass("H2") };
}
/** the Haber–Bosch loop as built: pressure, temperature, and how much of the gas reacts each pass */
export const HABER = { bar: 200, C: 450, passes: 5 };
/** GJ of feedstock per tonne of ammonia */
export const AMMONIA_GJ = { gas: 29, coal: 45 };
/** kg of nitrogen in each kg of fertilizer: ammonium sulfate (NH4)2SO4 and ammonium nitrate NH4NO3 */
export const N_SHARE: Record<string, number> = {
  fertilizer: (2 * 14.007) / molarMass("(NH4)2SO4"),
  nitrate: (2 * 14.007) / molarMass("NH4NO3"),
};
/** order fertilizers are spread in: the strongest first */
export const FERTILIZERS = ["nitrate", "fertilizer"] as const;
/** kg of a fertilizer to put this many kg of nitrogen on the ground */
export function fertilizerKg(kgN: number, res: keyof typeof N_SHARE | string) { return kgN / (N_SHARE[res] ?? 1); }
