// Real crops for the first farms, and what the soil under them gives.
// Base temperatures, growing degree-days and frost limits: FAO Ecocrop; Miller et al., "Using growing
// degree days to predict plant stages" (Montana State Univ. MT200103, 2001). Pre-modern yields: Reynolds,
// Butser Ancient Farm experiments (emmer and spelt 1.5–2.5 t/ha); Campbell, English Seigniorial
// Agriculture 1250–1450 (2000): wheat 0.7–1.1 t/ha, barley 0.9–1.3, peas 0.6–0.9. Food values: USDA
// FoodData Central (emmer/farro, pearled barley, whole rye, dry split peas). Nutrients taken off in
// the grain: IPNI "Nutrient removal by crops" (N, P and K in kg per tonne of grain, as elements).
import type { ResourceId } from "./types";

export interface Crop {
  id: string;
  name: string;
  /** what the harvest goes into */
  res: ResourceId;
  requires: string;
  /** growth stops below this daily mean, °C */
  baseC: number;
  /** degree-days above base from sowing to ripe grain */
  gdd: number;
  /** a hard frost below this (°C, air) kills the young crop */
  killC: number;
  /** sow only once the daily mean is at least this warm, °C */
  sowC: number;
  /** good pre-modern harvest on good soil, tonnes per hectare */
  yield: number;
  /** seed sown per hectare, kg */
  seed: number;
  /** nutrients the crop needs for a full harvest, kg per hectare */
  need: { n: number; p: number; k: number };
  /** nutrients carried off in a tonne of grain, kg */
  removal: { n: number; p: number; k: number };
  /** nitrogen the crop leaves behind, kg/ha (peas and beans fix it from the air) */
  fixes?: number;
  /** soil pH it grows well in */
  ph: [number, number];
  kcalPerKg: number;
  proteinPct: number;
  facts: string;
  /** where it was first domesticated: farmers here know it from the start; elsewhere it comes with Crops and herds from afar */
  native?: string[];
  /** salt tolerance (Maas–Hoffman): yield falls `salt[1]`% per dS/m of soil salinity above `salt[0]` dS/m */
  salt: [number, number];
  /** roots and tubers: kg of stored grain-equivalent per kg dug (by food energy against 3,400 kcal/kg grain) */
  store?: number;
}

export const CROPS: Crop[] = [
  { id: "emmer", name: "Emmer wheat", res: "grain", requires: "farming", baseC: 0, gdd: 1750, killC: -12, sowC: 6, yield: 1.4, seed: 150, need: { n: 70, p: 12, k: 45 }, removal: { n: 23, p: 3.9, k: 4.6 }, salt: [6.0, 7.1], ph: [6.0, 7.5], kcalPerKg: 3380, proteinPct: 14.7, facts: "One of the first crops ever farmed, about 10,500 years ago in the Fertile Crescent. A hulled wheat: the husk has to be pounded off before it can be ground.", native: ["aegean", "nile", "thames", "taiga"] },
  { id: "barley", name: "Barley", res: "grain", requires: "farming", baseC: 0, gdd: 1450, killC: -9, sowC: 5, yield: 1.5, seed: 140, need: { n: 60, p: 11, k: 45 }, removal: { n: 18, p: 3.5, k: 5 }, salt: [8.0, 5.0], ph: [6.0, 8.3], kcalPerKg: 3540, proteinPct: 12.5, facts: "Ripens faster than wheat and copes with poor, salty or chalky ground. The first beer was barley.", native: ["aegean", "nile", "thames", "taiga", "kyoto"] },
  { id: "rye", name: "Rye", res: "grain", requires: "farming", baseC: 0, gdd: 1600, killC: -25, sowC: 4, yield: 1.1, seed: 140, need: { n: 50, p: 9, k: 40 }, removal: { n: 19, p: 3.5, k: 5 }, salt: [11.4, 10.8], ph: [5.0, 7.0], kcalPerKg: 3380, proteinPct: 10.3, facts: "Started as a weed in wheat fields and became a crop where wheat struggles: sour granite soils and hard winters. Grows on soils too acid for any other grain.", native: ["aegean", "nile", "thames", "taiga"] },
  { id: "pea", name: "Field peas", res: "pulses", requires: "farming", baseC: 5, gdd: 1000, killC: -5, sowC: 8, yield: 0.9, seed: 180, need: { n: 0, p: 10, k: 50 }, removal: { n: 36, p: 3.9, k: 10 }, fixes: 60, salt: [1.6, 9.6], ph: [6.0, 7.5], kcalPerKg: 3410, proteinPct: 24.5, facts: "Bacteria in nodules on the roots turn nitrogen from the air into fertiliser, so peas feed the next crop. Twice the protein of grain.", native: ["aegean", "nile", "thames", "taiga"] },
  // v0.77: the other cradles of farming. Ecocrop temperature limits; pre-modern yields from FAO subsistence figures
  // (Grigg, The Agricultural Systems of the World, 1974); food values from USDA FoodData Central.
  { id: "rice", name: "Rice", res: "grain", requires: "farming", baseC: 10, gdd: 1900, killC: -1, sowC: 13, yield: 1.5, seed: 90, need: { n: 60, p: 12, k: 50 }, removal: { n: 12, p: 2.3, k: 2.6 }, salt: [3.0, 12], ph: [5.0, 7.0], kcalPerKg: 3600, proteinPct: 7.1, facts: "Taken from wild Oryza rufipogon in the Yangtze valley about 9,000 years ago. Grows standing in water, which drowns the weeds; a paddy keeps giving for centuries.", native: ["kyoto"] },
  { id: "millet", name: "Broomcorn millet", res: "grain", requires: "farming", baseC: 10, gdd: 1000, killC: -1, sowC: 12, yield: 0.8, seed: 25, need: { n: 40, p: 8, k: 35 }, removal: { n: 18, p: 3, k: 4 }, salt: [4.0, 10], ph: [5.5, 8.0], kcalPerKg: 3780, proteinPct: 11, facts: "Farmed in northern China 10,000 years ago. Ripens in barely sixty warm days on dry loess, so it fits a short summer between frosts.", native: ["kyoto", "taiga"] },
  { id: "sorghum", name: "Sorghum", res: "grain", requires: "farming", baseC: 10, gdd: 1500, killC: -1, sowC: 15, yield: 0.9, seed: 10, need: { n: 50, p: 10, k: 40 }, removal: { n: 15, p: 3, k: 4 }, salt: [6.8, 16], ph: [5.5, 8.5], kcalPerKg: 3290, proteinPct: 10.6, facts: "Tamed on the Sudan savanna about 5,000 years ago. Waxy leaves and deep roots: it waits out a drought and grows again when the rain comes back.", native: ["rift", "nile"] },
  { id: "fingermillet", name: "Finger millet", res: "grain", requires: "farming", baseC: 10, gdd: 1300, killC: -1, sowC: 12, yield: 0.8, seed: 8, need: { n: 40, p: 8, k: 35 }, removal: { n: 16, p: 3, k: 5 }, salt: [6.0, 8], ph: [5.0, 7.5], kcalPerKg: 3360, proteinPct: 7.3, facts: "Tamed in the East African highlands about 5,000 years ago. The tiny seeds keep for ten years in a granary without weevils, which made it famine food; ground for porridge and brewed into beer.", native: ["rift"] },
  { id: "maize", name: "Maize", res: "grain", requires: "farming", baseC: 10, gdd: 1400, killC: -2, sowC: 12, yield: 1.0, seed: 20, need: { n: 70, p: 12, k: 50 }, removal: { n: 15, p: 2.7, k: 3.7 }, salt: [1.7, 12], ph: [5.5, 7.5], kcalPerKg: 3650, proteinPct: 9.4, facts: "Bred from teosinte in the Balsas valley of Mexico about 9,000 years ago: a grass with a few hard seeds made into a cob of hundreds. Grown with beans and squash, the three sisters.", native: ["plains", "andes", "amazon"] },
  { id: "bean", name: "Common beans", res: "pulses", requires: "farming", baseC: 10, gdd: 1100, killC: -1, sowC: 13, yield: 0.6, seed: 60, need: { n: 0, p: 9, k: 40 }, removal: { n: 35, p: 4.5, k: 12 }, fixes: 40, salt: [1.0, 19], ph: [6.0, 7.5], kcalPerKg: 3330, proteinPct: 22, facts: "Domesticated twice, in Mexico and in the Andes. Climb the maize stalks and fix nitrogen for them; maize and beans together make a full protein.", native: ["plains", "andes", "amazon"] },
  { id: "potato", name: "Potatoes", res: "grain", requires: "farming", baseC: 7, gdd: 1200, killC: -2, sowC: 8, yield: 6, seed: 450, need: { n: 80, p: 15, k: 120 }, removal: { n: 3.3, p: 0.6, k: 5.5 }, salt: [1.7, 12], ph: [4.8, 6.5], kcalPerKg: 770, proteinPct: 2, facts: "From the shores of Lake Titicaca, about 8,000 years ago, in thousands of kinds. Andean farmers freeze-dry them into chuño, which keeps for years. Seed is sown as tubers.", native: ["andes"], store: 0.23 },
  { id: "quinoa", name: "Quinoa", res: "grain", requires: "farming", baseC: 3, gdd: 1300, killC: -6, sowC: 6, yield: 0.8, seed: 12, need: { n: 50, p: 10, k: 40 }, removal: { n: 22, p: 4, k: 8 }, salt: [8.0, 6], ph: [6.0, 8.5], kcalPerKg: 3680, proteinPct: 14, facts: "The mother grain of the Andes, grown above 3,500 m where maize cannot ripen. Bitter saponins coat the seed and must be washed off.", native: ["andes"] },
  { id: "manioc", name: "Manioc", res: "grain", requires: "farming", baseC: 15, gdd: 3500, killC: 0, sowC: 20, yield: 8, seed: 120, need: { n: 50, p: 8, k: 70 }, removal: { n: 2.4, p: 0.4, k: 3.3 }, salt: [1.5, 10], ph: [4.5, 7.0], kcalPerKg: 1600, proteinPct: 1.4, facts: "Tamed in southwestern Amazonia about 8,000 years ago. Grows from a cut stem in poor acid soil, but the bitter kinds are poisonous with cyanide until grated, soaked and roasted.", native: ["amazon"], store: 0.47 },
  // v0.110: sugar. Cane from New Guinea (about 8000 BC) by way of India, Persia and the Mediterranean to the Caribbean;
  // beets from Marggraf's discovery (Berlin, 1747) and Achard's first beet-sugar factory (Silesia, 1801). Pre-modern
  // yields: Caribbean cane 20–40 t/ha (Galloway 1989); 19th-century beets 15–20 t/ha. Ecocrop temperature limits;
  // salt tolerance from Ayers and Westcot (FAO 29), table 4; nutrients removed per tonne of cane or roots (IPNI).
  // Food value is the sugar a tonne gives when it is crushed and boiled at a sugar mill.
  { id: "sugarcane", name: "Sugar cane", res: "cane", requires: "sugar_milling", baseC: 12, gdd: 4200, killC: 0, sowC: 18, yield: 30, seed: 1500, need: { n: 100, p: 20, k: 150 }, removal: { n: 1.0, p: 0.2, k: 1.6 }, salt: [1.7, 5.9], ph: [5.0, 8.5], kcalPerKg: 390, proteinPct: 0, facts: "A giant grass that stores sucrose in its stems, planted from cuttings (setts) and cut after a year or more of heat. Tamed in New Guinea about 10,000 years ago. Useless until it is crushed and boiled at a sugar mill within a day of cutting.", native: [] },
  { id: "flax", name: "Flax", res: "flaxstraw", requires: "flax", baseC: 5, gdd: 1100, killC: -4, sowC: 7, yield: 4, seed: 100, need: { n: 50, p: 10, k: 40 }, removal: { n: 6, p: 1.2, k: 6 }, salt: [1.7, 12], ph: [5.5, 7.0], kcalPerKg: 0, proteinPct: 0, facts: "Grown for the long fibres in its stem: pulled at the yellow stage, about 4 tonnes of straw a hectare, of which a quarter ends up as fibre. Pick it for a field: it feeds nobody. A flax dresser at a flax yard turns it into line and tow.", native: ["aegean", "nile", "thames", "taiga"] },
  { id: "sugarbeet", name: "Sugar beet", res: "cane", requires: "beet_sugar", baseC: 3, gdd: 1900, killC: -4, sowC: 6, yield: 16, seed: 5, need: { n: 100, p: 18, k: 160 }, removal: { n: 1.8, p: 0.3, k: 2.2 }, salt: [7.0, 5.9], ph: [6.5, 8.0], kcalPerKg: 270, proteinPct: 0, facts: "A beet bred for the sugar in its white root, 6–8% in Achard's day and 17% now. It made sugar a crop of cold countries: Napoleon backed it when the British blockade cut off cane in 1806. Must go to a sugar mill." },
];
/** v0.79: salt tolerances from Ayers & Westcot, Water Quality for Agriculture (FAO Irrigation Paper 29, 1985), table 4:
 * wheat stands for emmer and broad bean for field peas; quinoa (Jacobsen et al. 2003), millet and manioc are estimates.
 * Irrigation water carries about 1 dS/m of salt (the Euphrates); without rain or floods to wash it down, it stays. */
export const IRRIGATION_EC = 1;
/** Soil salinity a fresh field starts at, dS/m. */
export const BASE_EC = 0.5;
export function saltFactor(c: Crop, ece: number) { return Math.max(0, Math.min(1, 1 - (c.salt[1] / 100) * (ece - c.salt[0]))); }
/** Crops a place starts with; the rest arrive by trade once farming has spread (Crops and herds from afar). */
export function cropKnown(c: Crop, loc: string, has: (tech: string) => boolean) {
  return has(c.requires) && (!c.native || c.native.includes(loc) || has("crop_exchange"));
}
export const CROP = Object.fromEntries(CROPS.map((c) => [c.id, c])) as Record<string, Crop>;

/** One field on the map is this many hectares. */
export const FIELD_HA = 4;
/** Hand tillage and sowing, worker-minutes per hectare (hoe and digging stick: about 100 hours a hectare). */
export const TILL_WORK = 1500;
/** Reaping with sickles, worker-minutes per hectare (about 40 hours a hectare). */
export const REAP_WORK = 600;

/** What each rock gives the soil above it: pH, and plant-available N, P and K in kg/ha each season.
 * pH follows the parent rock (acid over granite, alkaline over limestone); P from apatite in basalt;
 * K from feldspar and mica (Brady & Weil, The Nature and Properties of Soils, 15th ed., 2017). */
export const SOIL: Record<string, { ph: number; n: number; p: number; k: number }> = {
  granite: { ph: 5.4, n: 45, p: 9, k: 120 },
  gneiss: { ph: 5.8, n: 50, p: 10, k: 110 },
  basalt: { ph: 6.6, n: 70, p: 24, k: 60 },
  limestone: { ph: 7.9, n: 60, p: 12, k: 40 },
  marble: { ph: 8.0, n: 50, p: 10, k: 30 },
  sandstone: { ph: 6.0, n: 40, p: 8, k: 45 },
  shale: { ph: 6.5, n: 65, p: 15, k: 100 },
  slate: { ph: 5.9, n: 55, p: 12, k: 90 },
  alluvium: { ph: 6.9, n: 90, p: 22, k: 95 },
};

/** Food values for everything people eat. Units of the food resource are 10 g of mixed fresh food (about 115 kcal). */
export const KCAL_PER_DAY = 2000;
export const EDIBLE: Partial<Record<ResourceId, { kcal: number; protein: number; fresh: boolean }>> = {
  food: { kcal: 11.5, protein: 0.5, fresh: true },
  drymeat: { kcal: 3000, protein: 620, fresh: false },
  cheese: { kcal: 4000, protein: 250, fresh: false },
  grain: { kcal: 3400, protein: 130, fresh: false },
  pulses: { kcal: 3410, protein: 245, fresh: false },
  milk: { kcal: 640, protein: 33, fresh: true },
  honey: { kcal: 3040, protein: 3, fresh: false },
  nuts: { kcal: 6280, protein: 150, fresh: false },
  sugar: { kcal: 3870, protein: 0, fresh: false },
};
