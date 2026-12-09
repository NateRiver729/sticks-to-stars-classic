// Shapes for all game content. Content lives in plain data files next to this one,
// so the tech tree, production chains and missions can grow without touching the engine.

export type ResourceId =
  | "sticks" | "stones" | "leaves" | "fiber" | "food" | "knowledge" | "wood" | "clay" | "bricks"
  | "ore" | "metal" | "coal" | "steel" | "oil" | "fuel" | "plastic" | "chips" | "parts"
  | "regolith" | "ice" | "oxygen" | "water" | "helium3"
  | "copperore" | "tinore" | "leadore"
  | "charcoal" | "copper" | "tin" | "bronze" | "lead" | "slag"
  | "grain" | "pulses" | "milk"
  | "limestone" | "lime" | "cement" | "spares"
  | "salt" | "sand" | "potash" | "sodaash" | "glass" | "acid"
  | "coke" | "pigiron" | "tar"
  | "gas" | "diesel" | "fueloil"
  | "ammonia" | "chlorine" | "caustic" | "brine" | "hydrogen" | "wafers" | "argon" | "heatcores" | "silver" | "litharge" | "washedcoal" | "limeputty" | "sulfur" | "phenolic" | "roughouts" | "lenses" | "plates" | "anodes" | "suits" | "pemmican" | "floorstone" | "belting" | "containers" | "typemetal" | "pvcells" | "soap" | "bulbs" | "toolbits" | "calamine" | "brass" | "instruments" | "creosote" | "electrodes" | "cards" | "hydrazine" | "leafhay" | "saltpetre" | "powder" | "barite" | "mud" | "dyes" | "fibre" | "composite" | "snowshoes" | "glassware" | "cans" | "radios" | "gyros" | "roverparts" | "hurdles" | "crucibles" | "davylamps" | "xraytubes" | "liners" | "dustscreens" | "fishtraps" | "thatch" | "specula" | "thermometers" | "conebits" | "cells" | "magnetrons" | "pumpparts" | "icebits" | "billets" | "yokes" | "scrapers" | "tetroxide" | "germanium" | "brushes" | "catalyst" | "whetstones" | "nutrients" | "masers" | "bondwire" | "insulators" | "chronometers" | "regulators" | "tablets" | "canoes" | "harpoons" | "laserterms" | "sepbolts" | "filterbeds" | "laserrods" | "fluorspar" | "alfluoride" | "objectives" | "airpumps" | "armillaries" | "ink" | "groundaxes" | "fertilizer" | "nitrate"
  | "medicine" | "tubes"
  | "bauxite" | "alumina" | "aluminium" | "titanium"
  | "silicon" | "polysilicon"
  | "birchtar" | "ochre" | "sinew" | "fat" | "firedrills" | "rafts" | "bedding" | "raincapes" | "poison" | "hides" | "cloth" | "leather" | "rubber" | "pots" | "texts" | "thomasmeal" | "honey" | "nuts" | "wax" | "cane" | "sugar" | "uraniumore" | "yellowcake" | "fuelrods" | "spentfuel" | "cores" | "blanks" | "stonetools" | "debitage" | "axes" | "points" | "sheaves" | "straw" | "chaff" | "skins" | "hideglue" | "clothing" | "claybody" | "greenware" | "wasters" | "drymeat" | "cheese" | "hay" | "flaxstraw" | "line" | "tow" | "shives" | "yarn" | "cord" | "baskets" | "snares" | "nets" | "spears" | "darts" | "bows" | "arrows" | "bone" | "bonetools" | "waterskins" | "firekits" | "sickles" | "manure" | "metaltools";

export type Amounts = Partial<Record<ResourceId, number>>;

export type Surface = "earth" | "moon";

export interface Resource {
  id: ResourceId;
  name: string;
}

export interface Era {
  name: string;
}

export type NodeType =
  | "deadwood" | "litter" | "rock" | "grass" | "berry" | "nut" | "roots" | "hive" | "tree" | "clay" | "ore" | "coal" | "oil"
  | "regolith" | "ice" | "ilmenite" | "helium3"
  | "coppervein" | "galena" | "tinlode" | "placer"
  | "game" | "fish" | "flint"
  | "obsidian" | "saltlick" | "meteorite" | "pitchblende";

export interface NodeKind {
  id: NodeType;
  name: string;
  surface: Surface;
  /** What one harvest gives. */
  gives: ResourceId;
  /** Tech needed to harvest it. */
  requires?: string;
  /** Hidden on the map until this tech is known. */
  revealedBy?: string;
  /** Starting amount. */
  amount: number;
  /** Amount regained per second (0 = finite). */
  regrow?: number;
}

/** One thing a station job can make, chosen per building (or automatically). */
export interface Recipe {
  id: string;
  name: string;
  requires?: string;
  /** per worker per game minute */
  inputs: Amounts;
  outputs: Amounts;
  /** what the furnace burns, which sets how hot it gets */
  fuel?: "wood" | "charcoal" | "coke";
  /** °C the furnace must reach */
  minTemp?: number;
  /** the ore whose grade scales the first output */
  ore?: ResourceId;
  /** the real chemistry, ids in science/processes */
  process?: string[];
  /** fumes given off while it runs (added to the job's own) */
  pollution?: number;
  /** kg a minute taken free from the air and water (nitrogen, oxygen, steam): counts in the mass balance */
  air?: number;
  /** outputs scale with the local crude's distillation yields */
  assay?: boolean;
}

export interface Job {
  id: string;
  name: string;
  /** What the Work button says, e.g. "Chop trees". */
  verb: string;
  surface: Surface;
  requires?: string;
  /** Field jobs walk to these map nodes and carry loads home. */
  nodes?: NodeType[];
  /** Station jobs work inside one of these buildings. */
  stations?: string[];
  /** Haulers carry finished goods from buildings to storage. */
  hauls?: boolean;
  /** Field jobs that take something other than the node's usual resource (quarriers cut limestone from rock outcrops). */
  takes?: ResourceId;
  /** Only nodes standing on these rocks. */
  rocks?: string[];
  /** Builders walk round mending worn buildings and bridges. */
  repairs?: boolean;
  /** Prospectors walk the land searching for buried ore. */
  prospects?: boolean;
  /** walks out to the edge of the known land and looks */
  explores?: boolean;
  /** Shirt color for workers with this job. */
  color: string;
  /** Consumed per worker per second. */
  inputs?: Amounts;
  /** Produced per worker per second. */
  outputs: Amounts;
  /** rare side finds fetched on order (not counted as this job's products) */
  finds?: Amounts;
  /** Station jobs with several products: each building makes one at a time. */
  recipes?: Recipe[];
  /** Earth damage per worker. */
  pollution?: number;
}

export interface Building {
  id: string;
  name: string;
  description: string;
  surface: Surface;
  requires?: string;
  cost: Amounts;
  /** Tiles per side on the map. 0 = not placed (launched from a pad instead). */
  size: number;
  /** How many workers can work inside at once. */
  capacity?: number;
  /** Workers drop loads here. */
  storage?: boolean;
  /** How much of each physical resource this building can hold (storage buildings). */
  store?: number;
  /** How much of each liquid (water, acid, tar, oil, fuel) this building can hold. */
  tank?: number;
  /** Needs this building to exist (launches). */
  needsBuilding?: string;
  /** 0 = can't be built by hand (placed by the game). */
  max?: number;
  housing?: number;
  workBoost?: number;
  knowledgeBoost?: number;
  satellite?: boolean;
}

export interface Tech {
  id: string;
  name: string;
  /** Index into ERAS. */
  era: number;
  requires?: string[];
  cost: Amounts;
  description: string;
  /** Speeds up particular jobs: job id -> extra (0.3 = +30%). */
  jobBoost?: Record<string, number>;
  /** Multiplier for everyone gathering on Earth (highest one owned wins). */
  handMultiplier?: number;
  /** Added to every worker's speed. */
  workBoost?: number;
}

export interface MissionDef {
  id: string;
  name: string;
  /** Solar system body it flies to. */
  target: string;
  description: string;
  requires: string;
  /** Missions that must be completed first. */
  after?: string[];
  /** Supplies for the trip. The spacecraft's own cost comes on top. */
  cost: Amounts;
  /** What the spacecraft must manage. dv is how far it must go, in km/s. */
  needs: { dv: number; lands?: boolean; shield?: boolean; power?: boolean; cargo?: boolean; habitat?: boolean };
  /** Workers who fly. */
  crew?: number;
  /** Crew comes home at the end. */
  returns?: boolean;
  /** Real seconds from launch to arrival. */
  duration: number;
  /** Can only be flown once. */
  once?: boolean;
  reward: { knowledge?: number; xp?: number; resources?: Amounts };
  /** Special results handled by the game. */
  effect?: "moonSurvey" | "moonLanding" | "moonCrew" | "win" | "stationCore" | "stationCrew" | "stationCargo" | "stationModule";
}

export interface Body {
  id: string;
  name: string;
  type: "star" | "planet" | "dwarf" | "moon" | "asteroid" | "comet";
  parent?: string;
  /** distance from parent in AU (planets) or in parent radii (moons) */
  orbit: number;
  /** orbital period in years (negative = retrograde) */
  period: number;
  /** eccentricity for comets */
  ecc?: number;
  /** drawn radius in px at zoom 1 */
  size: number;
  color: string;
  /** a second color for bands / rings */
  color2?: string;
  rings?: boolean;
  gravity: string;
  day: string;
  facts: string;
  resources: string[];
}
