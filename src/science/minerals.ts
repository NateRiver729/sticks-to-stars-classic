// Real minerals. Formulas are the ideal end-member formulas, hardness is the Mohs scale, density is
// the measured value in g/cm³. Sources: Mindat.org mineral pages and Webmineral.com (D. Barthelmy),
// cross-checked in tests/science.test.ts: the element percentages listed under `check` are the
// published Webmineral figures, and the test recomputes them from the formula with IUPAC weights.
import type { NodeType } from "../data/types";

export type CrystalSystem = "cubic" | "tetragonal" | "hexagonal" | "trigonal" | "orthorhombic" | "monoclinic" | "triclinic" | "amorphous";

export interface Mineral {
  id: string;
  name: string;
  formula: string;
  /** Mohs hardness range */
  mohs: [number, number];
  /** g/cm³ */
  density: number;
  system: CrystalSystem;
  color: string;
  /** a color for drawing the sample */
  swatch: string;
  luster: string;
  /** metal it is mined for, if any */
  oreOf?: string;
  /** where on the map a worker might pick up a sample of it */
  found: NodeType[];
  /** how often it turns up in samples from those places, relative weight */
  common: number;
  /** published mass percent of one element, for the source check */
  check: [string, number];
  facts: string;
  /** what identifying it does for you */
  bonus?: { job?: string; boost: number; text: string };
  source: string;
}

const M = "Mindat.org; Webmineral.com";

export const MINERALS: Mineral[] = [
  // ---- common rock-forming minerals: from loose rocks ----
  { id: "quartz", name: "Quartz", formula: "SiO2", mohs: [7, 7], density: 2.65, system: "trigonal", color: "Colorless, white, smoky", swatch: "#e8e6df", luster: "Glassy", found: ["rock"], common: 10, check: ["Si", 46.74], facts: "The second most common mineral in Earth's crust. Hard enough to scratch steel. Flint and chert are quartz in tiny crystals, and they break with sharp edges.", bonus: { job: "gatherer", boost: 0.1, text: "Flint edges: gatherers +10%" }, source: M },
  { id: "orthoclase", name: "Orthoclase feldspar", formula: "KAlSi3O8", mohs: [6, 6], density: 2.56, system: "monoclinic", color: "Pink, white, cream", swatch: "#e3b9a3", luster: "Glassy", found: ["rock"], common: 7, check: ["K", 14.05], facts: "The pink crystals in granite. Feldspars make up about half of Earth's crust. Weathered feldspar becomes clay.", source: M },
  { id: "albite", name: "Albite", formula: "NaAlSi3O8", mohs: [6, 6.5], density: 2.62, system: "triclinic", color: "White, grey", swatch: "#f1efe8", luster: "Glassy", found: ["rock"], common: 6, check: ["Na", 8.77], facts: "The sodium feldspar. Common in granite and in many metamorphic rocks.", source: M },
  { id: "muscovite", name: "Muscovite mica", formula: "KAl2(AlSi3O10)(OH)2", mohs: [2.5, 3], density: 2.82, system: "monoclinic", color: "Silvery, colorless", swatch: "#cfc9b4", luster: "Pearly", found: ["rock"], common: 4, check: ["K", 9.81], facts: "Splits into thin, clear, flexible sheets. Once used as window panes (Muscovy glass).", source: M },
  { id: "calcite", name: "Calcite", formula: "CaCO3", mohs: [3, 3], density: 2.71, system: "trigonal", color: "White, colorless", swatch: "#f4f0e2", luster: "Glassy", found: ["rock"], common: 5, check: ["Ca", 40.04], facts: "The mineral of limestone, chalk and marble. Fizzes in weak acid. Heated to about 900 °C it gives off CO₂ and becomes quicklime.", source: M },
  { id: "dolomite", name: "Dolomite", formula: "CaMg(CO3)2", mohs: [3.5, 4], density: 2.84, system: "trigonal", color: "White, pinkish", swatch: "#ead9cf", luster: "Glassy to pearly", found: ["rock"], common: 2, check: ["Ca", 21.73], facts: "Like calcite but with magnesium. Whole mountain ranges, like the Dolomites in Italy, are made of it.", source: M },
  { id: "forsterite", name: "Olivine (forsterite)", formula: "Mg2SiO4", mohs: [7, 7], density: 3.27, system: "orthorhombic", color: "Olive green", swatch: "#9fae4b", luster: "Glassy", found: ["rock", "regolith"], common: 2, check: ["Mg", 34.55], facts: "The main mineral of Earth's upper mantle. Gem quality olivine is peridot. Common in Moon basalts too.", source: M },
  { id: "almandine", name: "Garnet (almandine)", formula: "Fe3Al2(SiO4)3", mohs: [7, 7.5], density: 4.32, system: "cubic", color: "Deep red", swatch: "#8e2a2a", luster: "Glassy", found: ["rock"], common: 1, check: ["Fe", 33.66], facts: "Hard red crystals that grow in metamorphic rocks. Crushed garnet is still used as sandpaper and for waterjet cutting.", source: M },
  { id: "gypsum", name: "Gypsum", formula: "CaSO4·2H2O", mohs: [2, 2], density: 2.31, system: "monoclinic", color: "White, colorless", swatch: "#f2efe6", luster: "Glassy to silky", found: ["rock", "clay"], common: 2, check: ["Ca", 23.28], facts: "Soft enough to scratch with a fingernail. Heated, it becomes plaster of Paris.", source: M },
  { id: "halite", name: "Halite (rock salt)", formula: "NaCl", mohs: [2.5, 2.5], density: 2.17, system: "cubic", color: "Colorless, white", swatch: "#f6f3ee", luster: "Glassy", found: ["rock"], common: 1, check: ["Na", 39.34], facts: "Table salt. Forms cubic crystals where ancient seas dried up. Salt keeps food from rotting.", bonus: { boost: 0.15, text: "Salting food: food spoils 15% slower" }, source: M },
  { id: "pyrite", name: "Pyrite (fool's gold)", formula: "FeS2", mohs: [6, 6.5], density: 5.01, system: "cubic", color: "Brassy yellow", swatch: "#c9a942", luster: "Metallic", found: ["rock", "coal", "ore"], common: 2, check: ["Fe", 46.55], facts: "Brassy cubes often mistaken for gold. Struck against flint it throws sparks, one of the oldest ways to light a fire.", source: M },
  // ---- clay ----
  { id: "kaolinite", name: "Kaolinite", formula: "Al2Si2O5(OH)4", mohs: [2, 2.5], density: 2.63, system: "triclinic", color: "White", swatch: "#eee6d6", luster: "Earthy", found: ["clay", "coal"], common: 10, check: ["Al", 20.9], facts: "The clay in porcelain and good bricks. Forms when feldspar weathers. Loses its water at about 550 °C, which is why fired clay can't go back to mud.", bonus: { job: "brickmaker", boost: 0.15, text: "Better clay: brickmakers +15%" }, source: M },
  // ---- ores ----
  { id: "hematite", name: "Hematite", formula: "Fe2O3", mohs: [5.5, 6.5], density: 5.26, system: "trigonal", color: "Steel grey to red", swatch: "#7a3b33", luster: "Metallic to earthy", oreOf: "Iron", found: ["ore"], common: 10, check: ["Fe", 69.94], facts: "The most important iron ore. Leaves a red-brown streak. Red ochre, the oldest paint, is powdered hematite.", bonus: { job: "smelter", boost: 0.1, text: "Knowing your ore: smelters +10%" }, source: M },
  { id: "magnetite", name: "Magnetite", formula: "Fe3O4", mohs: [5.5, 6.5], density: 5.18, system: "cubic", color: "Black", swatch: "#2b2b2e", luster: "Metallic", oreOf: "Iron", found: ["ore", "placer"], common: 6, check: ["Fe", 72.36], facts: "Naturally magnetic. Lodestones, the first compasses, are magnetite.", source: M },
  { id: "goethite", name: "Goethite", formula: "FeO(OH)", mohs: [5, 5.5], density: 4.28, system: "orthorhombic", color: "Yellow-brown", swatch: "#8a5a2b", luster: "Earthy to silky", oreOf: "Iron", found: ["ore", "clay"], common: 4, check: ["Fe", 62.85], facts: "Rust in mineral form. Bog iron, the ore of many early ironworkers, is mostly goethite.", source: M },
  { id: "siderite", name: "Siderite", formula: "FeCO3", mohs: [3.75, 4.25], density: 3.96, system: "trigonal", color: "Tan to brown", swatch: "#a07a4a", luster: "Glassy to pearly", oreOf: "Iron", found: ["ore", "coal"], common: 2, check: ["Fe", 48.2], facts: "An iron carbonate often found in coal seams (as clay ironstone).", source: M },
  { id: "chalcopyrite", name: "Chalcopyrite", formula: "CuFeS2", mohs: [3.5, 4], density: 4.19, system: "tetragonal", color: "Brassy yellow, tarnishes", swatch: "#b8973a", luster: "Metallic", oreOf: "Copper", found: ["coppervein"], common: 5, check: ["Cu", 34.63], facts: "The most common copper ore today. Softer and more yellow than pyrite.", source: M },
  { id: "malachite", name: "Malachite", formula: "Cu2CO3(OH)2", mohs: [3.5, 4], density: 4.0, system: "monoclinic", color: "Bright green, banded", swatch: "#2f8f5b", luster: "Silky", oreOf: "Copper", found: ["coppervein"], common: 3, check: ["Cu", 57.48], facts: "Green copper ore. Easy to smelt in a hot charcoal fire, so it was probably the first metal ore people used, around 7,000 years ago.", source: M },
  { id: "azurite", name: "Azurite", formula: "Cu3(CO3)2(OH)2", mohs: [3.5, 4], density: 3.77, system: "monoclinic", color: "Deep blue", swatch: "#2a4fa0", luster: "Glassy", oreOf: "Copper", found: ["coppervein"], common: 1, check: ["Cu", 55.31], facts: "Deep blue copper ore that slowly turns into malachite. Ground up, it was a blue paint for centuries.", source: M },
  { id: "copper", name: "Native copper", formula: "Cu", mohs: [2.5, 3], density: 8.94, system: "cubic", color: "Copper red", swatch: "#b8693a", luster: "Metallic", oreOf: "Copper", found: ["coppervein"], common: 1, check: ["Cu", 100], facts: "Pure copper that formed in the ground. Hammered into tools long before anyone knew how to smelt.", source: M },
  { id: "cassiterite", name: "Cassiterite", formula: "SnO2", mohs: [6, 7], density: 6.99, system: "tetragonal", color: "Black to brown", swatch: "#3a2c22", luster: "Adamantine", oreOf: "Tin", found: ["tinlode", "placer"], common: 2, check: ["Sn", 78.77], facts: "The only important tin ore. Tin plus copper makes bronze, so finding this changed history.", source: M },
  { id: "galena", name: "Galena", formula: "PbS", mohs: [2.5, 2.75], density: 7.6, system: "cubic", color: "Lead grey", swatch: "#6b6e73", luster: "Metallic", oreOf: "Lead", found: ["galena"], common: 3, check: ["Pb", 86.6], facts: "Heavy, shiny grey cubes. The main ore of lead and often of silver too.", source: M },
  { id: "sphalerite", name: "Sphalerite", formula: "ZnS", mohs: [3.5, 4], density: 4.05, system: "cubic", color: "Brown, black, yellow", swatch: "#5a3e22", luster: "Resinous", oreOf: "Zinc", found: ["galena"], common: 3, check: ["Zn", 67.1], facts: "The main ore of zinc. Zinc plus copper makes brass.", source: M },
  { id: "cinnabar", name: "Cinnabar", formula: "HgS", mohs: [2, 2.5], density: 8.18, system: "trigonal", color: "Scarlet red", swatch: "#b4322a", luster: "Adamantine", oreOf: "Mercury", found: ["ore"], common: 1, check: ["Hg", 86.22], facts: "Bright red mercury ore, once ground for the paint vermilion. Poisonous to work.", source: M },
  { id: "gold", name: "Native gold", formula: "Au", mohs: [2.5, 3], density: 19.3, system: "cubic", color: "Gold yellow", swatch: "#e4b83a", luster: "Metallic", oreOf: "Gold", found: ["placer", "coppervein"], common: 0.3, check: ["Au", 100], facts: "Gold almost never rusts or combines with anything, so it turns up as metal. Panned from rivers for at least 6,000 years.", source: M },
  { id: "silver", name: "Native silver", formula: "Ag", mohs: [2.5, 3], density: 10.5, system: "cubic", color: "Silver white, tarnishes black", swatch: "#c9c9cc", luster: "Metallic", oreOf: "Silver", found: ["galena"], common: 0.4, check: ["Ag", 100], facts: "Wiry or branching silver metal found in veins.", source: M },
  { id: "gibbsite", name: "Gibbsite (bauxite)", formula: "Al(OH)3", mohs: [2.5, 3], density: 2.38, system: "monoclinic", color: "White, grey, reddish", swatch: "#d8c3a8", luster: "Pearly", oreOf: "Aluminium", found: ["clay", "ore"], common: 2, check: ["Al", 34.59], facts: "The main mineral in bauxite, the ore of aluminium. Forms where rock weathers for a very long time in the tropics.", source: M },
  { id: "ilmenite", name: "Ilmenite", formula: "FeTiO3", mohs: [5, 5.5], density: 4.72, system: "trigonal", color: "Iron black", swatch: "#26262a", luster: "Submetallic", oreOf: "Titanium", found: ["ore", "ilmenite", "regolith", "placer"], common: 2, check: ["Ti", 31.56], facts: "The main ore of titanium. Common in Moon basalts, where heating it with hydrogen can release oxygen.", source: M },
  { id: "chromite", name: "Chromite", formula: "FeCr2O4", mohs: [5.5, 5.5], density: 4.79, system: "cubic", color: "Black", swatch: "#1f1f22", luster: "Metallic", oreOf: "Chromium", found: ["ore"], common: 1, check: ["Cr", 46.46], facts: "The only ore of chromium, which makes steel stainless.", source: M },
  { id: "pyrolusite", name: "Pyrolusite", formula: "MnO2", mohs: [6, 6.5], density: 5.06, system: "tetragonal", color: "Black", swatch: "#232325", luster: "Metallic to dull", oreOf: "Manganese", found: ["ore"], common: 1, check: ["Mn", 63.19], facts: "Manganese ore. Used as black paint in cave art 40,000 years ago; today almost all of it goes into steel.", source: M },
  { id: "stibnite", name: "Stibnite", formula: "Sb2S3", mohs: [2, 2], density: 4.63, system: "orthorhombic", color: "Lead grey", swatch: "#7b7f86", luster: "Metallic", oreOf: "Antimony", found: ["galena", "ore"], common: 0.5, check: ["Sb", 71.68], facts: "Long, sword-like grey crystals. Ancient Egyptians used it as black eye paint (kohl).", source: M },
  { id: "uraninite", name: "Uraninite", formula: "UO2", mohs: [5, 6], density: 10.63, system: "cubic", color: "Black", swatch: "#1c1c1a", luster: "Pitchy", oreOf: "Uranium", found: ["ore"], common: 0.2, check: ["U", 88.15], facts: "Pitchblende. Radioactive. Marie and Pierre Curie found polonium and radium in it in 1898.", source: M },
  // ---- the Moon ----
  { id: "anorthite", name: "Anorthite", formula: "CaAl2Si2O8", mohs: [6, 6.5], density: 2.73, system: "triclinic", color: "White, grey", swatch: "#d9d9d6", luster: "Glassy", found: ["regolith"], common: 10, check: ["Ca", 14.41], facts: "The calcium feldspar. The bright lunar highlands are mostly anorthosite, a rock made of it.", source: M },
  { id: "enstatite", name: "Pyroxene (enstatite)", formula: "MgSiO3", mohs: [5, 6], density: 3.2, system: "orthorhombic", color: "Grey, green, brown", swatch: "#7e7a62", luster: "Glassy", found: ["regolith", "rock"], common: 4, check: ["Mg", 24.21], facts: "A pyroxene. Pyroxenes are a major part of basalt on Earth, the Moon and Mars.", source: M },
  { id: "ice", name: "Ice", formula: "H2O", mohs: [1.5, 1.5], density: 0.917, system: "hexagonal", color: "Colorless, white", swatch: "#dbeef7", luster: "Glassy", found: ["ice"], common: 10, check: ["H", 11.19], facts: "Frozen water is a mineral too. In craters near the Moon's poles that never see sunlight, it stays frozen at about -230 °C.", source: M },
];

export const MINERAL = Object.fromEntries(MINERALS.map((m) => [m.id, m])) as Record<string, Mineral>;
