// Real rock types: what the ground under the map is made of. Each one decides which minerals turn
// up in samples there and which ore deposits can form in it.
// Mineral makeup is typical modal composition in volume percent (Blatt, Tracy & Owens, Petrology,
// 3rd ed., 2006); densities are typical solid-rock values (Engineering ToolBox, "Densities of rocks";
// Schön, Physical Properties of Rocks, 2015).
import type { NodeType } from "../data/types";

export type RockKind = "igneous" | "sedimentary" | "metamorphic" | "sediment";

export interface Rock {
  id: string;
  name: string;
  kind: RockKind;
  /** g/cm³, solid */
  density: number;
  /** [mineral id, volume %] */
  minerals: [string, number][];
  /** ore deposits that can form in it */
  ores: NodeType[];
  /** uniaxial compressive strength of fresh rock, MPa (v0.81): how hard it is to cut a shaft through it */
  ucs: number;
  /** map overlay color */
  color: string;
  facts: string;
  source: string;
}

const PET = "Blatt, Tracy & Owens, Petrology (3rd ed., 2006); Engineering ToolBox, Densities of rocks";

/** v0.81 rock strengths: typical intact values from Goodman, Introduction to Rock Mechanics (2nd ed., 1989), table 3.1,
 * and Hoek & Brown, Practical estimates of rock mass strength (1997). */
export const ROCKS: Rock[] = [
  { id: "granite", name: "Granite", kind: "igneous", density: 2.7, minerals: [["quartz", 30], ["orthoclase", 35], ["albite", 25], ["muscovite", 10]], ores: ["coppervein", "tinlode"], ucs: 180, color: "#d29a8c", facts: "Magma that cooled slowly kilometres underground, so its crystals grew big enough to see. Hot fluids leaving a cooling granite carry tin and copper into cracks: Cornwall's tin lodes sit in granite.", source: PET },
  { id: "basalt", name: "Basalt", kind: "igneous", density: 3.0, minerals: [["anorthite", 50], ["enstatite", 35], ["forsterite", 10], ["magnetite", 5]], ores: ["coppervein", "ore"], ucs: 220, color: "#4a4d55", facts: "Lava that cooled fast at the surface: dark, heavy and fine-grained. Most of the ocean floor is basalt. Old basalt flows hold native copper (Lake Superior) and magnetite.", source: PET },
  { id: "gneiss", name: "Gneiss", kind: "metamorphic", density: 2.75, minerals: [["quartz", 30], ["orthoclase", 30], ["albite", 25], ["almandine", 10], ["muscovite", 5]], ores: ["ore", "coppervein"], ucs: 160, color: "#9b8f87", facts: "Granite or mudstone cooked and squeezed deep in a mountain belt until its minerals sorted into stripes. Some of the oldest rocks on Earth are gneisses, about 4 billion years old.", source: PET },
  { id: "limestone", name: "Limestone", kind: "sedimentary", density: 2.6, minerals: [["calcite", 90], ["dolomite", 5], ["quartz", 5]], ores: ["galena"], ucs: 90, color: "#d8d1b8", facts: "The shells and skeletons of sea creatures piled up on an old sea floor. It fizzes in acid and burns to quicklime. Hot brines moving through limestone leave lead and zinc ores behind.", source: PET },
  { id: "sandstone", name: "Sandstone", kind: "sedimentary", density: 2.35, minerals: [["quartz", 80], ["orthoclase", 10], ["hematite", 5], ["kaolinite", 5]], ores: ["ore"], ucs: 60, color: "#d4a865", facts: "Sand grains glued together by minerals that crystallised between them. Red sandstones are coloured by a thin coat of hematite on every grain. Easy to cut, so builders love it.", source: PET },
  { id: "shale", name: "Shale", kind: "sedimentary", density: 2.55, minerals: [["kaolinite", 55], ["quartz", 25], ["muscovite", 15], ["pyrite", 5]], ores: ["ore"], ucs: 35, color: "#716a63", facts: "Hardened mud: the most common sedimentary rock. It splits into thin sheets. Ironstone bands in shale were the main iron ore of early industrial Britain.", source: PET },
  { id: "slate", name: "Slate", kind: "metamorphic", density: 2.75, minerals: [["muscovite", 45], ["quartz", 35], ["kaolinite", 15], ["pyrite", 5]], ores: ["galena"], ucs: 120, color: "#525a66", facts: "Shale pressed hard enough that its clay turned to mica, so it splits into flat, waterproof sheets: roof tiles and blackboards.", source: PET },
  { id: "marble", name: "Marble", kind: "metamorphic", density: 2.7, minerals: [["calcite", 90], ["dolomite", 10]], ores: ["galena"], ucs: 110, color: "#ece8de", facts: "Limestone recrystallised by heat and pressure into interlocking calcite grains. Soft enough to carve, which is why sculptors chose it.", source: PET },
  { id: "alluvium", name: "River gravel and sand", kind: "sediment", density: 1.9, minerals: [["quartz", 70], ["orthoclase", 15], ["magnetite", 8], ["ilmenite", 5], ["cassiterite", 1], ["gold", 1]], ores: ["placer"], ucs: 2, color: "#bba47f", facts: "Loose sand and gravel dropped by rivers. Running water sorts grains by weight, so heavy minerals like cassiterite, magnetite and gold collect together in the gravel: a placer. Bronze Age tin came mostly from panning.", source: PET },
];

export const ROCK = Object.fromEntries(ROCKS.map((r) => [r.id, r])) as Record<string, Rock>;
export const ROCK_INDEX = Object.fromEntries(ROCKS.map((r, i) => [r.id, i])) as Record<string, number>;
export const KIND_NAME: Record<RockKind, string> = { igneous: "Igneous", sedimentary: "Sedimentary", metamorphic: "Metamorphic", sediment: "Loose sediment" };

/** Ore deposits: which mineral a deposit of each kind is, and its grade (mass fraction of metal in
 * hand-sorted ore) range. Pure-mineral metal fractions come from the formulas (checked in tests);
 * the ore ranges are typical of ores worked before modern concentration (Tylecote, A History of
 * Metallurgy, 2nd ed., 1992; Craddock, Early Metal Mining and Production, 1995). */
export interface OreType { node: NodeType; metal: string; minerals: [string, number][]; grade: [number, number]; res: "ore" | "copperore" | "tinore" | "leadore" }
export const ORE_TYPES: OreType[] = [
  { node: "ore", metal: "Fe", res: "ore", minerals: [["hematite", 4], ["magnetite", 3], ["goethite", 3], ["siderite", 2]], grade: [0.3, 0.6] },
  { node: "coppervein", metal: "Cu", res: "copperore", minerals: [["malachite", 4], ["chalcopyrite", 3], ["azurite", 1], ["copper", 1]], grade: [0.05, 0.25] },
  { node: "galena", metal: "Pb", res: "leadore", minerals: [["galena", 1]], grade: [0.15, 0.5] },
  { node: "tinlode", metal: "Sn", res: "tinore", minerals: [["cassiterite", 1]], grade: [0.05, 0.2] },
  { node: "placer", metal: "Sn", res: "tinore", minerals: [["cassiterite", 1]], grade: [0.3, 0.6] },
];
export const ORE_TYPE = Object.fromEntries(ORE_TYPES.map((o) => [o.node, o])) as Record<string, OreType>;
/** Toolstone: how well the stone from each rock knaps into an edge, 0..1. What matters is fine grain and
 *  conchoidal fracture: flint and chert nodules in limestone are the best there is; fine basalt works; the
 *  quartzite cobbles in river gravel are tough but usable; coarse granite and gneiss crumble.
 *  (Andrefsky, Lithics: Macroscopic Approaches to Analysis, 2005; Whittaker, Flintknapping, 1994) */
export const KNAP: Record<string, { q: number; stone: string }> = {
  limestone: { q: 1, stone: "flint and chert nodules" },
  basalt: { q: 0.75, stone: "fine-grained basalt" },
  alluvium: { q: 0.65, stone: "quartzite river cobbles" },
  slate: { q: 0.5, stone: "hard slate and hornfels" },
  shale: { q: 0.4, stone: "silicified shale" },
  sandstone: { q: 0.35, stone: "silcrete and sandstone" },
  marble: { q: 0.3, stone: "marble" },
  gneiss: { q: 0.25, stone: "coarse gneiss" },
  granite: { q: 0.2, stone: "coarse granite" },
};
export const knapName = (q: number) => (q >= 0.9 ? "excellent" : q >= 0.65 ? "good" : q >= 0.45 ? "fair" : "poor");

/** Ore bodies change as you dig. Near the surface, rain and air leach the rock and leave an oxidised,
 *  often enriched zone (malachite, azurite and native copper over a copper sulfide body; goethite in an
 *  iron gossan). Below it lies the primary ore: leaner, and sulfide. What lies beneath each oxide. */
export const DEEP_MINERAL: Record<string, string> = { malachite: "chalcopyrite", azurite: "chalcopyrite", copper: "chalcopyrite", goethite: "siderite" };
/** share of a deposit that is the rich upper zone (Guilbert & Park, The Geology of Ore Deposits, 1986) */
export const UPPER_ZONE = 0.4;
/** How rich the ore is now, with `left` of the deposit still in the ground (1 = untouched). The upper zone
 *  is worked at the full grade; below it the grade falls to 55% at the bottom. */
export function gradeAt(grade: number, left: number) {
  if (left >= 1 - UPPER_ZONE) return grade;
  return grade * (0.55 + 0.45 * Math.max(0, left) / (1 - UPPER_ZONE));
}
export function mineralAt(mineral: string, left: number) { return left < 1 - UPPER_ZONE ? DEEP_MINERAL[mineral] ?? mineral : mineral; }
/** the grade a smelter's recipe is balanced for, per ore resource */
export const REF_GRADE: Record<string, number> = { ore: 0.45, copperore: 0.15, tinore: 0.4, leadore: 0.3 };

/** "Rich", "fair" or "lean" for someone who can't assay yet. */
export function gradeWord(node: NodeType, grade: number) {
  const t = ORE_TYPE[node];
  if (!t) return "";
  const f = (grade - t.grade[0]) / (t.grade[1] - t.grade[0]);
  return f > 0.8 ? "very rich" : f > 0.55 ? "rich" : f > 0.3 ? "fair" : "lean";
}

/** Grade as players see it: exact once they can assay, otherwise a miner's judgement. */
export function oreGradeText(assay: boolean, node: NodeType, grade: number) {
  const t = ORE_TYPE[node];
  return assay && t ? `${(grade * 100).toFixed(1)}% ${t.metal}` : `${gradeWord(node, grade)} ore`;
}
/** which deposit type stands for an ore resource, for grade words */
export const ORE_NODE_OF: Record<string, NodeType> = { ore: "ore", copperore: "coppervein", tinore: "tinlode", leadore: "galena" };

/** v0.81: how fast picks, fire and powder cut a shaft through this rock, against a 100 MPa limestone with hand tools.
 * Fire-setting heats the face and quenches it: quartz expands 1.5% by 573 °C and the rock spalls, so it works best in
 * hard quartz-rich granite, gneiss and sandstone (Weisgerber and Willies, 2000; Agricola, De Re Metallica, 1556).
 * Black powder in drilled holes (Schemnitz, 1627) and later steam rock drills and dynamite take over. */
export function cutRate(r: Rock, has: (t: string) => boolean) {
  const hard = Math.max(0, Math.min(1, (r.ucs - 60) / 120));
  const quartz = (r.minerals.find(([m]) => m === "quartz")?.[1] ?? 0) >= 15;
  let f = Math.max(0.35, Math.min(2.5, Math.sqrt(100 / Math.max(1, r.ucs))));
  if (has("fire_setting")) f *= 1 + hard * (quartz ? 0.9 : 0.4);
  if (has("blasting")) f *= 1 + hard * 1.2;
  if (has("pneumatic_drills")) f *= 1 + hard * 0.8;
  if (has("explosives")) f *= 1 + hard * 0.5;
  return f;
}
/** extra firewood burnt per metre of shaft when fire-setting hard rock */
export const FIRE_WOOD_PER_M = 12;
