// v0.107: space stations. A crew in orbit lives on what the rockets bring up. Each person uses about 0.84 kg of
// oxygen, 1.8 kg of packaged food and 3.5 kg of drinking and food water a day (NASA's ISS planning figures, BVAD,
// NASA/TP-2015-218570). Recycling cuts the water bill: Skylab and Mir's first years recycled almost nothing; the ISS
// Water Recovery System (2008) gets back about 90% of urine and condensate, 98% since 2023. Plants grown aboard give
// some food and oxygen back. A cargo ship (Progress, about 2.4 tonnes) brings water, food and air, and fires its
// engine to boost the station, which at 400 km sinks a couple of kilometres a month and lasts about a year unboosted.
// Science: the ISS crews put in about 35 research hours a week each; more lab modules mean more of it.
// v0.118: air from water. Oxygen can come up in high-pressure tanks, or be made aboard by splitting water: 9 kg of
// water gives 8 kg of oxygen and 1 of hydrogen (Mir's Elektron, 1987; the ISS's Elektron-VM, 2000, and US Oxygen
// Generation System, 2007). Splitting shipped water saves nothing; it pays when the water is the crew's own, wrung
// back out of the cabin air (Mir's SRV-K condensate recovery, 1986) and the metabolic water the body makes burning
// its food (about 0.35 kg a day, BVAD). The Sabatier reactor (ISS, 2010) joins the hydrogen to the crew's breathed-out
// CO2 to make water and methane (CO2 + 4H2 -> CH4 + 2H2O), which gets back about half the water that went to oxygen.
import { orbitLife } from "./orbit";

/** daily use per crew member, kg */
export const PER_DAY = { o2: 0.84, food: 1.8, water: 3.5 };
/** kg of consumables a station starts with, and that a cargo ship brings */
export const CORE_STORE = 1000;
export const CARGO_KG = 2400;
/** the station's orbit, km */
export const STATION_ALT = 400;
/** a crew comes home after this many days aboard (an ISS expedition is about six months) */
export const TOUR_DAYS = 180;
/** an orbit at 400 km takes about 92 minutes */
export const ORBIT_MIN = 92;
/** most modules a station can be built up to (the ISS has 16 pressurised modules) */
export const MAX_MODULES = 16;
/** knowledge a crew member earns a day aboard, before extra labs */
export const SCIENCE_DAY = 6;

export interface Station { modules: number; crew: { name: string; t: number; /** v0.115: % of hip bone mineral lost aboard */ bone?: number }[]; kg: number; life: number; since: number; days?: number; /** v0.114: the crew is in the storm shelter until this game minute */ shelterUntil?: number }

/** kg of supplies one person uses a day, with what the colony knows about recycling */
export function useKg(has: (t: string) => boolean) {
  const rec = recovered(has);
  const water = PER_DAY.water * (1 - rec);
  const grown = has("bioregenerative") ? 0.25 : 0;
  return o2Kg(has, PER_DAY.o2 * (1 - 2 * grown), rec) + PER_DAY.food * (1 - grown) + water;
}
/** share of the crew's water the station gets back */
export const recovered = (has: (t: string) => boolean) => (has("closed_loop_water") ? 0.9 : has("life_support") || has("water_recovery") ? 0.5 : 0);
/** kg of water per kg of oxygen split from it, metabolic water a person makes a day, and the share the Sabatier returns */
export const O2_WATER = 9 / 8, METABOLIC_WATER = 0.35, SABATIER_BACK = 0.5;
/** kg a day brought up for a person's oxygen: tanks, or water split aboard (whichever is lighter) */
export function o2Kg(has: (t: string) => boolean, need = PER_DAY.o2, rec = recovered(has)) {
  if (!has("electrolysis_oxygen")) return need;
  const split = need * O2_WATER * (has("sabatier") ? 1 - SABATIER_BACK : 1) - METABOLIC_WATER * rec;
  return Math.min(need, Math.max(0, split));
}
/** where the station's air comes from, for the panel */
export function airSource(has: (t: string) => boolean) {
  if (!has("electrolysis_oxygen") || o2Kg(has) >= PER_DAY.o2) return "oxygen tanks from the ground";
  return has("sabatier") ? "split from recycled water, with the Sabatier turning breath back into water" : "split from recycled water";
}
/** how many people the station holds: a core for three, and more room with each module, up to seven */
export const berths = (modules: number) => Math.min(7, 2 + modules);
/** knowledge a day for the whole crew */
export const scienceDay = (s: Station) => s.crew.length * SCIENCE_DAY * (1 + 0.15 * (s.modules - 1));
/** years of orbit left after a full boost */
export const boostLife = () => orbitLife(STATION_ALT);
