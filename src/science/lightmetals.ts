// Light metals and engineering ceramics: aluminium, titanium and alumina.
// - Bayer process (1888): bauxite is digested in hot caustic soda; aluminium hydroxide is precipitated
//   and calcined at about 1,100 °C to alumina, Al2O3. Caustic soda lost with the red mud is about
//   80 kg a tonne of alumina; steam and calcining take about 10 GJ a tonne (IAI, 2018 average ~11 GJ).
//   Bauxite is a laterite: tropical and karst deposits carry about 45–55% recoverable alumina
//   (Bárdossy & Aleva, Lateritic Bauxites, 1990). Elsewhere only siliceous, low-grade ore is found.
// - Hall–Héroult cell (1886): alumina dissolved in molten cryolite at about 960 °C is split by a
//   direct current. Al2O3 + 3/2 C -> 2 Al + 3/2 CO2. Stoichiometry needs 1.89 kg of alumina a kg; real
//   pot lines use about 1.93, and 0.42–0.45 kg of baked carbon anode. Energy: about 20 kWh a kg in the
//   1940s, 13–15 kWh today (Grjotheim & Kvande, Introduction to Aluminium Electrolysis, 1993).
// - Kroll process (1940; Albany, 1948): rutile and ilmenite from heavy beach sands are chlorinated
//   with coke, TiO2 + 2 Cl2 + 2 C -> TiCl4 + 2 CO; the TiCl4 is reduced with molten magnesium at
//   about 850 °C under argon, TiCl4 + 2 Mg -> Ti + 2 MgCl2, and the MgCl2 is electrolysed back to
//   magnesium and chlorine. Batch work, roughly 40–50 kWh a kg of sponge counting the electrolysis
//   (Habashi, Handbook of Extractive Metallurgy, 1997). Heavy-mineral sands run a few percent TiO2.
// - Alumina ceramics: 90%+ alumina brick stands about 1,800 °C (alumina melts at 2,072 °C), well
//   above fireclay brick's 1,600 °C, and resists slag far longer (Schacht, Refractories Handbook, 2004).

/** kg of each element in a kg of the compound */
export const AL_IN_ALUMINA = (2 * 26.982) / (2 * 26.982 + 3 * 15.999); // 0.529
export const TI_IN_RUTILE = 47.867 / (47.867 + 2 * 15.999); // 0.599

/** Hall–Héroult: kg of alumina and carbon anode per kg of aluminium, and kWh per kg */
export const HALL = { alumina: 1.93, anode: 0.45, kWh: 15, tempC: 960 };
/** Bayer: recovery of the bauxite's alumina, kg caustic soda and kg coal per kg alumina */
export const BAYER = { recovery: 0.9, caustic: 0.08, coal: 0.35 };
/** Kroll: TiO2 in heavy-mineral sand, share recovered, kg chlorine lost and kWh per kg titanium */
export const KROLL = { tio2: 0.05, recovery: 0.83, chlorineLoss: 0.25, kWh: 45, tempC: 850 };

/** the bauxite grade the alumina works recipe is written for */
export const BAUXITE_REF = 0.5;

/** recoverable alumina in the bauxite dug here, by climate (Köppen code) */
export function bauxiteGrade(koppen: string) {
  if (koppen.startsWith("A")) return 0.5; // tropical laterite
  if (koppen.startsWith("Cs")) return 0.48; // Mediterranean karst bauxite (Les Baux, Parnassus)
  if (koppen.startsWith("Cw")) return 0.45; // highland and monsoon laterite
  return 0.3; // siliceous low-grade ore
}

/** kg of aluminium from a kg of alumina at best, and what a pot line really gets */
export function aluminiumFromAlumina(kg: number) { return kg * AL_IN_ALUMINA; }

/** Engineering metals compared (room temperature): density kg/m³, yield strength MPa, melting point °C */
export interface MetalProps { name: string; density: number; yieldMPa: number; meltC: number; note: string }
export const METALS: MetalProps[] = [
  { name: "Wrought iron", density: 7700, yieldMPa: 190, meltC: 1538, note: "Bloomery and puddled iron, threaded with slag." },
  { name: "Mild steel", density: 7850, yieldMPa: 250, meltC: 1510, note: "0.2% carbon." },
  { name: "Pure aluminium", density: 2700, yieldMPa: 30, meltC: 660, note: "Soft: good for wire and foil, not for frames." },
  { name: "Duralumin (2017)", density: 2790, yieldMPa: 275, meltC: 640, note: "Wilm's age-hardened aluminium–copper alloy (1906): as strong as mild steel at a third of the weight." },
  { name: "Titanium (Ti-6Al-4V)", density: 4430, yieldMPa: 880, meltC: 1650, note: "The aerospace alloy: steel's strength at 56% of the weight, and it shrugs off seawater and chlorine." },
];
/** strength for weight, kN·m/kg */
export function specificStrength(m: MetalProps) { return m.yieldMPa / m.density * 1000; }
