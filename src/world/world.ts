import { CLASSIC, EMPTY } from "../core/mode";
import { earth } from "./earth";
import { groundPatch, nearestDry, type GroundPatch, type Origin } from "./ground";
import { LOAD_OF, PICK_MIN, SPOT_STOCK, FLAT_TILES, tobler, groundDrag, XP } from "./gather";
import { BUILDERS_MAX, FIRE_C, SHELTER, WET_C, WET_REST } from "./shelter";
import { BEDDING_ROOF_C, BUILD_IDEA, TORCH_TILES, addFeat, featOf, maxFeat } from "./ideas";
import { BANK_KGH, BURN_KGH, COLD_DAY_C, DRILL_MIN, EMBER_H, FEED_BELOW_H, FEED_STICKS, FIRE_COST, KINDLING, LAY_MIN, LIGHT_TILES, PLACE_TILES, STICK_KG, STIFF_FIRE_MIN, STIFF_WEAR_H, WARM_TILES, drillChance, douseChance, limber, stiffFrom, type FireState } from "./fire";
import { originOf } from "../core/calendar";
import { CLASSIC_NODES } from "../data/classic";
// A living surface (Earth or the Moon): map, buildings and the people walking around in it.
// No DOM here, so tests can run whole games.
import { PLANTS, PLANT_SAMPLE } from "../data/plants";
import { REF_FIRING_LOSS, dryRate, firingLoss } from "../science/ceramics";
import { grindShare, quernOf } from "../science/milling";
import { AWAKE_H, CARRY, drinkL, waterWalk } from "../science/drinking";
import { TALLY_STICKS_DAY, RECKON_CLAY_DAY, TALLY, RECKON, LAMP_FUEL_DAY, LAMPLIGHT, LENS_KG_DAY, TELESCOPE, HAND_LENS, PLATE_KG_DAY, PLATES, ARMILLARY_KG_DAY, ARMILLARY, AIRPUMP_KG_DAY, AIRPUMPED, OBJECTIVE_KG_DAY, REFRACTED, SPECULUM_KG_DAY, SPECULUM, SUIT_KG_DAY, SUITED, PEMMICAN_KG_DAY, PEMMICAN_TILES, BELT_KG_DAY, BELTED, CONTAINER_KG_DAY, BOXED, FC_H2_DAY, FC_O2_DAY, FC_WATER_DAY, HENGE, TYPE_KG_DAY, INK_KG_DAY, XRAY_PLATE_DAY, XRAY_HEAL, PV_KG_DAY, ARRAY_BASE, ARRAY_PV, LAMP_FAT_DAY, LAMPLIT, BILLET_KG_DAY, BILLETED, SOAP_KG_DAY, SOAPED, BULB_KG_DAY, BULBLIT, TOOLBIT_KG_DAY, CALAMINE_PER_ORE, CARD_KG_DAY, CARDED, FIBRE_KG_DAY, FIBRED, LEAF_PER_WOOD, SNOWSHOE_KG_DAY, SNOWSHOD, GLASSWARE_KG_DAY, GLASSWARED, RADIO_KG_DAY, RADIOED, TRAP_KG_DAY, TRAPPED, HARPOON_KG_DAY, HARPOONED, SCRAPER_KG_DAY, SCRAPED, CANOE_KG_DAY, CANOED, WHET_KG_DAY, HONED, HAMMER_COAL_DAY, STEAM_HAMMERED, TABLET_KG_DAY, TABLET_THINK, TABLET_SCHOLAR, REGULATOR_KG_DAY, REGULATED, CHRONO_KG_DAY, CHRONOED, CELL_KG_DAY, CELLED, MAGNETRON_KG_DAY, RADARED, INSTR_KG_DAY, INSTRUMENTED, NC_SMITH, DISH_LINK, BURN_R0, BURN_R1, GREEN_PICK_DAYS, GREEN_PICK } from "../science/knapping";
import { BLEACHED, BLEACH_KG_DAY, HARDENED, HARDENED_JOBS, JENNY, PRESS, BUCKETS, BUCKET_KG_DAY, CURRIED, MOULDS, NUGGET_KG_DAY, PAPER, PAPER_FIBRE_DAY, SAWS, TIN_GRAVELS, LOST_WAX, ROLLERS, ROLLER_KG_DAY, cartTack, recovery, KIT_PER_WORKER, METALTOOL_KG_DAY, METAL_JOBS, METAL_PICK, PLOUGHSHARE_TILL, TONGS, metalWear, SAIL_FISH, SAIL_KG_DAY, SAIL_TILES, WILD_BIRTHS, DUNG_GATHERED, DUNG_PER_LIVE_KG, MANURE_FIELD_KG, SICKLE_KG_DAY, SICKLE_REAP, DRIVE_HANDS, DRIVE_HUNT, HOOK_KG_DAY, LINE_KG_DAY, POISON_HUNT, TACKLE_FISH, DOG_BIRTHS, DOG_BONE_DAY, DOG_FOOD_DAY, DOG_HUNT, FIRST_DOGS, OCHRE_KEEP, FIREKIT_KG_DAY, WATERSKIN_KG_DAY, DIGSTICK_FORAGE, DIGSTICK_KG_DAY, ARROW_KG_DAY, BOW_HUNT, BOW_KG_DAY, DART_HUNT, DART_KG_DAY, SPEAR_KG_DAY, BASKET_KG_DAY, BASKET_LOAD, CORD_TIE_KG_DAY, NET_FISH, NET_KG_DAY, SNARE_FORAGE, SNARE_HUNT, SNARE_KG_DAY, STARTER_KIT, TIED_LOAD, AXE_KG_DAY, GROUND_KG_DAY, GROUND_AXE, EDGE_STEP, NO_AXE, NO_POINTS, TAR_KEEP, TAR_KG_DAY, OCHRE_KG_DAY, TORCH_FAT_DAY, TORCH_STICKS_DAY, FIREDRILL_KG_DAY, OVEN_STONE_DAY, DRIVE_STONE_DAY, RAFT_KG_DAY, BEDDING_KG_DAY, CAPE_KG_DAY, POISON_KG_DAY, blankYield, knapShare, methodLevel, stonePerDay, toolWearPerDay } from "../science/knapping";
import { HERD_R, HERD_TRAILS, RUN_CATCH, herdWindow, migrationOf, runOn } from "../science/migration";
import { WET_LOSS, wetten, windChill } from "../science/exposure";
import { WILD_TILES, attackChance, exposure, herdLoss, predatorOf } from "../science/predators";
import { KWH_PER_KG, PLANT_KW, SWU_KWH } from "../science/fission";
import { BERM_REGOLITH, BERM_PER_DAY } from "../science/spacehealth";
import { KEEPING, HYDRAZINE_PER_SAT, launchAlt, orbitLife } from "../science/orbit";
import { ASCENT_MIN, BALLOON, PHOTO_CELLS, SIGHT_TILES } from "../science/flight";
import { cokeQuality, gasYield, REF_COAL_MJ, seamMJ } from "../science/coal";
import { FIRE_PER_YEAR, QUAKE_FRAGILITY, QUAKE_PER_YEAR } from "../data/quakes";
import { faunaOf, herdOf } from "../data/fauna";
import { TEXT_BONUS, TEXTS_PER_SCHOLAR, mediumOf } from "../data/writing";
import { gradeAt, KNAP, knapName, mineralAt } from "../science/rocks";
import { BOVINE_TB_PER_YEAR, DISEASE, DISEASES, DOSE, FLU_SPILLOVER_PER_YEAR, PATIENTS_PER_DOCTOR, QUARANTINE, RESISTANCE, WOUND_INFECTION, WOUND_TETANUS, beta, caseFatality } from "../science/disease";
import { aAn } from "../core/format";
import { VEHICLE, VEHICLES, type Vehicle } from "../data/vehicles";
import { CRR, MUD_CRR, TILE_M, WALK_MS, fuelKg, topSpeed } from "../science/vehicles";
import { FERTILIZERS, N_SHARE, fertilizerKg } from "../science/industrial";
import { BUILDING } from "../data/buildings";
import { JOBS } from "../data/jobs";
import { NODE_KIND } from "../data/nodes";
import type { Job, Recipe, ResourceId, Surface } from "../data/types";
import { FOOD_PER_PERSON, FOOD_UNITS, gradeFactor, FRIDGE_NH3_DAY, CANS_OPENED_DAY, type Game } from "../game/game";
import { generateMap, MAP_SIZE, OLD_MAP_SIZE, Tile, type ResourceNode } from "./map";
import type { Moment } from "../core/calendar";
import { MINERALS } from "../science/minerals";
import { DAY } from "../core/calendar";
import { findPath } from "./path";
import { cutRate, FIRE_WOOD_PER_M, ROCKS, type Rock } from "../science/rocks";
import { ROADS, ROAD_BY_KEY, WEAR_TO_PATH, CARTS } from "../data/roads";
import { CROP, FIELD_HA, cropKnown } from "../data/crops";
import { locationOf, growthAt } from "../core/calendar";
import { COAL_PER_K_DAY, HEATED_C, insideC } from "../science/glasshouse";
import { SHELTER_H, STORM_BLACKOUT, auroraLat, gridTrip, satLoss, stormLevel } from "../science/spaceweather";
import { DRAW, DRAW_REINJECTED, RECHARGE, geoKW, reservoirOf } from "../science/geothermal";
import { TURBINE_WIND, solarKW, sunSine, turbineKW } from "../science/renewables";
import { CUT_KG, ICEHOUSE_KG, POOL_KG, iceLoss, nightFreeze } from "../science/ice";
import { HYV, birdGuard, growField, harvest, MANURE, newField, pickCrop, reapWork, tillWork, canSow, waterField, floodField, type Field } from "./farming";
import { MINING, SHAFT_DEPOSITS } from "../data/mining";
import { DESIGNS, FIT_WORK, JOB_CAUSE, WORN, defaultParts, partOf, type PartOption } from "../data/machines";
import { FUEL_TECH, BATTERY, BLACKOUT_MIN, TURBINE, CONDENSER_K, MAINS, ENGINES, FUEL_MJ, FUEL_ORDER, G, POWER_USE, PUMP_EFF, REACH, RHO_AIR, RHO_WATER, WHEELS, WIND, type EngineKind, type WheelKind } from "../data/power";
import { carnot, pipeFlow, satT } from "../science/heat";
import { BAUXITE_REF, bauxiteGrade } from "../science/lightmetals";
import { DEFECTS, chipYield } from "../science/semiconductors";
import { MEMORY, SWITCHES, TUBE_KG, computeKnowledge, downtime, type MemoryKind, type SwitchKind } from "../science/electronics";
import { GRIDS, lineLoss, MACHINE_EFF, type Grid } from "../science/electric";
import { CRUDES, GAS_OIL_RATIO, PETRO_MJ, LOCATION_CRUDE, REF_CRUDE, recoveryLimit, wellFlow, rigKind, rigSpeed, blowoutRisk, RIG_COAL_DAY, RIG_FUEL_DAY, type Crude, type Cuts } from "../science/petroleum";
/** buildings that give power */
const PRIME = new Set(["waterwheel", "windmill", "steamengine", "powerstation", "fissionplant", "windturbine", "solarpark", "geothermal"]);
/** generators that only send power by wire */
/** v0.321: generators that turn a dynamo or alternator and so wear carbon brushes */
const DYNAMO = new Set(["powerstation", "fissionplant", "windturbine", "geothermal"]);
const WIRED = new Set(["powerstation", "windturbine", "solarpark", "geothermal"]);
import { BEARING, BRIDGE_SPAN, BRIDGE_WASHOUT, MORTAR_LIME, STRUCTURE, WET_GROUND } from "../data/construction";
import { COPPICE_REGROW, WOODS, WOOD_REF_MJ, chopRate, localChop, localRot, treeKindAt } from "../data/woods";
import { ICE, stepIce } from "../science/ice";
import { DROWN, MONTHS, SPILL, SPILL_DAYS, peakOf, regimeAt } from "../data/rivers";
import { DRY_DAYS, GREEN_M, SHED_SPEED, airDryM, charcoalDry, heatFactor } from "../science/firewood";
import { FLASH_DENSITY, ROOF_H, STRIKE_HARM, THUNDER_HOURS, collectionArea, strikesPerYear, thunderDays } from "../science/lightning";
import { LIT_ROADS, lampAt, lampFor } from "../data/lighting";
import { MEAL_P, ORE_P, acidYield, pigP, thomasMeal } from "../science/steel";
import { SMOG, STACK_H, TALL_STACK_M, boxConcentration, emission, hash01, mixingHeight, plumeAt, windToward } from "../science/air";
import { AQUEDUCT, aquiferOf, channelFlow, DITCH_RANGE, SICK_HURT_PER_DAY, SICK_RATE, WATER_PER_PERSON } from "../data/water";
import { FOUNDING_HEAD, PASTURE_HEAD, WINTER_GROWTH, breedOf, fodderKgDay, herdDay } from "../science/herd";
/** v0.148: share of a sheaf's weight that is grain */
export const SHEAF_GRAIN = 0.5;
/** v0.149: kg of clothing each person wears through in a day: a 3 kg set a year */
export const CLOTHES_KG_DAY = 3 / 365;

/** v0.96: about where the ridge of a building's roof is drawn, in tiles (sprites rise above their footprint) */
/** v0.97: a beeswax candle burns about 8 g an hour; one to a household of two, so 4 g a person (Tulloch, Bee World, 1980) */
export const CANDLE = { kgH: 0.004, hours: 1 };
/** a whole number, or one decimal under 10 */
const num0 = (x: number) => (x >= 10 ? Math.round(x).toLocaleString("en-US") : x.toFixed(1));
export const roofTop = (y: number, size: number) => y + size - (0.45 + 0.45 * size);
function quakeHash(a: number, b: number) { let h = Math.imul(a ^ 0x5bd1e995, 0x85ebca6b) ^ Math.imul(b + 0x27d4eb2f, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x165667b1); h ^= h >>> 13; return (h >>> 0) / 4294967296; }
const SYNODIC_MS = 29.530589 * 86_400_000, NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14);
/** v0.66: sunlight at a base in the middle of the Moon's near side, 0..1, from the real lunar phase */
export function lunarSunAt(skyMs: number) {
  const age = (((skyMs - NEW_MOON_MS) / SYNODIC_MS) % 1 + 1) % 1;
  const alt = -Math.cos(2 * Math.PI * age);
  return Math.max(0, Math.min(1, (alt + 0.05) / 0.1));
}
/** days until the lunar day or night changes */
export function lunarDaysToTurn(skyMs: number) {
  const age = (((skyMs - NEW_MOON_MS) / SYNODIC_MS) % 1 + 1) % 1;
  const next = age < 0.25 ? 0.25 : age < 0.75 ? 0.75 : 1.25;
  return ((next - age) * SYNODIC_MS) / 86_400_000;
}

export const WALK_SPEED = 2.4; // tiles per second
export const WORK_TIME = 6; // seconds to gather one load
export const LOAD = 2; // a load is this many seconds' worth of a job's output rate (per second of work)
export const BUILD_RADIUS = 26; // how far from camp you can build
export const BUFFER = 30; // finished goods a building holds before work stops
/** minutes a doctor spends on one vaccination */
export const VACCINATE_MIN = 10;
export const HAUL_LOAD = 15; // what one person carries in a trip
/** Ideas, not things: these skip the output pile and storage. */
const ABSTRACT = new Set<string>(["knowledge"]);

export type UnitState = "idle" | "walk" | "work" | "station" | "hold" | "sleep" | "survey" | "repair" | "chore";
export type Then = "work" | "deliver" | "station" | "idle" | "hold" | "pickup" | "sleep" | "survey" | "repair" | "chore";
/** prospectors search the land in squares this many tiles across */
export const SURVEY_CELL = 6;
/** game minutes to search one square */
export const SURVEY_TIME = 120;
/** how far from camp prospectors go, in tiles */
export const SURVEY_RANGE = 44;
/** v0.173: jobs below ground, where a surveyed plan keeps shafts off old flooded workings */
export const UNDERGROUND = new Set(["miner", "coalminer", "shaftminer"]);
export const SURVEYED_MINE_RISK = 0.6;
/** v0.177: coal a day for each worker a steam engine pumps, winds or blows for (kg); what it adds; rubber belting per pit worker a day */
export const STEAM_COAL_DAY = 5, STEAM_MINE = 1.25, STEAM_BLAST = 1.2, BELT_RUBBER_DAY = 0.05;
/** v0.179: the contact process's speed on acid, a powered line, an arc furnace, and welded repairs */
export const CONTACT = 2, LINE = 0.25, ARC_STEEL = 0.15, WELDED = 0.7, ELECTRODES_PER_FIT = 2, BERMED = 0.25;
/** v0.178: explosive a miner fires a day (kg; a powder factor of about 0.3 kg a tonne), what blasting adds for miners, and rock drills on compressed air */
export const BLAST_NITRATE_DAY = 0.6, POWDER_KG_DAY = 0.5, MUD_KG_DAY = 3, CONEBIT_KG_DAY = 1, DYE_KG_DAY = 0.02, DYED = 1.1, COMPOSITE_KG_DAY = 0.2, COMPOSITED = 1.1, DRAM_KG_DAY = 0.002, DRAMMED = 1.1, GYRO_KG_DAY = 0.1, GUIDED = 1.1, ROVER_KG_DAY = 0.2, ROVER_SPEED = 1.8, HURDLE_KG_DAY = 0.3, CRUCIBLE_KG_DAY = 0.3, DAVY_KG_DAY = 0.02, PLATE_LEAD_DAY = 0.8, PLATE_ACID_DAY = 0.3, XTUBE_KG_DAY = 0.01, DIFFRACTED = 1.1, LINER_KG_DAY = 0.1, LINED = 1.1, PUMP_KG_DAY = 0.1, PUMPED = 1.1, SCREEN_KG_DAY = 0.05, SCREENED = 1.1, ICEBIT_KG_DAY = 0.1, ICEBITTED = 1.2, BARITE_PER_ORE = 0.25, FLUOR_PER_ORE = 0.1, ALF3_KG_DAY = 0.05, DOSED = 1.1, LASER_KG_DAY = 0.005, LASED = 1.1, INSUL_KG_DAY = 0.05, INSULATED = 0.8, BRUSH_KG_DAY = 0.05, BRUSHED = 1.1, GERMANIUM_KG_DAY = 0.001, JUNCTIONED = 1.2, TETROX_KG_DAY = 0.2, FIRED = 1.1, SINTER_MAG_DAY = 0.02, SINTERED = 1.15, BOND_KG_DAY = 0.002, BONDED = 1.2, MASER_KG_DAY = 0.005, MASERED = 1.1, NUTRIENT_KG_DAY = 0.02, GROWN = 1.1, FILTER_KG_DAY = 0.02, SEPBOLT_KG_DAY = 0.1, STAGED = 1.1, LASERTERM_KG_DAY = 0.02, BEAMED = 1.1, BLAST_MINE = 1.15, ROCK_DRILL = 1.1;
/** v0.177: fuel an engine needs once fuel is graded by octane */
export const OCTANE_SAVE = 0.85;
/** v0.176: a tractor's diesel a day per farmer (kg), and how much less work tilling and reaping take with one */
export const TRACTOR_FUEL_DAY = 3, TRACTOR_TILL = 0.25, TRACTOR_REAP = 0.5;
/** v0.176: a batch pipe still without a fractionating tower: share of the light fuel it separates (the rest stays in the residue) */
export const STILL_LIGHT = 0.8;
/** v0.175: how far round a surveyed square seismic shots see, in squares */
export const SEISMIC_CELLS = 2.5;
/** v0.174: machine parts designed to their loads (engineering) last this much longer */
export const ENGINEERED_LIFE = 1.25;
/** v0.173: threads cut on a lead-screw lathe instead of filed to fit: more spare parts from the same iron */
export const LATHE_SPARES = 1.3;
/** v0.173: a canal before puddled clay: a trough of brick laid in lime mortar, per tile */
export const UNPUDDLED_CANAL = { bricks: 30, lime: 6 };

/** Survival tuning, in game minutes (one simulated second is one game minute). */
export const NEEDS = {
  /** hours awake before someone is exhausted */
  awakeHours: 16,
  /** hours of sleep to be fully rested */
  sleepHours: 8,
  /** days without food from full health to death */
  starveDays: 3,
  /** days to heal from near death when fed, warm and resting */
  healDays: 2,
  /** body feels this many °C warmer than the air: clothes and moving about */
  clothes: 4,
  /** a burning hearth adds this much for people near camp or asleep */
  fire: 15,
  /** a bed under a roof adds this much */
  roof: 8,
  /** below this felt temperature, people start to get cold */
  comfort: 5,
  /** firewood burned per person per minute for each °C below 12 °C */
  fuelPerDegree: 0.002,
};
/** Chance per game hour of work of an accident, by job. */
/** jobs that keep people alive: they work at full speed whatever the pace */
const LIFELINE = new Set(["food", "grain", "pulses", "milk", "water", "oxygen", "ice"]);
export const LIFELINE_JOBS = new Set(JOBS.filter((j) => [j.outputs, ...(j.recipes ?? []).map((r) => r.outputs)].some((o) => Object.keys(o).some((k) => LIFELINE.has(k))) || ["doctor", "engineman", "waterman", "hauler"].includes(j.id)).map((j) => j.id));
export const DANGER: Record<string, number> = { hunter: 0.01, fisher: 0.003, furnaceman: 0.008, coker: 0.004, chemist: 0.008, cellman: 0.004, synthesist: 0.006, glassmaker: 0.005, saltboiler: 0.002, collier: 0.004, prospector: 0.004, panner: 0.002, gatherer: 0.002, woodcutter: 0.012, miner: 0.012, coalminer: 0.02, driller: 0.008, smelter: 0.006, steelworker: 0.008, refiner: 0.006, rocketeer: 0.005, digger: 0.003, regolithminer: 0.006, moonminer: 0.01, iceminer: 0.008, he3miner: 0.006 };
/** v0.40: hides that come home with each unit of meat (a deer: about 4 kg of hide to 50 kg of meat, scaled to the game's units) */
export const HIDE_PER_FOOD = 0.15;
/** v0.159: bone that comes home with the meat (a carcass is about a tenth bone, nearly twice its hide) */
export const BONE_PER_FOOD = 0.2;
/** v0.166: how much faster a potter forms pots on the wheel than by coiling */
export const WHEEL_THROW = 1.3;
/** v0.57: volcanic glass, the sharpest edge there is (an obsidian flake edge is a few nanometres across), and as good as flint for tools */
const OBSIDIAN = { q: 1, stone: "obsidian, volcanic glass" };
/** v0.127: °C a bedding mat adds to a sleeper (bare ground conducts the heat away), and how much faster they rest */
export const BEDDING_C = 3, BEDDING_REST = 1.1;
export const RARE_FINDS = new Set(["obsidian", "saltlick", "meteorite"]);
/** v0.41: wild food follows the year (spring, summer, autumn, winter): berries ripen late in summer and are gone by winter,
 *  game is fattest in autumn, fish run upriver in spring and autumn. Near the equator the swing is small. */
export const SEASON_YIELD: Record<string, number[]> = { roots: [0.75, 0.6, 1.25, 1.4], berry: [0.8, 1.2, 1.3, 0.7], game: [0.9, 1, 1.25, 0.85], fish: [1.35, 0.85, 1.25, 0.6] };
/** Jobs that bring back rock samples, and the map nodes they come from. */
const SAMPLE_CHANCE = 0.06;

export interface Unit {
  id: number;
  name: string;
  x: number;
  y: number;
  job: string | null;
  state: UnitState;
  then: Then;
  path: [number, number][];
  node?: number;
  building?: number;
  orderNode?: number;
  /** v0.180: sent by a click for one trip; free again once the load is home (a job chosen on purpose sticks) */
  once?: boolean;
  /** 2026-12-07 restart #4: game minutes still to spend out of sight before heading on (outside the window) */
  away?: number;
  /** restart #6: tending the campfire: laying it, drilling for an ember, or putting sticks on */
  chore?: "lay" | "light" | "feed" | "build";
  /** restart #7: the building site they're working on */
  site?: number;
  /** restart #7: slept under a roof last night (not saved) */
  roofed?: boolean;
  /** restart #6: 0..1, how stiff a cold night without a fire left them (slows them until it wears off) */
  stiff?: number;
  carry?: { res: ResourceId; amt: number; hauled?: boolean; grade?: number; /** v0.40: a hunter brings the skin home too */ hides?: number; /** v0.159: and the bones */ bone?: number; /** v0.92: % P in iron ore */ p?: number };
  /** the square a prospector is searching */
  survey?: number;
  /** where a scout is heading, into the unknown */
  explore?: { x: number; y: number };
  /** a hauler's (or self-hauling worker's) pickup building */
  haulFrom?: number;
  /** why a station worker is waiting, for the UI */
  waiting?: "inputs" | "full" | "heat" | "season" | "growing" | "flooded" | "exhausted" | "fitting" | "power" | "debugging" | "tubes" | "noherd";
  timer: number;
  /** animation clock */
  anim: number;
  facing: 1 | -1;
  /** true while a station worker has no building to work in */
  stranded?: boolean;
  /** 0..100 */
  hp: number;
  /** 0..1, falls while awake */
  rest: number;
  /** 0..1, falls in the cold */
  warm: number;
  /** game minutes until an injury heals enough to work */
  injured?: number;
  /** v0.328: seconds left lying down after collapsing alone (a lone person collapses instead of dying) */
  collapsed?: number;
  /** v0.123: how soaked their clothes are, 0 dry … 1 wet through */
  wet?: number;
  /** the building a builder is mending */
  fix?: number;
  /** v0.88: smoke and SO2 where they are, µg/m³ (not saved) */
  smog?: number;
  /** minutes of sickness left (dysentery from dirty water) */
  sick?: number;
  /** what is hurting them right now, for the UI */
  ailing?: "hungry" | "cold" | "injured" | "breathless" | "thirsty" | "scurvy" | "sick";
  /** what last hurt them, for the cause of death */
  hurtBy?: string;
  /** the vehicle a hauler is driving, and the shed or garage it belongs to */
  vehicle?: string;
  shed?: number;
  /** the rails back after a train delivers */
  railBack?: [number, number][];
  /** the disease they have (with sick: minutes left), whether it will kill them, and whether a doctor is nursing them */
  disease?: string;
  fatal?: boolean;
  treated?: boolean;
  /** disease id -> game minute their immunity runs out */
  immune?: Record<string, number>;
  /** disease id -> game minute they were vaccinated */
  vax?: Record<string, number>;
  /** where they stood before the last simulation step (for drawing between steps) */
  px?: number;
  py?: number;
}

export interface PlacedBuilding { uid: number; kind: string; x: number; y: number; /** restart #7: minutes of building work still to do (a site); unset once it stands */ work?: number; /** a computer: stopped until this time while a failed part is found and replaced */ down?: number; /** a computer: a tube has failed and there was none in stock */ tubeOut?: boolean; /** a computer: failures so far */ fails?: number; /** a clinic's progress toward the next vaccination, minutes */ vacWork?: number; /** v0.104: a balloon ground's progress through the next ascent, worker-minutes */ ascent?: number; /** the one recipe it makes, or automatic when unset */ recipe?: string; /** farm fields: soil and crop */ field?: Field;
  /** 0 new .. 1 falls down */ wear?: number; /** laid in lime mortar */ mortar?: boolean; /** footings under it */ footing?: "stone" | "concrete";
  /** a mine shaft: the deposit it works and how deep, wet and worked it is */ mine?: MineState;
  /** extra materials paid when built (mortar, cement), for refunds */ extra?: Partial<Record<ResourceId, number>>;
  /** a machine: the part in each slot, how worn each is, and a part being fitted */ machine?: MachineState;
  /** a battery bank: kWh stored */ charge?: number }
export interface MachineState { parts: Record<string, string>; cond: Record<string, number>; fit?: { slot: string; option: string; work: number; need: number; paid: boolean } }
/** stock levels automatic furnaces aim for, so they make whatever is shortest */
/** inputs that are burned: machines that save fuel use less of these */
const FUEL_RES = new Set(["wood", "charcoal", "coal", "coke"]);
/** v0.234: kg of lime putty a plastered stone or brick building takes a day (a thin coat a year, patching between) */
export const PUTTY_KG_DAY = 0.02;
/** v0.259: kg of creosote a timber building takes a day (retreating and brushing the ends), and how much slower it wears while treated */
export const PASTEUR_COAL_DAY = 1, THERMO_KG_DAY = 0.005, CREOSOTE_KG_DAY = 0.03, CREOSOTED = 0.4, THATCH_KG_DAY = 0.2, THATCHED = 0.7, YOKE_KG_DAY = 0.3, YOKED_TILL = 0.8;
/** v0.235: share of a crude's sulfur a two-stage Claus unit recovers */
export const CLAUS_RECOVERY = 0.7;
/** the % sulfur the distillation recipe's sulfur output is written for (Brent) */
export const BRENT_SULFUR = 0.37;
export const RECIPE_TARGET: Partial<Record<ResourceId, number>> = { scrapers: 2, wafers: 0.5, brine: 20, oxygen: 2000, heatcores: 2, silver: 3, litharge: 10, washedcoal: 15, limeputty: 10, phenolic: 12, roughouts: 4, lenses: 0.4, plates: 1, anodes: 1, suits: 10, pemmican: 3, floorstone: 15, belting: 4, containers: 20, typemetal: 3, pvcells: 2, soap: 5, bulbs: 1, toolbits: 2, brass: 10, calamine: 20, creosote: 10, electrodes: 6, cards: 10, hydrazine: 80, saltpetre: 10, powder: 10, mud: 30, dyes: 2, fibre: 0.5, composite: 5, snowshoes: 3, glassware: 1, cans: 50, radios: 1, gyros: 3, liners: 3, pumpparts: 3, icebits: 3, billets: 1, yokes: 4, armillaries: 1, airpumps: 1, objectives: 0.4, alfluoride: 5, laserrods: 0.5, filterbeds: 5, sepbolts: 3, laserterms: 1, harpoons: 2, canoes: 5, tablets: 1, regulators: 0.5, chronometers: 0.5, insulators: 2, bondwire: 0.3, brushes: 2, germanium: 0.1, tetroxide: 20, masers: 0.3, nutrients: 3, whetstones: 1, catalyst: 3, dustscreens: 2, fishtraps: 4, thatch: 10, specula: 1, thermometers: 0.5, conebits: 10, cells: 1, magnetrons: 0.5, roverparts: 5, hurdles: 5, crucibles: 3, davylamps: 1, xraytubes: 0.5, instruments: 1, ink: 1.5, fat: 5, groundaxes: 4, birchtar: 4, ochre: 1.5, metal: 400, copper: 200, bronze: 150, tin: 80, lead: 80, lime: 150, cement: 120, steel: 5000, pigiron: 300, coke: 300, tar: 200, fuel: 3000, plastic: 1500, diesel: 300, fueloil: 300, gas: 300, ammonia: 200, chlorine: 300, caustic: 300, fertilizer: 1000, nitrate: 1000, medicine: 20, cores: 20, blanks: 15, stonetools: 20, axes: 10, points: 8, grain: 400, skins: 15, hideglue: 5, clothing: 15, claybody: 20, greenware: 20, drymeat: 200, cheese: 100, yarn: 30, cord: 15, baskets: 10, snares: 6, nets: 8, spears: 6, darts: 6, bows: 3, arrows: 6, bonetools: 2, waterskins: 3, firekits: 2, sickles: 4, metaltools: 15 };
export interface MineState { node: number; depth: number; water: number; reserve: number; res: ResourceId; grade?: number; coal: boolean; /** v0.92: % P in iron ore */ p?: number }
export interface Popup { x: number; y: number; text: string; t: number; color: string }
export interface Launch { kind: string; t: number; x: number; y: number; /** v0.60: this one blows up on the way up */ fail?: boolean; /** v0.116: the booster comes back to land: true, or "crash" */ land?: boolean | "crash" }

export interface WorldSave {
  /** 2026-12-07 restart: the real-Earth window's top-left tile, counted from the start point */
  win?: [number, number];
  /** seen land and worn ground outside the window: [chunk key, base64 seen bits] */
  far?: [string, string][];
  /** 2026-12-07 restart #4: spots picked over, by global tile: what was left and when */
  taken?: [string, number, number][];
  /** restart #6: the campfire */
  fire?: FireState;
  /** v0.90: river ice, cm */
  ice?: number;
  seed: number;
  amounts: number[];
  buildings: PlacedBuilding[];
  units: (Pick<Unit, "id" | "name" | "x" | "y" | "job" | "building"> & Partial<Pick<Unit, "hp" | "rest" | "warm" | "stiff" | "injured" | "sick" | "disease" | "fatal" | "treated" | "immune" | "vax">>)[];
  nextId: number;
  /** finished goods waiting at buildings: [building uid, amounts] */
  piles?: [number, Partial<Record<ResourceId, number>>][];
  /** buried deposits found by prospectors (node ids) */
  found?: number[];
  /** squares prospectors have searched */
  surveyed?: number[];
  /** roads and worn paths: [tile index, road id] */
  roads?: [number, number][];
  /** the land people have seen, one bit per tile, base64 (older saves: all of it) */
  seen?: string;
  /** map size in tiles (saves before v0.36 have none: they were 150 x 110) */
  size?: [number, number];
}

const b64 = (a: Uint8Array) => { let s = ""; for (let i = 0; i < a.length; i += 8) { let v = 0; for (let k = 0; k < 8; k++) v |= (a[i + k] ? 1 : 0) << k; s += String.fromCharCode(v); } return btoa(s); };
const unb64 = (s: string, n: number) => { const b = atob(s), a = new Uint8Array(n); for (let i = 0; i < b.length; i++) { const v = b.charCodeAt(i); for (let k = 0; k < 8; k++) if (v & (1 << k) && i * 8 + k < n) a[i * 8 + k] = 1; } return a; };

export const NAMES = ["Ash", "Bram", "Cora", "Dov", "Esk", "Fen", "Gil", "Hal", "Ivo", "Jun", "Kai", "Lir", "Mo", "Nell", "Oro", "Pim", "Quin", "Rhea", "Sol", "Tam", "Uma", "Vel", "Wren", "Xan", "Yara", "Zed"];

/** tiles per side of the cells nodes are filed in for the nearest-node search */
const BUCKET = 16;

export const JOB = Object.fromEntries(JOBS.map((j) => [j.id, j])) as Record<string, Job>;

/** game minutes the resource rates are averaged over */
const RATE_TAU = 30;
/** v0.330: the first winters are gentler while the camp finds its feet (Timberborn ramps its droughts the
 *  same way): cold hurts half as fast in the first year, three quarters in the second, fully from the third */
export function firstWinters(t: number) { return Math.min(1, 0.5 + 0.25 * Math.floor(Math.max(0, t) / (365 * DAY))); }

/** v0.328: a lone collapse: a day lying still, waking weak */
export const COLLAPSE_S = DAY, COLLAPSE_HP = 25;

export class World {
  w: number;
  h: number;
  tiles: Uint8Array;
  shade: Float32Array;
  /** rock type under each tile (index into ROCKS) */
  rock: Uint8Array;
  /** buried deposits that have been found */
  found = new Set<number>();
  /** the land someone has laid eyes on: 1 seen, 0 still unknown. You start knowing only the camp. */
  seen: Uint8Array;
  seenCount = 0;
  /** bumps whenever more land is seen, so the renderer can redraw the fog */
  seenVersion = 0;
  /** someone saw new land (tiles newly seen) */
  onSee: (n: number) => void = () => {};
  private lastTile = new Map<number, number>();
  /** squares that have been searched */
  surveyed = new Set<number>();
  /** someone found a buried deposit */
  onFind: (u: Unit, n: ResourceNode) => void = () => {};
  /** road on each tile (index into ROADS; 0 = open ground) */
  roads: Uint8Array;
  /** footsteps per tile, wearing paths into the ground */
  wear: Float32Array;
  /** how muddy open ground is after rain, 0..1 */
  mud = 0;
  /** bumps whenever a road changes, so the renderer can redraw */
  roadVersion = 0;
  blocks: (t: number) => boolean;
  nodes: ResourceNode[];
  nodeById = new Map<number, ResourceNode>();
  buildings: PlacedBuilding[] = [];
  /** finished goods waiting at each building for someone to carry them to storage */
  piles = new Map<number, Partial<Record<ResourceId, number>>>();
  units: Unit[] = [];
  popups: Popup[] = [];
  launches: Launch[] = [];
  camp: { x: number; y: number };
  seed: number;
  nextId = 1;
  pollution = 0;
  /** v0.88: smoke and sulfur dioxide in the street, µg/m³, and the lid they mix under, m */
  smoke = 0;
  so2 = 0;
  mixM = 800;
  private fumes = { smoke: 0, so2: 0 };
  private smokeQ = 0;
  private so2Q = 0;
  private airHour = -1;
  private townM = 0;
  /** chimneys: g/min of smoke and SO2 over the last hour, by building */
  stacks = new Map<number, { smoke: number; so2: number }>();
  private stackAcc = new Map<number, { smoke: number; so2: number }>();
  private stackOf?: number;
  /** where the wind blows toward, radians (0 = east) */
  windDir = 0;
  /** v0.94: street lamps standing along the made roads, and how many burn right now */
  lamps: number[] = [];
  lampsLit = 0;
  private lampsV = -1;
  /** tiles that carry a street lamp (rebuilt when the roads change) */
  lampTiles() {
    if (this.lampsV === this.roadVersion) return this.lamps;
    this.lampsV = this.roadVersion; this.lamps = [];
    for (let i = 0; i < this.roads.length; i++) { const r = ROADS[this.roads[i]]; if (r && LIT_ROADS.has(r.key) && lampAt(i % this.w, (i / this.w) | 0)) this.lamps.push(i); }
    return this.lamps;
  }
  /** v0.90: ice on the river, cm */
  riverIce = 0;
  /** resource -> per-second rate over the last couple of seconds */
  rates: Partial<Record<ResourceId, number>> = {};
  private flow: Partial<Record<ResourceId, number>> = {};
  private flowT = 0;
  /** people who exist but aren't on this surface (Moon base, in flight) */
  elsewhere: () => number = () => 0;
  /** called when a new person arrives (so names stay unique across surfaces) */
  nameFor: (n: number) => string = (n) => NAMES[n % NAMES.length] + (n >= NAMES.length ? ` ${Math.floor(n / NAMES.length) + 1}` : "");
  peopleEver = 0;
  /** the calendar right now (set by the colony every tick) */
  env?: Moment;
  /** the camp hearth has firewood and is burning */
  fireLit = true;
  /** called when someone dies here */
  onDeath: (u: Unit, cause: string) => void = () => {};
  /** someone found a sample (for sounds and notices) */
  onSample: (u: Unit, mineral: string) => void = () => {};
  /** 2026-12-07 restart #4: a load set down at home (for the sound) */
  onDeliver: (u: Unit, res: string) => void = () => {};
  /** restart #6: something happened at the campfire, for sounds: laid, a drill try failed, lit, fed, went out */
  /** restart #7: a building site was finished */
  onBuilt: (b: PlacedBuilding) => void = () => {};
  onFire: (what: "laid" | "fail" | "lit" | "fed" | "embers" | "out") => void = () => {};
  /** restart #6: the campfire, once one is placed */
  fire?: FireState;
  /** someone got hurt */
  onInjury: (u: Unit) => void = () => {};

  // ---- 2026-12-07 restart, item #3: the real Earth at true scale. The world is a window of WINDOW x WINDOW
  // tiles onto the whole planet; when the view nears its edge it moves (recentre), and land seen outside
  // it is kept in `far`. Tile (x, y) here is global tile (x + ox, y + oy), counted from the start point. ----
  static readonly WINDOW = 1024;
  /** the start point on the globe (real-Earth worlds only) */
  origin: Origin | null = null;
  ox = 0; oy = 0;
  /** the painter's tint per tile, and height in metres (real-Earth worlds) */
  tint: Uint8Array | null = null;
  heightM: Float32Array | null = null;
  /** bumps whenever the window moves, so the renderer can drop what it painted */
  windowVersion = 0;
  /** seen land outside the window, by 64-tile chunk of global tiles */
  private farSeen = new Map<string, Uint8Array>();
  private campG = { x: 0, y: 0 };
  /** 2026-12-07 restart #4: gathering spots picked over, by global tile "gx,gy": [left, game time] (kept when the window moves) */
  private taken = new Map<string, [number, number]>();
  /** true for a world built from the real Earth data */
  get real() { return !!this.origin; }

  private realMap(save?: WorldSave) {
    const E = earth()!, W = World.WINDOW, o = originOf(this.game.s.loc);
    this.origin = o;
    const first = groundPatch(E, o, -W / 2, -W / 2, W, W);
    const c = nearestDry(first, W / 2 - 1, W / 2 - 1);
    this.campG = { x: c.x - W / 2, y: c.y - W / 2 };
    const [ox, oy] = save?.win ?? [-W / 2, -W / 2];
    const p = ox === -W / 2 && oy === -W / 2 ? first : groundPatch(E, o, ox, oy, W, W);
    return this.usePatch(p);
  }
  private usePatch(p: GroundPatch) {
    this.ox = p.ox; this.oy = p.oy;
    // what was picked over stays picked over, and fallen wood has built back for the time gone by
    if (this.taken.size) for (const n of p.nodes) {
      const k = `${n.x + p.ox},${n.y + p.oy}`, tk = this.taken.get(k);
      if (!tk) continue;
      const left = Math.min(n.max, tk[0] + (NODE_KIND[n.type].regrow ?? 0) * Math.max(0, this.game.s.t - tk[1]));
      if (left >= n.max) this.taken.delete(k); else n.amount = left;
    }
    this.tint = p.tint; this.heightM = p.height;
    return { w: p.w, h: p.h, tiles: p.tiles, shade: p.shade, rock: p.rock, nodes: p.nodes, camp: { x: this.campG.x - p.ox, y: this.campG.y - p.oy }, blocks: (t: number) => t === Tile.Water };
  }

  /** Keep the window round the point being looked at (tiles, in window coordinates). Returns the shift in
   *  tiles if the window moved, so the caller can move its camera by the same amount. */
  follow(cx: number, cy: number): { dx: number; dy: number } | null {
    if (!this.origin) return null;
    const W = World.WINDOW, STEP = 256, mx = W / 2, my = W / 2;
    let dx = 0, dy = 0;
    if (Math.abs(cx - mx) > W / 4) dx = Math.round((cx - mx) / STEP) * STEP;
    if (Math.abs(cy - my) > W / 4) dy = Math.round((cy - my) / STEP) * STEP;
    if (!dx && !dy) return null;
    this.shift(dx, dy);
    return { dx, dy };
  }

  /** Move the window by (dx, dy) tiles: the land is built afresh from the data, what people have seen is
   *  carried over, and everything on the map moves the other way so it stays where it is on Earth. */
  shift(dx: number, dy: number) {
    if (!this.origin) return;
    const W = this.w, H = this.h;
    // keep what has been seen, by global chunk, and what has been picked over
    this.stashSeen();
    this.recordTaken();
    this.leaveWindow(dx, dy);
    const p = groundPatch(earth()!, this.origin, this.ox + dx, this.oy + dy, W, H, this.nextNodeId());
    this.regrowing = undefined;
    const m = this.usePatch(p);
    this.tiles = m.tiles; this.shade = m.shade; this.rock = m.rock; this.camp = m.camp;
    this.roads = new Uint8Array(W * H); this.wear = new Float32Array(W * H);
    this.nodes = m.nodes; this.nodeById.clear(); for (const n of this.nodes) this.nodeById.set(n.id, n);
    this.buckets.clear(); this.lastTile.clear();
    this.seen = new Uint8Array(W * H); this.seenCount = 0;
    this.unstashSeen();
    for (const u of this.units) {
      u.x -= dx; u.y -= dy;
      for (const q of u.path) { q[0] -= dx; q[1] -= dy; }
      if (u.explore) { u.explore.x -= dx; u.explore.y -= dy; }
    }
    for (const b of this.buildings) { b.x -= dx; b.y -= dy; }
    this.seenVersion++; this.windowVersion++;
  }
  /** note every gathering spot that is short of what it had, by global tile */
  private recordTaken() {
    for (const n of this.nodes) if (SPOT_STOCK[n.type] && n.amount < n.max) this.taken.set(`${n.x + this.ox},${n.y + this.oy}`, [n.amount, this.game.s.t]);
  }
  /** People about to fall outside a moving window finish their errand out of sight: whoever is on the way to a
   *  spot or picking at it takes the load now (after the time it would take to get it) and heads home. */
  private leaveWindow(dx: number, dy: number) {
    for (const u of this.units) {
      const nx = u.x - dx, ny = u.y - dy;
      if (nx >= 1 && ny >= 1 && nx < this.w - 1 && ny < this.h - 1) continue;
      const n = u.node != null ? this.nodeById.get(u.node) : undefined;
      if (!u.carry && n && LOAD_OF[n.type] && this.canHarvest(n)) {
        const take = Math.min(Math.floor(n.amount), LOAD_OF[n.type]);
        n.amount -= take;
        u.carry = { res: NODE_KIND[n.type].gives, amt: take };
        if (EMPTY) this.game.gainXP(n.type === "rock" ? XP.pickStones : n.type === "litter" ? XP.pickLeaves : XP.pickSticks);
        u.away = Math.hypot(n.x + 0.5 - u.x, n.y + 0.5 - u.y) / FLAT_TILES + Math.max(0, PICK_MIN[n.type] - (u.state === "work" ? u.timer : 0));
      }
      u.node = undefined; u.path = []; u.state = "hold"; u.then = "idle"; u.timer = 0;
    }
  }
  /** someone outside the window: walk straight on toward home (with a load) or toward the spot they were sent
   *  to, until back inside the window or home */
  private awayStep(u: Unit, dt: number) {
    if (u.away && u.away > 0) { u.away -= dt; return; }
    u.away = undefined;
    const c = this.center(this.buildings[0]);
    const order = !u.carry && u.orderNode != null ? this.nodeById.get(u.orderNode) : undefined;
    const tx = order ? order.x + 0.5 : c.x, ty = order ? order.y + 0.85 : c.y + 1.1;
    if (!u.carry && !order) { u.state = "hold"; return; }
    const d = Math.hypot(tx - u.x, ty - u.y), step = FLAT_TILES * 0.8 * dt;
    if (d <= step) {
      u.x = tx; u.y = ty;
      if (u.carry) { this.deliver(u); if (u.once) this.setJob(u, null); u.state = "idle"; u.timer = -1; }
      return;
    }
    if (Math.abs(tx - u.x) > 0.01) u.facing = tx > u.x ? 1 : -1;
    u.x += ((tx - u.x) / d) * step; u.y += ((ty - u.y) / d) * step;
    this.walked(u, step);
    if (this.inWindow(u, 2)) {
      if (u.carry) this.walk(u, tx, ty, "deliver"); else { u.state = "idle"; u.timer = 0; }
      if (u.carry && u.path.length) u.state = "walk";
    }
  }
  /** 2026-12-07 restart #4: pick up one real load at a spot, then carry it home */
  private gatherAt(u: Unit, n: ResourceNode, dt: number) {
    u.timer += dt;
    if (u.timer < (PICK_MIN[n.type] ?? 6)) return;
    const take = Math.min(Math.floor(n.amount), LOAD_OF[n.type] ?? 1), res = NODE_KIND[n.type].gives;
    n.amount -= take;
    if (NODE_KIND[n.type].regrow) this.regrowing?.add(n);
    if (n.amount < n.max) this.taken.set(`${n.x + this.ox},${n.y + this.oy}`, [n.amount, this.game.s.t]);
    u.carry = { res, amt: take };
    u.node = undefined;
    const xp = n.type === "rock" ? XP.pickStones : n.type === "litter" ? XP.pickLeaves : XP.pickSticks;
    if (EMPTY) { const c0 = this.center(this.buildings[0]); maxFeat(this.game, "farthest", Math.hypot(n.x + 0.5 - c0.x, n.y + 0.5 - c0.y) * 10); } // restart #9: metres out
    this.game.gainXP(xp); this.popup(u.x, u.y - 1.1, `+${xp} XP`, "#9fd36a");
    const c = this.center(this.buildings[0]);
    this.walk(u, c.x + (this.game.random() - 0.5) * 1.6, c.y + 1.1 + this.game.random() * 0.3, "deliver");
  }
  /** 2026-12-07 restart #4: how fast someone walks from tile a toward point b, in tiles a game minute: Tobler's
   *  hiking function on the real slope, slowed by woods, rough ground, sand and snow */
  private realPace(x: number, y: number, tx: number, ty: number) {
    const W = this.w, i = Math.floor(y) * W + Math.floor(x), j = Math.floor(ty) * W + Math.floor(tx), H = this.heightM!;
    const run = Math.max(0.5, Math.hypot(tx - x, ty - y)) * 10;
    const slope = i >= 0 && j >= 0 && i < H.length && j < H.length ? (H[j] - H[i]) / run : 0;
    const snow = this.tint?.[i] === 4 || (this.env?.season === 3 && this.env.meanC < 0); // snow cover: the snowy ground, or a freezing winter
    // past about 45% people scramble, zigzag or go round: never slower than a slow climb
    return (FLAT_TILES * Math.max(0.15, tobler(slope) / tobler(0))) / groundDrag(this.tiles[i] ?? 2, snow);
  }
  /** restart #5: 1 XP for every 100 m walked */
  private walkedTiles = new Map<number, number>();
  private walked(u: Unit, tiles: number) {
    const w = (this.walkedTiles.get(u.id) ?? 0) + tiles, per = 100 / 10;
    if (w >= per) { this.game.gainXP(Math.floor(w / per) * XP.per100m); this.walkedTiles.set(u.id, w % per); } else this.walkedTiles.set(u.id, w);
  }
  inWindow(u: { x: number; y: number }, m = 0) { return u.x >= m && u.y >= m && u.x < this.w - m && u.y < this.h - m; }
  private nextNodeId() { let m = 0; for (const n of this.nodes) if (n.id > m) m = n.id; return m + 1; }
  private stashSeen() {
    const C = 64, W = this.w;
    for (let cy = Math.floor(this.oy / C); cy * C < this.oy + this.h; cy++) for (let cx = Math.floor(this.ox / C); cx * C < this.ox + W; cx++) {
      const key = `${cx},${cy}`;
      let chunk = this.farSeen.get(key);
      let any = false;
      for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
        const x = cx * C + i - this.ox, y = cy * C + j - this.oy;
        if (x < 0 || y < 0 || x >= W || y >= this.h) continue;
        if (this.seen[y * W + x]) { if (!chunk) chunk = new Uint8Array(C * C); chunk[j * C + i] = 1; any = true; }
      }
      if (any && chunk) this.farSeen.set(key, chunk);
    }
  }
  private unstashSeen() {
    const C = 64, W = this.w;
    for (const [key, chunk] of this.farSeen) {
      const [cx, cy] = key.split(",").map(Number);
      if ((cx + 1) * C <= this.ox || cx * C >= this.ox + W || (cy + 1) * C <= this.oy || cy * C >= this.oy + this.h) continue;
      for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
        if (!chunk[j * C + i]) continue;
        const x = cx * C + i - this.ox, y = cy * C + j - this.oy;
        if (x < 0 || y < 0 || x >= W || y >= this.h) continue;
        if (!this.seen[y * W + x]) { this.seen[y * W + x] = 1; this.seenCount++; }
      }
    }
  }
  private packFar(): [string, string][] {
    this.stashSeen();
    return [...this.farSeen].map(([k, c]) => [k, b64(c)]);
  }

  constructor(public game: Game, public surface: Surface = "earth", seed = Math.floor(Math.random() * 1e9), save?: WorldSave) {
    this.seed = save?.seed ?? seed;
    const size = save ? (save.size ? { w: save.size[0], h: save.size[1] } : OLD_MAP_SIZE[surface]) : MAP_SIZE[surface];
    for (const [k, a, t] of save?.taken ?? []) this.taken.set(k, [a, t]);
    if (save?.fire) this.fire = { ...save.fire };
    const map = surface === "earth" && EMPTY && earth() ? this.realMap(save) : generateMap(this.seed, surface, size);
    this.w = map.w; this.h = map.h;
    this.tiles = map.tiles;
    this.shade = map.shade;
    this.rock = map.rock;
    this.roads = new Uint8Array(this.w * this.h);
    this.wear = new Float32Array(this.w * this.h);
    this.blocks = map.blocks;
    // v0.329: Classic keeps only the original kinds of resource on the map
    // (the real Earth's trees, bushes and stones are scenery for now: nothing can gather them yet)
    this.nodes = this.origin ? map.nodes : CLASSIC ? map.nodes.filter((n) => CLASSIC_NODES.has(n.type)) : map.nodes;
    this.camp = map.camp;
    this.seen = new Uint8Array(this.w * this.h);
    this.riverIce = save?.ice ?? 0;
    for (const [k, v] of save?.far ?? []) this.farSeen.set(k, unb64(v, 64 * 64));
    if (this.origin && save) { this.unstashSeen(); }
    else if (save?.seen) this.loadSeen(save.seen);
    else if (save) { this.seen.fill(1); this.seenCount = this.seen.length; }
    else this.reveal(this.camp.x + 1, this.camp.y + 1, this.origin ? 45 : 7);
    if (save) {
      if (!this.origin) save.amounts.forEach((a, i) => { if (this.nodes[i]) this.nodes[i].amount = a; }); // the real Earth's spots come back from "taken"
      this.buildings = save.buildings;
      this.nextId = save.nextId;
      for (const [uid, a] of save.piles ?? []) this.piles.set(uid, { ...a });
      for (const id of save.found ?? []) this.found.add(id);
      for (const c of save.surveyed ?? []) this.surveyed.add(c);
      for (const [i, r] of save.roads ?? []) if (i >= 0 && i < this.roads.length) this.roads[i] = r;
      for (const u of save.units) this.units.push({ hp: 100, rest: 1, warm: 1, ...u, state: "idle", then: "idle", path: [], timer: 0, anim: this.game.random() * 10, facing: 1 });
    } else if (surface === "earth") {
      this.buildings.push({ uid: this.nextId++, kind: "camp", x: this.camp.x, y: this.camp.y });
      this.units.push(this.newUnit(this.nameFor(0), this.camp.x + 2.5, this.camp.y + 1.5));
      this.peopleEver = 1;
    } else {
      this.buildings.push({ uid: this.nextId++, kind: "lander", x: this.camp.x, y: this.camp.y });
    }
    for (const n of this.nodes) this.nodeById.set(n.id, n);
  }

  serialize(): WorldSave {
    return {
      seed: this.seed,
      amounts: this.nodes.map((n) => Math.round(n.amount * 10) / 10),
      buildings: this.buildings,
      units: this.units.map(({ id, name, x, y, job, once, building, hp, rest, warm, stiff, injured, sick, disease, fatal, treated, immune, vax }) => ({ id, name, x, y, job: once ? null : job, building, hp: Math.round(hp * 10) / 10, rest: Math.round(rest * 1000) / 1000, warm: Math.round(warm * 1000) / 1000, stiff: stiff && stiff > 0.005 ? Math.round(stiff * 1000) / 1000 : undefined, injured: injured && injured > 0 ? Math.round(injured) : undefined, sick: sick && sick > 0 ? Math.round(sick) : undefined, disease, fatal, treated, immune, vax })),
      nextId: this.nextId,
      piles: [...this.piles].filter(([, a]) => pileTotal(a) > 0.01).map(([uid, a]) => [uid, { ...a }]),
      found: this.found.size ? [...this.found] : undefined,
      surveyed: this.surveyed.size ? [...this.surveyed] : undefined,
      roads: this.roadList(),
      seen: this.origin ? undefined : this.seenCount >= this.seen.length ? undefined : this.packSeen(),
      win: this.origin ? [this.ox, this.oy] : undefined,
      far: this.origin ? this.packFar() : undefined,
      taken: this.origin ? (this.recordTaken(), [...this.taken].map(([k, [a, t]]) => [k, Math.round(a * 10) / 10, Math.round(t)] as [string, number, number])) : undefined,
      size: [this.w, this.h],
      ice: this.riverIce > 0.05 ? Math.round(this.riverIce * 10) / 10 : undefined,
      fire: this.fire ? { ...this.fire } : undefined,
    };
  }

  // ---------- the unknown ----------
  /** Lay eyes on everything within r tiles. Returns how many tiles were new. */
  reveal(cx: number, cy: number, r: number) {
    let n = 0;
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(this.w - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(this.h - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * this.w + x;
      if (this.seen[i] || (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r) continue;
      this.seen[i] = 1; n++;
      if (EMPTY && this.tiles[i] === 0 && this.origin) maxFeat(this.game, "sawWater", 1); // restart #9: a river, lake or sea in sight
    }
    if (n) { this.seenCount += n; this.seenVersion++; if (this.surface === "earth") this.onSee(n); }
    return n;
  }
  isSeen(x: number, y: number) { return this.seen[Math.floor(y) * this.w + Math.floor(x)] === 1; }
  /** share of the map seen, 0..1 */
  get explored() { return this.seenCount / this.seen.length; }
  /** how far a person can see: further from high ground, and for scouts */
  sightOf(u: Unit) {
    // 2026-12-07 restart: at true scale a person sees about 400 m over open land, 120 m in the woods
    if (this.origin) return this.tiles[Math.floor(u.y) * this.w + Math.floor(u.x)] === Tile.Forest ? 12 : 40;
    return (u.job === "scout" ? Math.min(12, Math.round(5 * this.game.jobMultiplier("scout")) + this.scoutKit) : 3) + (this.game.has("pathfinding") ? 1 : 0) + (u.job === "scout" && this.game.has("rafts") && this.gear.rafts ? 1 : 0); }
  /** v0.160: tiles a scout's skills and kit add: camping out with fire, a fire kit, warm clothes, water to carry, reading the land */
  get scoutKit() {
    if (this.surface !== "earth") return 0;
    const g = this.game, gear = this.gear;
    return (g.has("fire_drill") && gear.firedrills ? 1 : 0) + (g.has("strike_a_light") && gear.firekits ? 1 : 0) + (g.has("sewn_clothing") && this.clothed ? 1 : 0) + (g.has("water_skins") && gear.waterskins ? 2 : 0) + (g.has("reading_land") ? 1 : 0) + (g.has("bone_grease") && gear.pemmican ? PEMMICAN_TILES : 0) + (g.has("sails") && gear.sails ? SAIL_TILES : 0);
  }
  private sight(u: Unit) {
    const t = Math.floor(u.y) * this.w + Math.floor(u.x);
    if (this.lastTile.get(u.id) === t) return;
    this.lastTile.set(u.id, t);
    // seeing new land is worth a little: the unknown pulls you out of camp
    const n = this.reveal(u.x, u.y, this.sightOf(u));
    if (n && this.surface === "earth") this.game.gainXP(EMPTY ? n * (XP.perHectareSeen / 100) : n * 0.03); // restart: 1 XP a hectare of new land
  }
  private packSeen() {
    const b = new Uint8Array(Math.ceil(this.seen.length / 8));
    for (let i = 0; i < this.seen.length; i++) if (this.seen[i]) b[i >> 3] |= 1 << (i & 7);
    let str = ""; for (let i = 0; i < b.length; i++) str += String.fromCharCode(b[i]);
    return btoa(str);
  }
  private loadSeen(s: string) {
    const str = atob(s);
    for (let i = 0; i < this.seen.length; i++) if ((str.charCodeAt(i >> 3) >> (i & 7)) & 1) { this.seen[i] = 1; this.seenCount++; }
  }
  /** The nearest unknown land a scout can walk to: an unseen tile next to a seen one. */
  private pickFrontier(u: Unit): { x: number; y: number } | undefined {
    let best: { x: number; y: number } | undefined, bd = Infinity;
    const W = this.w;
    for (let y = 1; y < this.h - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (this.seen[i] || this.tiles[i] === Tile.Water || this.blocks(i)) continue;
      if (!(this.seen[i - 1] || this.seen[i + 1] || this.seen[i - W] || this.seen[i + W])) continue;
      // other scouts spread out; a little dice keeps them from all taking the same line
      let d = Math.hypot(x - u.x, y - u.y) + this.game.random() * 6;
      for (const o of this.units) if (o !== u && o.explore && Math.hypot(o.explore.x - x, o.explore.y - y) < 10) d += 25;
      if (d < bd) { bd = d; best = { x, y }; }
    }
    return best;
  }

  private newUnit(name: string, x: number, y: number): Unit {
    return { id: this.nextId++, name, x, y, job: null, state: "idle", then: "idle", path: [], timer: this.game.random() * 2, anim: this.game.random() * 10, facing: 1, hp: 100, rest: 1, warm: 1 };
  }

  /** everyone on this surface (there is no player character: you give the orders) */
  get workers() { return this.units; }

  /** One new person per level, arriving at camp (Earth only). */
  syncUnits() {
    if (this.surface !== "earth" || this.game.s.over) return;
    // newcomers only find a camp that still has someone in it
    if (this.workers.length + this.elsewhere() === 0 && this.game.s.dead > 0) return;
    while (this.workers.length + this.elsewhere() < this.game.workers) {
      // they walk in out of the wild, from somewhere you can see, rather than appearing in camp
      const hx = this.camp.x + 1 + (this.game.random() - 0.5) * 2, hy = this.camp.y + 2.2;
      let sx = hx, sy = hy;
      for (let k = 0; k < 12; k++) {
        // their own dice, so a newcomer's road in doesn't change anything else that happens
        const h = Math.sin((this.peopleEver * 13 + k) * 12.9898 + this.seed) * 43758.5453, r1 = h - Math.floor(h), h2 = Math.sin((this.peopleEver * 7 + k) * 78.233 + this.seed) * 12543.13, r2 = h2 - Math.floor(h2);
        const a = r1 * Math.PI * 2, d = EMPTY && this.origin ? 34 + r2 * 8 : 9 + r2 * 3; // restart #5: from the edge of the land you can see
        const x = Math.floor(hx + Math.cos(a) * d), y = Math.floor(hy + Math.sin(a) * d);
        if (x > 0 && y > 0 && x < this.w - 1 && y < this.h - 1 && this.tiles[y * this.w + x] !== Tile.Water && !this.blocks(y * this.w + x)) { sx = x + 0.5; sy = y + 0.5; break; }
      }
      const u = this.newUnit(this.nameFor(this.peopleEver++), sx, sy);
      this.units.push(u);
      if (sx !== hx && EMPTY && this.origin) {
        this.walk(u, hx, hy, "idle");
        // no way home from there (across water, say): they turn up at camp after all
        if (!u.path.length) { u.x = hx; u.y = hy; u.state = "idle"; u.then = "idle"; }
      }
      this.popup(u.x, u.y - 0.6, `${u.name} joins you`, "#e9a23b");
    }
  }

  /** Crew boarding a rocket: idle workers leave this surface. */
  takeCrew(n: number, ok: (name: string) => boolean = () => true): string[] | null {
    const idle = this.workers.filter((u) => !u.job && ok(u.name));
    if (idle.length < n) return null;
    const crew = idle.slice(0, n);
    this.units = this.units.filter((u) => !crew.includes(u));
    return crew.map((u) => u.name);
  }

  /** Crew arriving: they walk out of the lander / camp. */
  addCrew(names: string[], rehab: Record<string, number> = {}) {
    const c = this.storages()[0] ?? { x: this.camp.x, y: this.camp.y };
    names.forEach((name, i) => {
      const u = this.newUnit(name, c.x + 1 + (i - 1) * 0.6, c.y + 2.3);
      if (rehab[name] > 0) { u.injured = rehab[name]; u.hurtBy = "months in weightlessness"; }
      this.units.push(u);
      this.popup(u.x, u.y - 0.8, `${name} is here`, "#e9a23b");
    });
  }

  // ---------- queries ----------
  isRevealed(n: ResourceNode) { return this.game.has(NODE_KIND[n.type].revealedBy) && (!n.hidden || this.found.has(n.id)); }
  /** the rock under a tile */
  rockAt(x: number, y: number): Rock { return ROCKS[this.rock[Math.floor(y) * this.w + Math.floor(x)]] ?? ROCKS[0]; }
  canHarvest(n: ResourceNode) { return n.amount >= 1 && this.isRevealed(n) && this.game.has(NODE_KIND[n.type].requires) && (n.type !== "oil" || this.oilFlow(n) > 0) && (n.type !== "hive" || (this.env?.season === 1 || this.env?.season === 2)) && (n.type !== "nut" || this.nutsRipe); }
  /** v0.122: nuts drop in autumn, and lie for the gathering until the snow */
  get nutsRipe() { return !this.env || this.env.season === 2; }
  /** v0.95: share of a seep's oil already out */
  oilRecovered(n: ResourceNode) { return 1 - n.amount / Math.max(1, n.max); }
  /** the well's flow now against a fresh one (0 when what this colony can lift is all out) */
  oilFlow(n: ResourceNode) { return this.surface === "earth" ? wellFlow(this.oilRecovered(n), recoveryLimit(this.game.has), this.game.has("beam_pumps")) : 1; }
  tileAt(x: number, y: number) { return this.tiles[y * this.w + x]; }
  center(b: PlacedBuilding) { const s = BUILDING[b.kind].size; return { x: b.x + s / 2, y: b.y + s / 2 }; }
  jobCount(jobId: string) { return this.workers.filter((u) => u.job === jobId).length; }
  get idleWorkers() { return this.workers.filter((u) => !u.job || u.once).length; }
  strandedCount(jobId: string) { return this.workers.filter((u) => u.job === jobId && u.stranded).length; }
  jobsHere() { return JOBS.filter((j) => j.surface === this.surface && this.game.has(j.requires)); }
  private storages() { return this.buildings.filter((b) => BUILDING[b.kind].storage); }
  get efficiency() { return (this.surface === "moon" ? this.game.moonEfficiency * this.lunarPower : this.game.efficiency * (1 - this.waterTime) * (1 - this.knapTime) * (1 - this.grindTime)) * this.game.workMultiplier; }
  /** v0.124: what people carry water home in */
  get waterCarry() { const g = this.game; return g.has("pottery") ? "jar" : g.has("water_skins") ? "skin" : "none"; }
  /** v0.124: share of the working day spent walking to water and back (none once wells serve everyone) */
  get waterTime() {
    if (this.surface !== "earth" || !this.env || EMPTY) return 0; // restart: no thirst or water fetching yet
    if (this.game.has("wells") || (this.workers.length && this.wellCapacity >= this.workers.length)) return 0; // a well dug in camp
    return waterWalk(this.distToWater(this.camp.x + 1, this.camp.y + 1), WALK_SPEED, drinkL(this.env.meanC ?? 15), CARRY[this.waterCarry]);
  }
  /** v0.141: share of the working day spent grinding grain at the quern */
  get grindTime() { return this.surface === "earth" ? grindShare(this.game.s.diet?.grain ?? 0, quernOf((t) => this.game.has(t)), AWAKE_H) : 0; }
  /** v0.125: true when there was no stone left to knap fresh edges today */
  bluntEdges = false;
  /** v0.125: share of the working day spent knapping fresh edges */
  get knapTime() { return this.surface === "earth" && this.selfKnap ? knapShare((t) => this.game.has(t), AWAKE_H, this.bluntEdges, this.game.s.toolstone) : 0; }
  /** v0.149: everyone has a set of sewn clothes that isn't worn through (checked daily) */
  clothed = true;
  /** v0.147: out of hafted axes or projectile points (checked daily) */
  noAxes = false;
  /** v0.241: the Moon's miners have whole suits today */
  suited = true;
  private suitDay = -1;
  /** v0.246: the base's fuel cells had hydrogen and oxygen to burn today */
  fuelCelled = true;
  /** v0.251: the arrays had fresh cells to re-panel with today */
  panelled = true;
  /** v0.237: the woodcutters are felling with ground stone axes today */
  groundAxes = false;
  noPoints = false;
  /** v0.157: the best weapon the hunters have in hand today */
  huntWith: "bow" | "darts" | "spear" | "none" = "spear";
  /** v0.153: once a day the herd breeds, eats the grass or the winter fodder, and is culled to what the pastures carry */
  private tendHerd() {
    const g = this.game, s = g.s, e = this.env, pastures = s.builds.pasture ?? 0;
    const kind = herdOf(s.loc, g.has("crop_exchange"));
    if (!pastures || !kind || !e) return;
    const b = breedOf(kind.animal);
    if (s.herd == null) { s.herd = 0; s.herdFed = 1; }
    // each new pasture is stocked with a few head, caught or bartered
    if ((s.herdPens ?? 0) < pastures) { s.herd += FOUNDING_HEAD * (pastures - (s.herdPens ?? 0)); s.herdPens = pastures; }
    let fed = 1;
    if (e.growth < WINTER_GROWTH) {
      const need = s.herd * fodderKgDay(b) * (1 - e.growth / WINTER_GROWTH);
      // hay first, then leaf hay, then straw from the threshing floor
      const hay = Math.min(s.r.hay ?? 0, need), leaf = Math.min(s.r.leafhay ?? 0, need - hay), straw = Math.min(s.r.straw ?? 0, need - hay - leaf);
      s.r.hay -= hay; this.track("hay", -hay); if (leaf > 0) { s.r.leafhay -= leaf; this.track("leafhay", -leaf); } s.r.straw -= straw; this.track("straw", -straw);
      fed = need > 0 ? (hay + leaf + straw) / need : 1;
    }
    s.herdFed = fed;
    const d = herdDay(s.herd, pastures * PASTURE_HEAD, g.has("goats") ? b : { ...b, births: b.births * WILD_BIRTHS }, fed);
    s.herd = d.head;
    // v0.164: dung gathered from the pens onto the manure heap
    if (g.has("manuring") && s.herd > 0) { const kg = s.herd * b.liveKg * DUNG_PER_LIVE_KG * DUNG_GATHERED; this.track("manure", g.add("manure", kg)); }
    if (d.culled > 0.01) {
      const meat = d.culled * b.meatKg * 100, hides = d.culled * b.hideKg; // food units are 10 g
      this.track("food", g.add("food", meat)); this.track("hides", g.add("hides", hides)); this.track("bone", g.add("bone", hides * 1.5)); // v0.159: bone, about one and a half times the hide
    }
    if (d.starved > 0.2) g.log(`The ${kind.name} are going hungry: no hay or straw for the winter, and the weakest are dying. Herders make hay in summer; threshing gives straw.`, "bad");
  }
  /** v0.150: the potter's yield at each step: greenware dries slowly in cold and wet; the firing cracks some */
  potFactor(k: string, rec?: string) {
    const g = this.game, e = this.env;
    if (k === "greenware") return e ? dryRate(this.airC, e.weather) : 1;
    if (rec !== "fire") return 1;
    const loss = firingLoss((t) => g.has(t), e?.weather === "rain" || e?.weather === "storm", g.s.grade.temper ?? 0);
    return k === "pots" ? (1 - loss) / (1 - REF_FIRING_LOSS) : k === "wasters" ? loss / REF_FIRING_LOSS : 1;
  }
  /** v0.147: a trade's own tools: what a job loses without them */
  /** v0.155: what the colony's tools do for a trade. Woodcutters need a hafted axe for leverage, and better methods give
   *  keener axes; gatherers cut faster with finished tools from the knapping floor, by method; hunters need points. */
  /** v0.331: why a staffed building has stopped, when every worker in it is held up (null while anyone works) */
  /** v0.333: every stopped building and why, in one pass over the people (for the badges and the cycler) */
  stalls(): Map<number, string> {
    const why = new Map<number, string>(), ok = new Set<number>();
    for (const u of this.units) {
      if (u.building == null || u.state !== "station" || ok.has(u.building)) continue;
      const w = u.waiting ?? (u.timer > 0 ? undefined : "inputs");
      if (!w || w === "growing" || w === "fitting" || w === "debugging") { ok.add(u.building); why.delete(u.building); continue; }
      if (!why.has(u.building)) why.set(u.building, w);
    }
    return why;
  }
  stallOf(b: PlacedBuilding): string | null {
    let why: string | null = null;
    for (const u of this.units) {
      if (u.building !== b.uid || u.state !== "station") continue;
      // a station worker with no work in hand and no other reason is short of materials (as the people panel says)
      const w = u.waiting ?? (u.timer > 0 ? undefined : "inputs");
      if (!w || w === "growing" || w === "fitting" || w === "debugging") return null;
      why ??= w;
    }
    return why;
  }
  toolFactor(jobId: string) {
    if (CLASSIC) return 1; // v0.329: Classic has no tools to wear out
    if (this.surface === "moon") return jobId === "moonminer" || jobId === "regolithminer" ? (this.game.has("spacesuits") && this.suited ? SUITED : 1) * (this.screened ? SCREENED : 1) * (jobId === "regolithminer" && this.sintered ? SINTERED : 1) : jobId === "iceminer" && this.icebitted ? ICEBITTED : jobId === "lunarscientist" && this.beamed ? BEAMED : (jobId === "o2tech" || jobId === "watertech") && this.grown ? GROWN : 1;
    if (this.surface !== "earth") return 1;
    return this.toolFactor0(jobId) * (HARDENED_JOBS.has(jobId) && this.metalTooled && this.game.has("heat_treatment") ? HARDENED : 1);
  }
  private toolFactor0(jobId: string) {
    const g = this.game, has = (t: string) => g.has(t);
    // v0.167: iron tools in hand double what a gatherer brings in (the handMultiplier); without them, back to stone
    if (has("metal_tools") && METAL_JOBS.has(jobId) && !this.metalTooled) return 0.5;
    if (jobId === "miner" && has("bronze_working") && this.metalTooled) return METAL_PICK;
    if (jobId === "panner" && has("tin_prospecting")) return TIN_GRAVELS;
    if (jobId === "quarrier" && this.rollers) return (has("metal_tools") && !this.metalTooled ? 0.5 : 1) * ROLLERS;
    const metal = has("metal_tools"); // iron holds an edge: no more knapped tools to run short of
    if (jobId === "woodcutter") return metal ? (has("carpentry") && this.metalTooled ? SAWS : 1) : !has("hafting") || this.noAxes ? NO_AXE : (1 + EDGE_STEP * methodLevel(has)) * (this.groundAxes ? GROUND_AXE : 1);
    if (jobId === "gatherer") return metal ? 1 : has("stone_tools") && !this.selfKnap ? 1 + EDGE_STEP * methodLevel(has) : 1;
    const snare = g.has("snares") && this.gear.snares;
    if (jobId === "hunter") return (this.greenPick ? GREEN_PICK : 1) * (this.dogsAtHeel ? DOG_HUNT : 1) * (g.has("arrow_poison") && this.gear.poison && (this.huntWith === "bow" || this.huntWith === "darts") ? POISON_HUNT : 1) * (this.driving ? DRIVE_HUNT : 1) * (this.huntWith === "bow" ? BOW_HUNT : this.huntWith === "darts" ? DART_HUNT : this.huntWith === "none" ? NO_POINTS : 1) * (snare ? SNARE_HUNT : 1);
    if (jobId === "forager") return g.plantFactor * (snare ? SNARE_FORAGE : 1) * (g.has("digging_sticks") && this.gear.dig ? DIGSTICK_FORAGE : 1);
    // v0.204: thinkers keep count on tally sticks; thinkers and scholars reckon on wet clay
    if (jobId === "thinker") return (g.has("natural_philosophy") && this.gear.tablets ? TABLET_THINK : 1) * (g.has("counting") && this.gear.tally ? TALLY : 1) * (g.has("mathematics") && this.gear.reckon ? RECKON : 1) * this.radioFactor;
    if (jobId === "scholar") return (g.has("natural_philosophy") && this.gear.tablets ? TABLET_SCHOLAR : 1) * (g.has("telegraph") && this.gear.cells ? CELLED : 1) * (g.has("mathematics") && this.gear.reckon ? RECKON : 1) * (g.has("kerosene_lamps") && this.gear.lamps ? LAMPLIGHT : 1) * (g.has("incandescent_lamp") && this.gear.bulbs && g.gridShare > 0.5 ? BULBLIT : 1) * (g.has("experiment") && this.gear.glassware ? GLASSWARED : 1) * this.radioFactor;
    if (jobId === "naturalist") return g.has("experiment") && this.gear.airpumps ? AIRPUMPED : 1;
    // v0.255: NC machines cut with tool bits from the store
    if (jobId === "smith") return (g.has("numerical_control") && this.gear.toolbits ? NC_SMITH : 1) * (this.hammered ? STEAM_HAMMERED : 1);
    // v0.252: stone lamps for the evening's work
    if (jobId === "knapper" || jobId === "hideworker") return (g.has("fat_lamps") && this.gear.fatlamps && !g.has("kerosene_lamps") ? LAMPLIT : 1) * (jobId === "knapper" && g.has("soft_hammers") && this.gear.billets ? BILLETED : 1) * (jobId === "hideworker" && g.has("endscrapers") && this.gear.scrapers ? SCRAPED : 1);
    // v0.238: no lenses in store, no telescope bonus
    if (jobId === "stargazer") return (g.has("pendulum_clocks") && this.gear.regulators ? REGULATED : 1) * (g.has("astronomy") && this.gear.armillaries ? ARMILLARY : 1) * (g.has("lenses") && this.gear.lenses ? TELESCOPE : 1) * (g.has("astrophotography") && this.gear.plates ? PLATES : 1) * (g.has("reflecting_telescope") && this.gear.specula ? SPECULUM : 1) * (g.has("great_refractors") && this.gear.objectives ? REFRACTED : 1) * (g.has("radar") && this.gear.magnetrons && g.gridShare > 0.5 ? RADARED : 1) * (g.has("tracking_network") && this.gear.masers && g.gridShare > 0.5 ? MASERED : 1);
    if (jobId === "prospector") return (g.has("marine_chronometer") && this.gear.chronometers ? CHRONOED : 1) * (g.has("lenses") && this.gear.lenses ? HAND_LENS : 1) * (g.has("mine_surveying") && this.gear.instruments ? INSTRUMENTED : 1);
    if (jobId === "fisher") return (g.has("nets") && this.gear.nets ? NET_FISH : 1) * (this.tackle ? TACKLE_FISH : 1) * (g.has("sails") && this.gear.sails ? SAIL_FISH : 1) * (g.has("fish_traps") && this.gear.fishtraps ? TRAPPED : 1) * (g.has("harpoons") && this.gear.harpoons ? HARPOONED : 1) * (g.has("dugouts") && this.gear.canoes ? CANOED : 1);
    return 1;
  }
  /** v0.189: hafts re-set with birch tar today */
  tarred = false;
  /** v0.191: torches lit today, burning fat or sticks */
  torchlit = false;
  /** v0.194: drive lines built, kept up, and enough hunters to work them */
  driving = false;
  /** v0.190: ochre ground into today's tar */
  ochred = false;
  /** v0.146: true while people knap their own edges because the knapping floor isn't keeping up */
  selfKnap = true;
  /** v0.125: once a day, each worker knaps away a little stone. v0.146: unless the knapping floor's tools cover them */
  private knap() {
    const has = (t: string) => this.game.has(t), r = this.game.s.r;
    const wear = toolWearPerDay(has, this.game.s.toolstone) * this.workers.length;
    // v0.147: woodcutters wear out axes and hunters lose points, once there are axes and points to be had
    const cutters = has("hafting") ? this.workers.filter((u) => u.job === "woodcutter").length : 0, hunters = this.workers.filter((u) => u.job === "hunter").length;
    // v0.189: tar only helps while there is tar in store to re-set the heads with; ochre toughens the tar
    const tarNeed = (cutters + hunters) * TAR_KG_DAY;
    this.tarred = has("birch_tar") && cutters + hunters > 0 && (r.birchtar ?? 0) >= tarNeed;
    if (this.tarred) { r.birchtar -= tarNeed; this.track("birchtar", -tarNeed); }
    // v0.190: and ground ochre in the tar makes it set harder, while there is ochre in store
    const oNeed = (cutters + hunters) * OCHRE_KG_DAY;
    this.ochred = this.tarred && has("ochre") && (r.ochre ?? 0) >= oNeed;
    if (this.ochred) { r.ochre -= oNeed; this.track("ochre", -oNeed); }
    const tar = this.tarred ? TAR_KEEP * (this.ochred ? OCHRE_KEEP : 1) : 1, axeDay = AXE_KG_DAY * tar;
    // v0.237: ground axes first when there are enough of them; they last three times as long
    const gDay = GROUND_KG_DAY * tar;
    this.groundAxes = cutters > 0 && has("ground_axes") && (r.groundaxes ?? 0) >= cutters * gDay;
    if (this.groundAxes) { r.groundaxes -= cutters * gDay; this.track("groundaxes", -cutters * gDay); this.noAxes = false; }
    else {
      this.noAxes = cutters > 0 && (r.axes ?? 0) < cutters * axeDay;
      if (cutters && !this.noAxes) { r.axes -= cutters * axeDay; this.track("axes", -cutters * axeDay); }
    }
    // v0.157: hunters take the best weapon there is enough of, and wear it out; tar keeps points on their shafts
    const spend = (k: ResourceId, kg: number) => { r[k] -= kg; this.track(k, -kg); };
    const enough = (k: ResourceId, perDay: number) => (r[k] ?? 0) >= hunters * perDay;
    if (!hunters || has("metal_tools")) this.huntWith = "spear";
    else if (has("bow") && enough("bows", BOW_KG_DAY) && enough("arrows", ARROW_KG_DAY * tar)) { this.huntWith = "bow"; spend("bows", hunters * BOW_KG_DAY); spend("arrows", hunters * ARROW_KG_DAY * tar); }
    else if (has("spear_thrower") && enough("darts", DART_KG_DAY * tar)) { this.huntWith = "darts"; spend("darts", hunters * DART_KG_DAY * tar); }
    else if (enough("spears", SPEAR_KG_DAY)) { this.huntWith = "spear"; spend("spears", hunters * SPEAR_KG_DAY); }
    else this.huntWith = "none";
    this.noPoints = this.huntWith === "none";
    // v0.149: sewn clothes wear through in about a year of outdoor work
    if (has("sewn_clothing") && !this.game.s.firstClothes) { this.game.s.firstClothes = true; r.clothing = (r.clothing ?? 0) + 3 * Math.max(1, this.workers.length); } // the hides spent learning to sew made everyone a first set
    if (has("sewn_clothing")) { const need = this.workers.length * CLOTHES_KG_DAY; this.clothed = (r.clothing ?? 0) >= need; if (this.clothed) { r.clothing -= need; this.track("clothing", -need); } } else this.clothed = true;
    if (wear > 0 && (r.stonetools ?? 0) >= wear) { r.stonetools -= wear; this.track("stonetools", -wear); this.selfKnap = false; this.bluntEdges = false; return; }
    this.selfKnap = true;
    const need = stonePerDay(has, this.game.s.toolstone) * this.workers.length;
    if (need <= 0) { this.bluntEdges = false; return; }
    const had = r.stones ?? 0;
    r.stones = Math.max(0, had - need);
    this.bluntEdges = had < need;
  }
  /** v0.66: sunlight at the base, 0..1. A near-side base faces Earth, so its noon is at full moon and its midnight at new moon (a synodic month of 29.53 days). */
  get lunarSun() { const e = this.env; return e ? lunarSunAt(e.skyMs) : 1; }
  /** v0.66: how the base's power holds up: solar arrays by day; the two-week night is cold and dark unless there's a reactor or stored reactants */
  get lunarPower() {
    const sun = this.lunarSun, arrays = this.buildings.filter((b) => b.kind === "solarfarm").length, reactor = this.buildings.some((b) => b.kind === "moonreactor");
    const night = reactor ? 1 : this.game.has("fuel_cells") && this.fuelCelled ? 0.8 : 0.6;
    return sun * (1 + (this.game.has("solar_cells") && this.panelled ? ARRAY_PV : ARRAY_BASE) * arrays) + (1 - sun) * night + (reactor ? 0.1 : 0);
  }

  nodeAt(tx: number, ty: number) {
    return this.nodes.find((n) => n.x === tx && n.y === ty && n.amount >= 1 && this.isRevealed(n));
  }
  /** Stones carry their rock: the best edge-stone ever brought home sets how good stone tools are. */
  private noteToolstone(u: Unit, n: ResourceNode) {
    const k = n.type === "flint" ? KNAP.limestone : n.type === "obsidian" ? OBSIDIAN : KNAP[this.rockAt(n.x, n.y).id];
    if (!k) return;
    const g = this.game;
    if (g.s.toolstone == null || k.q > g.s.toolstone + 1e-9) {
      const first = g.s.toolstone == null;
      g.s.toolstone = k.q; g.s.toolstoneName = k.stone;
      this.popup(u.x, u.y - 1.2, `${k.stone}: ${knapName(k.q)} toolstone`, "#e9c46a");
      if (!first || k.q >= 0.65) g.log(`${u.name} brought back ${k.stone}: ${knapName(k.q)} stone for tools.${k.q < 1 ? " Flint in limestone country would be better." : ""}`, "good");
    }
  }
  /** Before anyone knows the plants, some of what is picked makes people sick. */
  private tasteRisk(u: Unit) {
    const g = this.game;
    if (g.has("plant_lore")) return;
    const p = g.has("foraging_lore") ? 0.01 : 0.03;
    if (g.random() >= p) return;
    u.hp -= 12; u.hurtBy = "eating something poisonous";
    this.popup(u.x, u.y - 1.2, `${u.name} ate something bad`, "#e2675c");
    g.log(`${u.name} ate the wrong berries and is sick. Foraging lore and plant lore teach which plants are safe.`, "bad");
  }
  /** the ore's grade and mineral now: deposits get leaner and turn from oxide to sulfide as they're worked */
  /** v0.86: a coal seam's heating value, MJ/kg, from the rock around it; the seam rises in rank as it is worked deeper (Hilt's law) */
  coalMJ(n: ResourceNode) { return seamMJ(this.rockAt(n.x, n.y).id, n.x, n.y) + 1.5 * (1 - n.amount / Math.max(1, n.max)); }
  /** heat in a kilo of fuel: coal by the rank of what is in store */
  fuelMJ(fuel: string) { return fuel === "coal" ? this.game.s.grade.coal ?? REF_COAL_MJ : fuel === "wood" ? FUEL_MJ.wood * (this.game.s.grade.wood ?? WOOD_REF_MJ) / WOOD_REF_MJ * this.woodHeat : FUEL_MJ[fuel]; }
  /** v0.98: heat from a kilo of the wood in store against air-dried wood, by how much water it still holds */
  get woodHeat() { return heatFactor(this.game.s.grade.woodM ?? 0.2, this.game.s.grade.wood ?? WOOD_REF_MJ); }
  /** v0.98: the woodpile seasons: it dries toward the moisture of the air in warm dry weather, and rain wets it again unless it is under a shed */
  private seasonWood(dt: number) {
    const g = this.game, e = this.env;
    if (!e || g.s.r.wood <= 0) return;
    const m = g.s.grade.woodM ?? GREEN_M, shed = g.has("woodsheds"), wet = e.weather === "rain" || e.weather === "storm" || e.weather === "snow";
    const target = wet && !shed ? 0.3 : airDryM(locationOf(g.s.loc).wetDays.reduce((a, d) => a + d, 0));
    const warm = 0.25 + 0.75 * Math.max(0, Math.min(1, e.meanC / 20)), rate = (wet && !shed ? 0.5 : warm * (shed ? SHED_SPEED : 1)) / DRY_DAYS;
    if (target < m || wet) g.s.grade.woodM = m + (target - m) * Math.min(1, (rate * dt) / DAY);
  }
  /** v0.89: the wood of a tree */
  woodOf(n: { x: number; y: number }) { return WOODS[treeKindAt(n.x, n.y, this.game.s.loc)] ?? WOODS.oak; }
  /** kilos felled an hour at this tree against the local forest's average */
  chopOf(n: { x: number; y: number }) { return chopRate(this.woodOf(n)) / localChop(this.game.s.loc); }
  gradeNow(n: ResourceNode) { return n.grade == null ? 0 : gradeAt(n.grade, n.amount / Math.max(1, n.max)); }
  /** v0.92: % phosphorus in the iron ore at a node, from its mineral */
  oreP(n: ResourceNode) { return ORE_P[this.mineralNow(n) ?? ""] ?? 0.2; }
  /** % phosphorus in the pig iron in store */
  get pigP() { return this.game.s.grade.pigP ?? 0.1; }
  mineralNow(n: ResourceNode) { return n.mineral ? mineralAt(n.mineral, n.amount / Math.max(1, n.max)) : undefined; }
  /** someone dug through into the primary ore */
  onZone: (n: ResourceNode, from: string, to: string) => void = () => {};
  private checkZone(n: ResourceNode, before: number) {
    if (!n.mineral || n.max <= 0) return;
    const a = mineralAt(n.mineral, before / n.max), b = mineralAt(n.mineral, n.amount / n.max);
    if (a !== b) this.onZone(n, a, b);
  }
  private byType?: Map<string, ResourceNode[]>;
  private regrowing?: Set<ResourceNode>;
  /** every node of one kind (the list is built once; node kinds only change when the map is made) */
  nodesOf(type: string) {
    if (!this.byType) { this.byType = new Map(); for (const n of this.nodes) { let l = this.byType.get(n.type); if (!l) this.byType.set(n.type, (l = [])); l.push(n); } }
    return this.byType.get(type) ?? [];
  }
  private buckets = new Map<string, ResourceNode[][]>();
  /** Nodes of one kind in square cells of BUCKET tiles, so the nearest can be found without looking at all of them. */
  private bucketsOf(type: string) {
    let b = this.buckets.get(type);
    if (!b) {
      const bw = Math.ceil(this.w / BUCKET), bh = Math.ceil(this.h / BUCKET);
      b = Array.from({ length: bw * bh }, () => []);
      for (const n of this.nodesOf(type)) b[Math.floor(n.y / BUCKET) * bw + Math.floor(n.x / BUCKET)].push(n);
      this.buckets.set(type, b);
    }
    return b;
  }
  /** The best node of a kind by score (distance plus penalties, never less than the distance), searching
   *  outward ring by ring and stopping once no further ring could beat it. */
  private nearestNode(type: string, x: number, y: number, score: (n: ResourceNode) => number) {
    const b = this.bucketsOf(type), bw = Math.ceil(this.w / BUCKET), bh = Math.ceil(this.h / BUCKET);
    const bx = Math.floor(x / BUCKET), by = Math.floor(y / BUCKET);
    let best: ResourceNode | undefined, bd = Infinity;
    for (let r = 0; r < Math.max(bw, bh); r++) {
      if (best && bd <= (r - 1) * BUCKET) break;
      for (let j = by - r; j <= by + r; j++) {
        if (j < 0 || j >= bh) continue;
        for (let i = bx - r; i <= bx + r; i++) {
          if (i < 0 || i >= bw || (Math.abs(i - bx) !== r && Math.abs(j - by) !== r)) continue;
          for (const n of b[j * bw + i]) { const d = score(n); if (d < bd) { bd = d; best = n; } }
        }
      }
    }
    return best;
  }
  /** a node you can see (the map hides what's under the unknown) */
  nodeSeenAt(tx: number, ty: number) { return this.isSeen(tx, ty) ? this.nodeAt(tx, ty) : undefined; }
  buildingAt(tx: number, ty: number) {
    return this.buildings.find((b) => { const s = BUILDING[b.kind].size; return tx >= b.x && ty >= b.y && tx < b.x + s && ty < b.y + s; });
  }
  /** px, py in tile units */
  unitAt(px: number, py: number) {
    let best: Unit | undefined, bd = 0.6;
    for (const u of this.units) { const d = Math.hypot(u.x - px, u.y - 0.35 - py); if (d < bd) { bd = d; best = u; } }
    return best;
  }

  // ---------- building ----------
  /** v0.148: what a building costs from the stores: straw thatches and binds in place of fibre where there is straw */
  buildCost(kind: string) {
    const c = { ...BUILDING[kind].cost }, straw = this.game.s.r.straw ?? 0;
    if (c.fiber && straw > 0) { const use = Math.min(straw, c.fiber); c.fiber -= use; c.straw = use; if (c.fiber <= 0) delete c.fiber; }
    return c;
  }
  canBuild(kind: string) {
    const b = BUILDING[kind];
    if (EMPTY && SHELTER[kind]) { // restart #7: shelter once the fire has been lit; the hut from 3 people
      const sh = SHELTER[kind];
      if (!b || this.fire?.litAt == null || this.game.population < (sh.people ?? 0) || !this.game.has(BUILD_IDEA[kind])) return false;
      return this.game.canAfford(this.buildCost(kind));
    }
    if (!b || b.surface !== this.surface || b.max === 0 || !this.game.has(b.requires) || !this.game.canAfford(this.buildCost(kind))) return false;
    if (b.needsBuilding && !this.game.s.builds[b.needsBuilding]) return false;
    return !(b.max && (this.game.s.builds[kind] ?? 0) >= b.max);
  }

  canPlace(kind: string, tx: number, ty: number) {
    const size = BUILDING[kind].size;
    const c = this.buildCenter(kind);
    if (Math.hypot(tx + size / 2 - c.x, ty + size / 2 - c.y) > this.buildRadius(kind)) return false;
    for (let y = ty; y < ty + size; y++) for (let x = tx; x < tx + size; x++) {
      if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return false;
      const t = this.tileAt(x, y);
      if (this.blocks(t) || (this.surface === "moon" && t === 0)) return false; // no building in water or in a crater
      if (this.buildingAt(x, y)) return false;
      if (ROADS[this.roads[y * this.w + x]]?.rail) return false; // never across a railway
      if (this.nodes.some((n) => n.x === x && n.y === y && n.amount >= 1 && this.isRevealed(n))) return false;
    }
    if (kind === "mineshaft" && !this.depositNear(tx, ty)) return false;
    if ((kind === "waterwheel" || kind === "waterworks") && !this.onBank(tx, ty)) return false;
    if (kind === "saltern" && this.rockAt(tx, ty).kind !== "sedimentary") return false;
    if (kind === "aqueduct" && !this.springFor(tx, ty)) return false;
    return true;
  }
  /** how far from the starting spot this can go, tiles (restart #6: the campfire stays by the pile) */
  buildRadius(kind: string | null) { return EMPTY && kind === "campfire" ? PLACE_TILES : EMPTY && kind && SHELTER[kind] ? SHELTER[kind].nearFire : BUILD_RADIUS; }
  /** where that radius is measured from: the pile, or for shelter (restart #7) the fire */
  buildCenter(kind: string | null) { const f = EMPTY && kind && SHELTER[kind] ? this.fireSpot : undefined; return f ? { x: f.x + 0.5, y: f.y + 0.5 } : { x: this.camp.x + 1, y: this.camp.y + 1 }; }
  /** a land tile with river or lake right beside it */
  onBank(x: number, y: number) {
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.blocks(this.tileAt(x + dx, y + dy)) && this.tileAt(x + dx, y + dy) === 0);
  }
  /** An ore or coal deposit next to this tile, for a mine shaft. */
  depositNear(x: number, y: number) {
    let best: ResourceNode | undefined, bd = Infinity;
    for (const n of this.nodes) {
      if (!SHAFT_DEPOSITS.includes(n.type) || !this.isRevealed(n) || Math.abs(n.x - x) > 1 || Math.abs(n.y - y) > 1) continue;
      if (this.buildings.some((b) => b.mine?.node === n.id)) continue; // one shaft per deposit
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  place(kind: string, tx: number, ty: number) {
    if (!this.canBuild(kind) || !this.canPlace(kind, tx, ty)) return false;
    const b = BUILDING[kind];
    this.game.pay(this.buildCost(kind));
    const pb: PlacedBuilding = { uid: this.nextId++, kind, x: tx, y: ty };
    const st = STRUCTURE[kind], g = this.game;
    if (st && this.surface === "earth") {
      pb.wear = 0;
      // masonry goes up in lime mortar when there's lime to spare
      const masonry = (b.cost.stones ?? 0) + (b.cost.bricks ?? 0);
      const lime = Math.ceil(masonry * MORTAR_LIME);
      if ((st.kind === "stone" || st.kind === "brick") && g.has("lime_mortar") && lime > 0 && g.s.r.lime >= lime) { g.s.r.lime -= lime; pb.mortar = true; pb.extra = { lime }; }
      const cement = b.size * b.size * 4;
      if (g.has("concrete") && g.s.r.cement >= cement && st.load >= 30) { g.s.r.cement -= cement; pb.footing = "concrete"; pb.extra = { ...pb.extra, cement }; }
      else if (g.has("foundations") && st.load >= 15) pb.footing = "stone";
    }
    if (DESIGNS[kind] && this.surface === "earth") pb.machine = { parts: defaultParts(kind), cond: Object.fromEntries(DESIGNS[kind].map((sl) => [sl.id, 1])) };
    if (kind === "mineshaft") {
      const n = this.depositNear(tx, ty)!;
      pb.mine = { node: n.id, depth: 0, water: 0, reserve: n.max * MINING.reserveMult, res: NODE_KIND[n.type].gives, grade: n.type === "coal" ? this.coalMJ(n) : n.grade != null ? this.gradeNow(n) : undefined, coal: n.type === "coal", p: NODE_KIND[n.type].gives === "ore" ? this.oreP(n) : undefined };
    }
    this.buildings.push(pb);
    this.game.s.builds[kind] = (this.game.s.builds[kind] ?? 0) + 1;
    if (EMPTY && SHELTER[kind]) {
      // restart #7: a building site; whoever is free comes to build it
      pb.work = SHELTER[kind].min;
      for (const [k, v] of Object.entries(this.buildCost(kind))) this.track(k as ResourceId, -v!);
      this.game.log(`A ${b.name.toLowerCase()} is marked out by the fire. Whoever is free will come and build it (about ${Math.round(SHELTER[kind].min / 60)} hours of work${kind === "hut" ? "; several can build at once" : ""}).`);
      this.popup(tx + 0.5, ty, `${b.name} site`, "#e6e4dc");
      this.game.onStructureChange();
      return true;
    }
    if (EMPTY && kind === "campfire") {
      // restart #6: the spot is marked and the stones and sticks set aside; someone free lays it, then drills for fire
      this.fire = { uid: pb.uid, stage: "lay", work: 0, kg: 0, ember: 0, tries: 0, burnt: 0, taken: FIRE_COST.sticks };
      this.track("sticks", -FIRE_COST.sticks); this.track("stones", -FIRE_COST.stones);
      this.game.log("A spot for the campfire is marked by the pile. Someone free will lay a ring of stones and stack the kindling, then try for fire with a hand drill.");
      this.popup(tx + 0.5, ty, "Campfire spot", "#e6e4dc");
      this.game.onStructureChange();
      return true;
    }
    this.game.gainXP(3);
    this.game.log(`Built ${aAn(b.name)} ${b.name.toLowerCase()}${this.surface === "moon" ? " on the Moon" : ""}.`);
    this.popup(tx + b.size / 2, ty, b.name, "#e6e4dc");
    this.game.onStructureChange();
    return true;
  }

  /** Take a building down. Its workers become free; `refund` is the share of the cost given back. */
  remove(b: PlacedBuilding, refund = 0.5) {
    const i = this.buildings.indexOf(b);
    if (i < 0 || BUILDING[b.kind].max === 0) return false;
    const def = BUILDING[b.kind];
    if (def.storage && this.storages().length <= 1) return false; // never remove the last place to drop loads
    for (const u of this.units) if (u.building === b.uid || u.haulFrom === b.uid) this.setJob(u, null);
    for (const [k, v] of Object.entries(this.piles.get(b.uid) ?? {})) this.game.add(k as ResourceId, v!, true);
    this.piles.delete(b.uid);
    if (this.fire?.uid === b.uid) { this.fire = undefined; this.fireLit = false; for (const u of this.units) if (u.chore) { u.chore = undefined; u.state = "idle"; u.timer = 0; u.path = []; } }
    this.buildings.splice(i, 1);
    this.game.s.builds[b.kind] = Math.max(0, (this.game.s.builds[b.kind] ?? 1) - 1);
    for (const [k, v] of Object.entries(def.cost)) this.game.s.r[k as ResourceId] += v! * refund;
    for (const [k, v] of Object.entries(b.extra ?? {})) this.game.s.r[k as ResourceId] += v! * refund;
    this.popup(b.x + def.size / 2, b.y, refund >= 1 ? "Undone" : "Demolished", "#e2675c");
    this.game.onStructureChange();
    return true;
  }

  /** Find a free spot near camp (used by tests). */
  autoPlace(kind: string) {
    if (!this.canBuild(kind)) return false;
    const c = { x: this.camp.x, y: this.camp.y };
    // firm ground first; soft ground only if there's nowhere else
    for (const firm of [true, false]) for (let r = 2; r < BUILD_RADIUS; r++) for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2;
      const tx = Math.round(c.x + Math.cos(ang) * r), ty = Math.round(c.y + Math.sin(ang) * r);
      if (this.canPlace(kind, tx, ty) && (!firm || this.overloadAt(kind, tx, ty) <= 1)) return this.place(kind, tx, ty);
    }
    return false;
  }

  /** Satellites launch straight from the pad. */
  launchSatellite() {
    if (!this.canBuild("satellite")) return false;
    const b = BUILDING.satellite;
    this.game.pay(b.cost);
    const g = this.game, alt = launchAlt(g.has), fuelled = g.has("station_keeping") && (g.s.r.hydrazine ?? 0) >= HYDRAZINE_PER_SAT, keep = fuelled ? KEEPING : 1;
    if (fuelled) { g.s.r.hydrazine -= HYDRAZINE_PER_SAT; this.track("hydrazine", -HYDRAZINE_PER_SAT); }
    g.s.sats ??= [];
    while (g.s.sats.length < (g.s.builds.satellite ?? 0)) g.s.sats.push({ life: orbitLife(600), keep: 1, n: g.s.sats.length + 1 });
    g.s.builds.satellite = (g.s.builds.satellite ?? 0) + 1;
    const n = (g.s.reentries ?? 0) + g.s.builds.satellite;
    g.s.sats.push({ life: orbitLife(alt) * keep, keep, n });
    g.gainXP(5);
    this.rocketFx("satellite");
    g.log(`Satellite ${n} reaches orbit at ${alt} km: it should stay up about ${num0(orbitLife(alt) * keep)} years${keep > 1 ? " with its thrusters holding the orbit" : g.has("station_keeping") ? ", with dry thruster tanks: there was no hydrazine" : ""}.`, "good");
    this.game.onStructureChange();
    return true;
  }

  rocketFx(kind: string, fail = false, land?: boolean | "crash") {
    const pad = this.buildings.find((x) => x.kind === "launchpad");
    if (!pad) return;
    const c = this.center(pad);
    this.launches.push({ kind, t: 0, x: c.x, y: c.y, fail, land });
  }

  // ---------- orders ----------
  /** Used by tests: give a job to the idle worker nearest camp, or take one away. */
  assign(jobId: string, delta: number) {
    const job = JOB[jobId];
    if (!job || job.surface !== this.surface || !this.game.has(job.requires)) return false;
    const pool = delta > 0 ? this.workers.filter((u) => !u.job || u.once) : this.workers.filter((u) => u.job === jobId && !u.once);
    if (!pool.length) return false;
    const c = this.camp;
    pool.sort((a, b) => (a.once ? 1000 : 0) + Math.hypot(a.x - c.x, a.y - c.y) - (b.once ? 1000 : 0) - Math.hypot(b.x - c.x, b.y - c.y));
    this.setJob(pool[0], delta > 0 ? jobId : null);
    return true;
  }

  setJob(u: Unit, jobId: string | null) {
    if (u.carry) this.deliver(u);
    u.chore = undefined; u.site = undefined;
    u.job = jobId;
    u.vehicle = undefined; u.shed = undefined; u.railBack = undefined;
    u.orderNode = undefined;
    u.once = false;
    u.node = undefined;
    u.building = undefined;
    u.haulFrom = undefined;
    u.survey = undefined;
    u.waiting = undefined;
    u.stranded = false;
    u.state = "idle";
    u.path = [];
    u.timer = 0;
    if (jobId) this.popup(u.x, u.y - 1, JOB[jobId].name, JOB[jobId].color);
  }

  /** The job someone would do at this resource, if any. */
  jobForNode(node: ResourceNode) { return this.jobsHere().find((j) => j.nodes?.includes(node.type)); }

  /** The jobs that are done at this kind of building. */
  jobsAt(kind: string) {
    return this.jobsHere().filter((j) => j.stations?.includes(kind));
  }

  /** People at work in a building. */
  workersAt(uid: number) { return this.units.filter((u) => u.building === uid && u.job && JOB[u.job].stations); }

  /** Click on a resource: the nearest free person goes to work it. Returns a short note for the UI. */
  send(tx: number, ty: number): string {
    const node = this.nodeAt(tx, ty);
    if (!node) return "";
    const job = this.jobForNode(node);
    if (!job || !this.canHarvest(node)) return `Needs ${needsName(node)}`;
    if (this.dark && !this.inLight(node.x + 0.5, node.y + 0.5)) return this.fireLit ? "Too dark out there: only inside the firelight" : "Too dark to find anything until morning";
    // v0.180: anyone without a chosen job will go; someone already out on a one-off errand is turned round if nobody else is free
    const free = this.units.filter((u) => (!u.job || u.once) && !(EMPTY && (u.state === "sleep" || u.then === "sleep")));
    if (!free.length) return EMPTY && this.units.every((u) => u.state === "sleep" || u.then === "sleep") ? "Everyone is asleep until morning" : "Nobody is free. Stop someone's work first.";
    // someone tending the fire is asked last
    free.sort((a, b) => (a.once ? 1000 : 0) + (a.chore ? 500 : 0) + Math.hypot(a.x - node.x, a.y - node.y) - (b.once ? 1000 : 0) - (b.chore ? 500 : 0) - Math.hypot(b.x - node.x, b.y - node.y));
    const u = free[0];
    this.setJob(u, job.id);
    u.orderNode = node.id; u.once = true;
    return `${u.name}: ${job.verb.toLowerCase()}`;
  }

  /** v0.180: keep someone at the errand they were sent on, as their job */
  keepAt(u: Unit) { if (!u.once) return false; u.once = false; return true; }
  /** Put someone to work in a particular building. */
  assignTo(u: Unit, b: PlacedBuilding, jobId?: string) {
    const job = jobId ? JOB[jobId] : this.jobsAt(b.kind)[0];
    if (!job || !job.stations?.includes(b.kind)) return false;
    if (this.workersAt(b.uid).filter((x) => x !== u).length >= (BUILDING[b.kind].capacity ?? 0)) return false;
    this.setJob(u, job.id);
    u.building = b.uid;
    return true;
  }

  /** Point someone at a particular resource with the job that fits it. */
  sendTo(u: Unit, node: ResourceNode) {
    const job = this.jobForNode(node);
    if (!job || !this.canHarvest(node)) return false;
    const keep = !!u.job && !u.once && u.job === job.id; // already at this work on purpose: just point them here
    this.setJob(u, job.id);
    u.orderNode = node.id; u.once = !keep;
    return true;
  }

  private walk(u: Unit, x: number, y: number, then: Then) {
    const p = findPath(this.walkTiles(), this.w, this.h, this.blocks, u.x - 0.5, u.y - 0.5, x - 0.5, y - 0.5, this.roadCost);
    u.path = p ? p.map(([px, py]) => [px + 0.5, py + 0.5] as [number, number]) : [];
    if (u.path.length) u.path[u.path.length - 1] = [x, y];
    u.state = "walk";
    u.then = then;
    u.timer = 0;
  }

  // ---------- restart #6: the campfire ----------
  /** after nightfall: the sun well down and the sky dark (restart #6) */
  get dark() { return EMPTY && !!this.env && this.env.light < 0.1; }
  /** the campfire building, if there is one */
  get fireSpot() { return this.fire ? this.buildings.find((b) => b.uid === this.fire!.uid) : undefined; }
  /** inside the light of a burning fire */
  inLight(x: number, y: number) {
    const b = this.fire?.stage === "lit" ? this.fireSpot : undefined;
    return !!b && Math.hypot(x - b.x - 0.5, y - b.y - 0.5) <= (this.game.has("r_torch") ? TORCH_TILES : LIGHT_TILES) + 0.5;
  }
  /** the evening and night (and any cold day): the fire is kept burning, not banked */
  private get fireWanted() {
    const e = this.env;
    if (!e) return true;
    return this.night || e.timeOfDay > e.sunset - 1 / 24 || e.timeOfDay < e.sunrise || this.airC < COLD_DAY_C;
  }
  /** kg of wood an hour the fire is burning right now */
  get fireRate() { return this.fire?.stage === "lit" ? (this.fireWanted || (EMPTY && !this.game.has("r_embers")) ? BURN_KGH : BANK_KGH) : 0; }
  /** hours of wood left on the fire at the current rate */
  get fireHours() { const r = this.fireRate || BURN_KGH; return (this.fire?.kg ?? 0) / r; }
  /** hours until people get up again */
  private hoursToWake() {
    const e = this.env;
    if (!e) return 8;
    const wake = Math.min(7.5 / 24, Math.max(5 / 24, e.sunrise - 0.5 / 24));
    return (((wake - e.timeOfDay) % 1 + 1) % 1) * 24;
  }
  /** take sticks off the pile for the fire */
  private fireSticks(n: number) {
    const k = Math.min(n, Math.floor(this.game.s.r.sticks));
    if (k <= 0) return 0;
    this.game.s.r.sticks -= k; this.track("sticks", -k);
    this.fire!.taken = (this.fire!.taken ?? 0) + k;
    return k;
  }
  private burnLog(kg: number) { const f = this.fire!; f.kg = Math.max(0, f.kg - kg); f.burnt += kg / STICK_KG; }
  /** burn the wood, let it die to embers and go cold, and let the weather at it */
  private updateCampfire(dt: number) {
    const f = this.fire, e = this.env;
    if (!f) { if (EMPTY) this.fireLit = false; return; }
    if (f.stage === "lit") {
      this.burnLog((this.fireRate * dt) / 60);
      const wet = e ? douseChance(e.weather, e.intensity, f.kg) : 0;
      if (wet > 0 && this.game.random() < (wet * dt) / 60) {
        f.stage = "cold"; f.ember = 0;
        this.game.log(`The ${e!.weather === "storm" ? "storm" : e!.weather} put the campfire out. It will need the drill again once it eases.`);
        this.onFire("out");
      } else if (f.kg <= 0) { f.stage = "embers"; f.ember = EMBER_H; this.onFire("embers"); }
    } else if (f.stage === "embers") {
      if (f.kg > 0) { f.stage = "lit"; }
      else { f.ember -= dt / 60; if (f.ember <= 0) { f.stage = "cold"; f.ember = 0; this.game.log("The campfire's embers have gone cold. Someone will have to drill for fire again."); this.onFire("out"); } }
    }
    this.fireLit = f.stage === "lit";
  }
  /** a free person looks after the fire if it needs it: lay it, put kindling or sticks on, or drill for fire */
  private fireChore(u: Unit) {
    const f = this.fire!, b = this.fireSpot;
    if (!b || !this.inWindow(u) || u.carry) return false;
    const other = (c: Unit["chore"]) => this.units.some((o) => o !== u && o.chore === c);
    let chore: Unit["chore"];
    const pile = Math.floor(this.game.s.r.sticks);
    if (f.stage === "lay") chore = other("lay") ? undefined : "lay";
    else if (f.stage === "cold") {
      // relight in the evening or on a cold day (the first fire straight away), with kindling on it first
      const want = !f.litAt || this.fireWanted || (this.env ? this.env.timeOfDay > this.env.sunset - 2 / 24 : true);
      if (!want || other("light") || other("feed")) chore = undefined;
      else if (f.kg < KINDLING * STICK_KG) chore = pile >= 1 ? "feed" : undefined;
      else chore = "light";
    } else if (pile >= 1 && !other("feed")) {
      const left = f.stage === "embers" ? 0 : f.kg / (this.fireRate || BANK_KGH);
      if (left < FEED_BELOW_H) chore = "feed";
    }
    if (!chore) return false;
    u.chore = chore;
    const a = this.game.random() * Math.PI * 2;
    this.walk(u, b.x + 0.5 + Math.cos(a) * 0.9, b.y + 0.9 + Math.sin(a) * 0.45, "chore");
    if (!u.path.length) u.state = "chore";
    return true;
  }
  /** restart #6/#7: what a free person does at camp without being told: the fire first, then building */
  private chores(u: Unit) { return (!!this.fire && this.fireChore(u)) || this.siteChore(u); }
  /** building sites waiting for work */
  get sites() { return this.buildings.filter((b) => (b.work ?? 0) > 0); }
  private siteChore(u: Unit) {
    if (!this.inWindow(u) || u.carry || this.night) return false;
    const s = this.sites.filter((b) => this.units.filter((o) => o !== u && o.site === b.uid).length < BUILDERS_MAX)
      .sort((a, b) => Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0];
    if (!s) return false;
    u.chore = "build"; u.site = s.uid;
    const n = this.units.filter((o) => o.site === s.uid).length, a = n * 2.1 + 0.4;
    this.walk(u, s.x + 0.5 + Math.cos(a) * 0.8, s.y + 1 + Math.sin(a) * 0.3, "chore");
    if (!u.path.length) u.state = "chore";
    return true;
  }
  private buildStep(u: Unit, dt: number) {
    const b = this.buildings.find((x) => x.uid === u.site), g = this.game;
    if (!b || !(b.work! > 0)) { u.chore = undefined; u.site = undefined; u.state = "idle"; u.timer = -1; return; }
    b.work = b.work! - dt;
    // XP for every hour of building
    u.timer += dt;
    if (u.timer >= 60) { u.timer -= 60; g.gainXP(XP.buildHour); this.popup(u.x, u.y - 1.1, `+${XP.buildHour} XP`, "#9fd36a"); }
    if (b.work! > 0) return;
    b.work = undefined;
    const name = BUILDING[b.kind].name, xp = b.kind === "hut" ? XP.builtHut : XP.builtLeanto, who = this.units.filter((o) => o.site === b.uid);
    g.gainXP(xp); this.popup(b.x + 0.5, b.y - 0.8, `${name} built · +${xp} XP`, "#ffd27a");
    addFeat(g, `built:${b.kind}`);
    g.log(`${who.map((o) => o.name).join(" and ")} finished the ${name.toLowerCase()}. It sleeps ${SHELTER[b.kind].sleeps}.`, "good");
    for (const o of who) { o.chore = undefined; o.site = undefined; o.state = "idle"; o.timer = -1; }
    this.onBuilt(b);
    g.onStructureChange();
  }
  /** restart #7: finished shelters and who sleeps in each (people in order fill the roofs) */
  roofOf(u: Unit): PlacedBuilding | undefined {
    if (!EMPTY) return undefined;
    const roofs = this.buildings.filter((b) => SHELTER[b.kind] && !(b.work! > 0));
    let i = this.units.indexOf(u);
    for (const b of roofs) { const n = SHELTER[b.kind].sleeps; if (i < n) return b; i -= n; }
    return undefined;
  }
  /** beds under a roof */
  get roofs() { return this.buildings.reduce((a, b) => a + (SHELTER[b.kind] && !(b.work! > 0) ? SHELTER[b.kind].sleeps : 0), 0); }
  private choreStep(u: Unit, dt: number) {
    if (u.chore === "build") { this.buildStep(u, dt); return; }
    const f = this.fire, b = this.fireSpot, g = this.game;
    const done = () => { u.chore = undefined; u.state = "idle"; u.timer = -1; };
    if (!f || !b) { done(); return; }
    if (u.chore === "lay") {
      if (f.stage !== "lay") { done(); return; }
      f.work += dt;
      if (f.work < LAY_MIN) return;
      f.stage = "cold"; f.work = 0; f.kg = FIRE_COST.sticks * STICK_KG; // the kindling and the first armful of fuel
      g.gainXP(XP.layFire); this.popup(b.x + 0.5, b.y - 0.6, `Fire laid · +${XP.layFire} XP`, "#e9a23b");
      g.log(`${u.name} laid a ring of ${FIRE_COST.stones} stones and stacked the kindling. Now for fire.`);
      this.onFire("laid");
      done(); return;
    }
    if (u.chore === "feed") {
      u.timer += dt;
      if (u.timer < 2) return;
      // an armful at most, enough to lay kindling on a cold hearth, or to see the fire through the next few hours
      const want = f.stage === "cold" ? Math.ceil((KINDLING * STICK_KG - f.kg) / STICK_KG) : Math.ceil(((this.fireWanted ? BURN_KGH : BANK_KGH) * 3 - f.kg) / STICK_KG);
      const n = this.fireSticks(Math.max(1, Math.min(FEED_STICKS, want)));
      if (n) {
        f.kg += n * STICK_KG; if (f.stage === "embers") f.stage = "lit";
        g.gainXP(n * XP.feedStick); this.popup(b.x + 0.5, b.y - 0.6, `${n} sticks on the fire · +${n * XP.feedStick} XP`, "#e9a23b");
        this.onFire("fed");
      }
      done(); return;
    }
    if (u.chore === "light") {
      if (f.stage !== "cold" || f.kg < KINDLING * STICK_KG) { done(); return; }
      if (!f.need) f.need = DRILL_MIN[0] + g.random() * (DRILL_MIN[1] - DRILL_MIN[0]);
      f.work += dt;
      if (f.work < f.need) return;
      f.work = 0; f.need = undefined; f.tries++;
      const e = this.env, p = e ? drillChance(e.weather, e.intensity, e.wind) : 0.6;
      if (g.random() < p) {
        f.stage = "lit"; this.burnLog(KINDLING * STICK_KG); f.kg = Math.max(f.kg, 0.5);
        const first = !f.litAt; f.litAt ??= g.s.t;
        addFeat(g, "fireLit");
        if (e && (e.weather === "rain" || e.weather === "storm" || e.weather === "snow" || e.wind > 6)) addFeat(g, "foulLight"); // restart #9: lit against the weather
        g.gainXP(XP.drillTry + XP.fireLit); this.popup(b.x + 0.5, b.y - 0.8, `Fire! · +${XP.drillTry + XP.fireLit} XP`, "#ffb347");
        g.log(first ? `${u.name} drilled an ember into the tinder and blew it into flame${f.tries > 1 ? ` on try ${f.tries}` : ""}. The first fire burns by the pile.` : `${u.name} got the campfire going again.`, "good");
        this.onFire("lit"); this.fireLit = true;
        done();
      } else {
        g.gainXP(XP.drillTry); this.popup(b.x + 0.5, b.y - 0.6, `No ember${e && (e.weather === "rain" || e.weather === "storm" || e.weather === "snow") ? " (too wet)" : e && e.wind > 8 ? " (too windy)" : ""} · +${XP.drillTry} XP`, "#d9c7a0");
        this.onFire("fail");
        // keep at it, unless it's time for bed
        if (this.night) done();
      }
    }
  }
  /** the first to bed puts the night's wood on: enough to burn till morning, if the pile has it */
  private nightWood(u: Unit) {
    const f = this.fire!, b = this.fireSpot;
    if (!b || (f.stage !== "lit" && f.stage !== "embers")) return;
    const need = Math.ceil((this.hoursToWake() * BURN_KGH - f.kg) / STICK_KG);
    if (need < 3) return;
    const n = this.fireSticks(need);
    if (!n) return;
    f.kg += n * STICK_KG; if (f.stage === "embers") f.stage = "lit";
    this.game.gainXP(n * XP.feedStick); this.popup(b.x + 0.5, b.y - 0.6, `${n} sticks for the night · +${n * XP.feedStick} XP`, "#e9a23b");
    if (n < need) this.game.log(`${u.name} put the last ${n} sticks on the fire for the night: not enough to last till morning.`);
    this.onFire("fed");
  }
  /** a night on the cold ground without a fire leaves people stiff; moving about, and a fire, work it off */
  private stiffen(u: Unit, dt: number, asleep: boolean, air: number) {
    const b = this.fireLit ? this.fireSpot : undefined, near = !!b && Math.hypot(u.x - b.x - 0.5, u.y - b.y - 0.5) <= WARM_TILES;
    if (asleep) {
      // restart #7: what a sleeper feels: the air, plus the fire close by, plus a roof; rain or snow soaks anyone in the open
      const roof = this.roofOf(u), inside = !!roof && Math.hypot(u.x - roof.x - 0.5, u.y - roof.y - 0.8) < 1.5, e = this.env;
      const wet = !inside && !!e && (e.weather === "rain" || e.weather === "storm" || e.weather === "snow") && e.intensity > 0.2;
      if (wet) u.rest = Math.max(0, u.rest - (dt / (NEEDS.sleepHours * 60)) * WET_REST);
      u.roofed = inside;
      const felt = air + (near ? FIRE_C : 0) + (inside ? SHELTER[roof!.kind].warm + (this.game.has("r_bedding") ? BEDDING_ROOF_C : 0) : 0) - (wet ? WET_C : 0);
      if (inside && e && (e.weather === "rain" || e.weather === "storm" || e.weather === "snow") && e.intensity > 0.2) maxFeat(this.game, "dryStorm", 1); // restart #9: dry under a roof through foul weather
      const s = stiffFrom(felt); if (s > (u.stiff ?? 0)) u.stiff = s;
      return;
    }
    if (!u.stiff) return;
    u.stiff = Math.max(0, u.stiff - dt / (near ? STIFF_FIRE_MIN : STIFF_WEAR_H * 60));
    if (u.stiff <= 0) u.stiff = undefined;
  }

  // ---------- simulation ----------
  /** Is it time to sleep? Wake around dawn (not before 5:00), bed a couple of hours after dark (by 23:00). */
  get night() {
    const e = this.env;
    if (!e) return false;
    const wake = Math.min(7.5 / 24, Math.max(5 / 24, e.sunrise - 0.5 / 24));
    // v0.51: gas and electric light keep people at work later into the evening
    return e.timeOfDay < wake || e.timeOfDay >= this.bedTime(this.evenLight);
  }
  /** time of day people go to bed, given the hours of light they have after dark (as a fraction of a day) */
  private bedTime(lit: number) {
    const e = this.env!;
    return Math.max(20.5 / 24, Math.min(23 / 24 + lit * 0.66, e.sunset + 2.5 / 24 + lit));
  }
  /** v0.97: beeswax candles light the evening when there's no gas or electric light */
  get candles() {
    const g = this.game;
    return this.surface === "earth" && g.has("beekeeping") && g.s.r.wax > 0.01 && !g.has("incandescent_lamp") && !(g.has("gas_lighting") && g.s.r.gas > 0.5);
  }
  /** extra light after dark, as a fraction of a day: gas and electric light 1.5 h, candles 1 h */
  get evenLight() {
    const g = this.game;
    if (this.surface !== "earth") return 0;
    if (g.has("incandescent_lamp") || (g.has("gas_lighting") && g.s.r.gas > 0.5)) return 1.5 / 24;
    return this.candles ? CANDLE.hours / 24 : 0;
  }
  /** v0.108: whether the glasshouse pipes are hot (coal on hand to hold them at temperature) */
  glassHeated = false;
  /** coal the glasshouses burned a game minute, for the UI */
  glassCoal = 0;
  /** the daily mean inside the glasshouses, °C */
  get glassC() {
    const e = this.env;
    if (!e) return 15;
    return insideC(e.meanC, Math.min(1, e.daylight * 2), e.weather !== "clear", this.glassHeated);
  }
  /** v0.108: hot-water pipes burn coal to keep the glasshouses at 14 °C when it is cold outside */
  private heatGlass(dt: number) {
    const g = this.game, e = this.env;
    this.glassCoal = 0;
    const n = this.buildings.filter((b) => b.kind === "glasshouse").length;
    if (!n || !e || !g.has("hot_water_heating")) { this.glassHeated = false; return; }
    const passive = insideC(e.meanC, Math.min(1, e.daylight * 2), e.weather !== "clear", false);
    const need = n * COAL_PER_K_DAY * Math.max(0, HEATED_C - passive) * dt / DAY;
    if (need <= 0) { this.glassHeated = true; return; }
    const take = Math.min(need, g.s.r.coal);
    if (take > 0) { g.s.r.coal -= take; this.track("coal", -take); }
    this.glassCoal = take / dt;
    this.glassHeated = take >= need * 0.95;
  }
  /** v0.109: what the ice houses can hold */
  get iceRoom() { return this.buildings.filter((b) => b.kind === "icehouse").length * ICEHOUSE_KG; }
  /** v0.109: where ice can be had right now: "river" when the ice will bear a cutter, "pools" on a clear cold night with the know-how */
  get iceSource(): "river" | "pools" | undefined {
    const e = this.env;
    if (!e || this.surface !== "earth") return undefined;
    if (this.riverIce >= ICE.foot) return "river";
    if (this.game.has("yakhchal") && nightFreeze(this.airC, e.weather === "clear", e.light < 0.1)) return "pools";
    return undefined;
  }
  /** v0.109: packed ice slowly melts, faster in summer and when it chills the larder */
  private meltIce(dt: number) {
    const s = this.game.s, e = this.env;
    if (!s.iceKg || !e) return;
    const room = this.iceRoom;
    if (room <= 0) { s.iceKg = 0; return; }
    s.iceKg = Math.min(s.iceKg, room);
    s.iceKg -= s.iceKg * iceLoss(e.meanC) * (s.r.food + s.r.milk > 1 ? 1.3 : 1) * dt / DAY;
    if (s.iceKg < 1) { s.iceKg = 0; this.game.log("The last of the ice has melted in the ice house. The larder is warm until next winter's harvest.", "bad"); }
  }
  /** v0.97: how freely the bees fly and the nectar flows, 0..1: warm (above about 10 °C), dry, and something in flower */
  get nectarFlow() {
    const e = this.env;
    if (!e || this.surface !== "earth") return 0;
    if (e.weather === "rain" || e.weather === "storm" || e.weather === "snow") return 0;
    const warm = Math.max(0, Math.min(1, (this.airC - 10) / 8));
    return warm * Math.max(0, Math.min(1, e.growth));
  }
  /** air temperature, °C (the Moon's people live in suits and domes) */
  get airC() { return this.env ? this.env.kelvin - 273.15 : 15; }
  /** How weather slows work outdoors: rain, storms, snow, deep cold and heat. */
  get outdoorFactor() {
    const e = this.env;
    if (!e || this.surface === "moon") return 1;
    let f = 1;
    if (e.weather === "rain") f *= 1 - 0.15 * e.intensity;
    else if (e.weather === "storm") f *= 1 - 0.5 * e.intensity;
    else if (e.weather === "snow") f *= 1 - 0.25 * e.intensity * (this.game.has("snowshoes") && this.gear.snowshoes ? SNOWSHOD : 1);
    const c = this.airC;
    const furs = this.game.has("sewn_clothing") && this.clothed; // v0.51: tailored furs keep hands working in the cold (v0.149: while there are clothes to wear)
    if (c < 0) f *= c < -15 ? (furs ? 0.8 : 0.65) : (furs ? 0.93 : 0.85);
    else if (c > 35) f *= 0.75;
    return f;
  }
  /** how many people this surface has beds for */
  get beds() {
    let n = this.surface === "earth" ? 1 : 0;
    for (const b of this.buildings) n += BUILDING[b.kind].housing ?? 0;
    return n;
  }

  tick(dt: number) {
    if (this.surface === "moon") { const d = Math.floor(this.game.s.t / DAY); if (d !== this.suitDay) { this.suitDay = d; this.wearSuits(); } }
    if (this.surface === "earth") { this.updateMud(dt); this.updateWater(dt); this.updateFields(dt); this.updateWear(dt); this.updateFire(); this.updateLightning(); this.seasonWood(dt); this.heatGlass(dt); this.meltIce(dt); this.drawReservoir(dt); this.updatePower(dt); this.updateMachines(dt); this.updateMines(dt); }
    if (EMPTY && this.surface === "earth") this.updateCampfire(dt);
    this.updateDisease(dt);
    if (this.surface === "earth") this.updateAir(dt);
    // v0.94: street lamps burn from dusk to dawn; gas lamps on the gas in store
    if (this.surface === "earth") {
      const lamp = lampFor(this.game.has), dark = this.env ? this.env.light < 0.3 : false, n = lamp && dark ? this.lampTiles().length : 0;
      this.lampsLit = 0;
      if (n && lamp!.gasKgH) {
        const kg = (n * lamp!.gasKgH * dt) / 60;
        if (this.game.s.r.gas >= kg) { this.game.s.r.gas -= kg; this.track("gas", -kg); this.lampsLit = n; }
      } else this.lampsLit = n;
    }
    // v0.97: candles burn in the hour people stay up by them
    if (this.surface === "earth" && this.env && this.candles) {
      const e = this.env, late = e.timeOfDay >= this.bedTime(0) && e.timeOfDay < this.bedTime(CANDLE.hours / 24);
      if (late) { const kg = Math.min(this.game.s.r.wax, (this.units.length * CANDLE.kgH * dt) / 60); this.game.s.r.wax -= kg; this.track("wax", -kg); }
    }
    if (this.surface === "earth" && this.env) {
      const was = this.riverIce;
      this.riverIce = stepIce(this.riverIce, this.env.meanC, dt / DAY);
      if (was < ICE.wheelStop && this.riverIce >= ICE.wheelStop) this.game.log("The river is icing over. The water wheels stand still and the boats are frozen in until the thaw.", "bad");
      else if (was >= ICE.foot && this.riverIce < ICE.foot && this.riverIce > 0) this.game.log("The river ice is rotting in the thaw: no longer safe to walk on.");
      else if (was > 0 && this.riverIce === 0) this.game.log("The ice is out: the river runs free again.", "good");
    }
    const growth = this.surface === "earth" && this.env ? this.env.growth : 1;
    // only what has been picked at grows back (a few dozen nodes, not the whole forest)
    const coppice = this.surface === "earth" && this.game.has("coppicing");
    this.regrowing ??= new Set(this.nodes.filter((n) => NODE_KIND[n.type].regrow && n.amount < n.max));
    for (const n of this.regrowing) {
      let re = NODE_KIND[n.type].regrow;
      if (!re || n.amount >= n.max) { this.regrowing.delete(n); continue; }
      if (n.type === "berry" || n.type === "grass" || n.type === "tree") re *= growth; // nothing grows in the cold
      if (n.type === "tree" && coppice && this.woodOf(n).coppices) re *= COPPICE_REGROW; // v0.93: the stool sends up new rods
      n.amount = Math.min(n.max, n.amount + re * dt);
    }
    const eff = this.efficiency;
    let pollution = 0;
    const night = this.night, beds = this.beds, air = this.airC, outdoors = this.outdoorFactor;
    const dying: [Unit, string][] = [];
    // v0.121: hours worked out in the wild today, weighted for the dark
    const wildW = this.surface === "earth" && this.env ? exposure(Math.max(0, Math.min(1, 1 - this.env.light)), this.torchlit) : 0;
    for (let i = 0; i < this.units.length; i++) {
      const u = this.units[i];
      u.anim += dt;
      const cause = this.needs(u, dt, i < beds, air);
      if (cause) { dying.push([u, cause]); continue; }
      this.sleepCycle(u, night);
      if (this.origin && !this.inWindow(u)) { this.awayStep(u, dt); continue; }
      this.step(u, dt, eff * this.paceOf(u), outdoors);
      this.sight(u);
      if (wildW && u.state === "work" && Math.hypot(u.x - this.camp.x, u.y - this.camp.y) > WILD_TILES) this.wild.set(u.id, (this.wild.get(u.id) ?? 0) + (dt / 60) * wildW);
      const job = u.job ? JOB[u.job] : undefined;
      if (job?.pollution && (u.state === "station" || u.state === "work")) pollution += job.pollution;
      if (u.state === "station" && u.building != null && job?.recipes) { const rp = this.lastRecipe.get(u.building); if (rp?.pollution) pollution += rp.pollution * (this.game.has("gas_towers") ? 0.1 : 1); }
    }
    for (const [u, cause] of dying) this.die(u, cause);
    this.pollution = pollution;
    for (const p of this.popups) p.t += dt;
    this.popups = this.popups.filter((p) => p.t < 1.6);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt / 60);
    for (const l of this.launches) l.t += dt;
    this.launches = this.launches.filter((l) => l.t < (l.land ? 9 : 7));
    this.flowT += dt;
    if (this.flowT >= 3) {
      // v0.120: a gatherer drops a load every few minutes, so raw three-minute flows lurch between a burst and nothing
      // (sticks read as falling while the pile grows); average them over about half an hour of game time
      const r: Partial<Record<ResourceId, number>> = {}, k = 1 - Math.exp(-this.flowT / RATE_TAU);
      const keys = new Set([...Object.keys(this.flow), ...Object.keys(this.rates)]) as Set<ResourceId>;
      for (const id of keys) {
        const v = (this.rates[id] ?? 0) + ((this.flow[id] ?? 0) / this.flowT - (this.rates[id] ?? 0)) * k;
        if (Math.abs(v) > 1e-5) r[id] = v;
      }
      this.rates = r; this.flow = {}; this.flowT = 0;
    }
  }

  /** Hunger, cold, air, rest and healing. Returns a cause of death, or "" if they live. */
  private needs(u: Unit, dt: number, hasBed: boolean, air: number): string {
    const g = this.game, N = NEEDS;
    const asleep = u.state === "sleep";
    // v0.127: a bedding mat means a sounder night
    const bedded = asleep && g.has("bedding") && this.gear.bedding;
    u.rest = Math.max(0, Math.min(1, u.rest + (asleep ? (dt / (N.sleepHours * 60)) * (bedded ? BEDDING_REST : 1) : -dt / (N.awakeHours * 60))));
    let hurt = 0, cause = "";
    u.ailing = undefined;
    if (CLASSIC) u.warm = 1; // v0.329: Classic has no cold
    if (EMPTY && this.surface === "earth") this.stiffen(u, dt, asleep, air);
    else if (this.surface === "earth") {
      const c = this.camp, e = this.env;
      const byFire = this.fireLit && (asleep || Math.hypot(u.x - c.x - 1, u.y - c.y - 1) < 9), roofed = asleep && hasBed;
      // v0.123: soaked by rain and snow, dried by the fire; wind chills anyone out in it
      u.wet = wetten(u.wet ?? 0, dt, e?.weather ?? "clear", true, byFire, roofed, g.has("rain_capes") && this.gear.raincapes);
      const outAir = roofed || byFire ? air : windChill(air, e?.wind ?? 0);
      let felt = outAir + (N.clothes + this.clothesWarmth) * (1 - WET_LOSS * u.wet); // v0.44: sewn furs and woven cloth keep people warm
      if (byFire) felt += N.fire;
      if (bedded) felt += BEDDING_C; // v0.127: off the cold ground
      if (asleep && hasBed) felt = this.fireLit ? Math.max(felt + N.roof, 14) : felt + N.roof; // a heated shelter stays livable even at -40 °C
      if (felt < N.comfort) u.warm = Math.max(0, u.warm - ((N.comfort - felt) * dt) / (30 * 60));
      else u.warm = Math.min(1, u.warm + dt / 60);
      if (u.warm <= 0) { hurt += ((100 * (N.comfort - felt) * dt) / (10 * DAY)) * firstWinters(g.s.t); cause = "the cold"; u.ailing = "cold"; }
    } else {
      u.warm = 1;
      if (g.s.r.oxygen <= 0) { hurt += (100 / 120) * dt; cause = "lack of air"; u.ailing = "breathless"; }
      if (g.s.r.water <= 0) { hurt += (100 / (2 * DAY)) * dt; cause ||= "thirst"; u.ailing ??= "thirsty"; }
    }
    if (!g.hasFood && !EMPTY) { hurt += (100 / (N.starveDays * DAY)) * dt; cause ||= "hunger"; u.ailing ??= "hungry"; } // restart: no hunger until food comes back
    // months without fresh food: scurvy (gums bleed, old wounds open; fatal after a few months more)
    else if (g.scurvy && this.surface === "earth" && !CLASSIC) { hurt += (100 / (90 * DAY)) * dt; cause ||= "scurvy"; u.ailing ??= "scurvy"; }
    if (u.injured && u.injured > 0) { u.injured -= dt * (this.xrayed ? XRAY_HEAL : 1); u.ailing ??= "injured"; if (u.injured <= 0) u.injured = undefined; }
    if (u.sick && u.sick > 0) {
      const d = DISEASE[u.disease ?? "dysentery"] ?? DISEASE.dysentery;
      u.sick -= dt;
      // a fatal case wastes away over its course; others feel rotten but are not killed by it
      if (u.fatal) hurt += (110 / (((d.days[0] + d.days[1]) / 2) * DAY)) * dt;
      else if (u.hp > 40) hurt += (SICK_HURT_PER_DAY * dt) / DAY;
      cause ||= d.name.toLowerCase(); u.ailing ??= "sick";
      if (u.sick <= 0) this.recover(u);
    }
    if (hurt > 0) { u.hp -= hurt; u.hurtBy = cause; }
    else if (u.warm > 0.5) u.hp = Math.min(100, u.hp + ((100 / (N.healDays * DAY)) * dt) * (asleep ? 2 : 1));
    if (u.collapsed) { u.collapsed -= dt; if (u.collapsed <= 0) u.collapsed = undefined; }
    // v0.328: nobody dies alone. In the solo start (one person, nobody else yet) they collapse and loses a day instead (RimWorld/Banished soften the solo start)
    if (u.hp <= 0 && this.units.length === 1 && this.game.s.level <= 1 && this.surface === "earth") {
      if (!u.collapsed) {
        u.collapsed = COLLAPSE_S; u.hp = COLLAPSE_HP;
        this.popup(u.x, u.y - 1, `${u.name} collapsed`, "#e2675c");
        this.game.log(`${u.name} collapsed from ${u.hurtBy ?? cause ?? "exhaustion"} and lies still for a day. Alone, they cannot go on like this: ${u.hurtBy === "the cold" ? "a fire and a shelter" : "food stored for the lean days"} would keep it from happening again.`, "bad");
      } else u.hp = 1;
    }
    return u.hp <= 0 ? u.hurtBy ?? cause ?? "unknown causes" : "";
  }

  /** Off to bed at night, when exhausted or hurt; up again in the morning. */
  private sleepCycle(u: Unit, night: boolean) {
    const mustRest = night || u.rest <= 0 || (u.injured ?? 0) > 0 || (u.sick ?? 0) > 0 || (u.collapsed ?? 0) > 0;
    if (u.state === "sleep") {
      if (!mustRest && (u.rest > 0.6 || !night)) {
        u.state = "idle"; u.timer = 0; if (u.roofed) { u.roofed = false; this.game.gainXP(XP.roofNight); }
        // restart #9/#10: a night the fire was kept through (counted once a morning)
        if (EMPTY && this.fire && (this.fire.stage === "lit" || this.fire.stage === "embers") && this.fire.litAt != null && this.game.s.t - this.fire.litAt > 6 * 60) {
          const day = Math.floor(this.game.s.t / DAY);
          if (featOf(this.game, "fireNightDay") !== day + 1) { maxFeat(this.game, "fireNightDay", day + 1); addFeat(this.game, "fireNights"); }
        }
      }
      return;
    }
    if (!mustRest || u.then === "sleep") return;
    if (u.state === "walk" && u.then === "deliver") return; // finish the trip first
    if (u.carry) this.deliver(u);
    u.node = undefined; u.waiting = undefined; u.chore = undefined; u.site = undefined; // the fire and the building wait till morning
    if (EMPTY && u.once && !u.carry) { u.job = null; u.once = false; u.orderNode = undefined; } // restart #7: an errand not yet started is dropped at bedtime
    if (u.haulFrom) u.haulFrom = undefined;
    const roof = this.roofOf(u);
    if (roof) { this.walk(u, roof.x + 0.5 + (this.game.random() - 0.5) * 0.4, roof.y + 0.8, "sleep"); return; } // restart #7: under their roof
    const fb = EMPTY && this.fire && this.fire.stage !== "lay" ? this.buildings.find((b) => b.uid === this.fire!.uid) : undefined;
    if (fb) { const a = this.game.random() * Math.PI * 2, r = 1.1 + this.game.random() * 0.7; this.walk(u, fb.x + 0.5 + Math.cos(a) * r, fb.y + 0.9 + Math.sin(a) * r * 0.6, "sleep"); return; } // restart #6: everyone sleeps round the fire
    const home = this.homeFor(u), c = this.center(home), size = BUILDING[home.kind].size;
    this.walk(u, c.x + (this.game.random() - 0.5) * size * 0.6, c.y + size / 2 + 0.05, "sleep");
  }
  /** The nearest building with beds, or the camp. */
  private homeFor(u: Unit) {
    let best = this.buildings[0], bd = Infinity;
    for (const b of this.buildings) {
      const d = BUILDING[b.kind];
      if (!d.housing && !(d.storage && d.max === 0)) continue;
      const c = this.center(b), dist = Math.hypot(c.x - u.x, c.y - u.y);
      if (dist < bd) { bd = dist; best = b; }
    }
    return best;
  }

  private die(u: Unit, cause: string) {
    const g = this.game;
    if (u.carry) u.carry = undefined;
    this.units = this.units.filter((x) => x !== u);
    g.s.dead++;
    g.s.deaths.unshift({ name: u.name, cause, t: g.s.t });
    g.s.deaths.length = Math.min(g.s.deaths.length, 60);
    this.popup(u.x, u.y - 1, `${u.name} died`, "#e2675c");
    g.log(`${u.name} died of ${cause}${this.surface === "moon" ? " on the Moon" : ""}.`, "bad");
    this.onDeath(u, cause);
  }

  /** Work is dangerous: a small chance of getting hurt, scaled to the time worked. */
  private accident(u: Unit, job: Job, minutes: number) {
    const cause = JOB_CAUSE[job.id] ?? "work";
    const at = u.building != null ? this.buildings.find((b) => b.uid === u.building) : undefined;
    // risk comes with the work done, so a slower pace (less done an hour) means fewer accidents an hour
    const p = (DANGER[job.id] ?? 0) * (minutes / 60) * this.paceOf(u) * this.game.safetyMult(cause) * (UNDERGROUND.has(job.id) && this.game.has("mine_surveying") ? SURVEYED_MINE_RISK : 1) * (job.id === "driller" ? blowoutRisk(this.rigHas) : 1) * (job.id === "coalminer" && this.game.has("incandescent_lamp") ? 0.7 : 1) * (at ? this.designMult(at, "risk") : 1);
    if (!p || this.game.random() >= p) return;
    const dmg = 15 + this.game.random() * 55;
    u.hp -= dmg;
    u.hurtBy = "an accident";
    u.injured = 360 + this.game.random() * 1440;
    this.popup(u.x, u.y - 1, `${u.name} is hurt`, "#e2675c");
    if (u.hp > 0) { this.game.log(`${u.name} was hurt at work (${job.name.toLowerCase()}) and needs to rest.`, "bad"); this.wounded(u); }
    this.game.openInquiry(cause, `${u.name} hurt at work (${job.name.toLowerCase()})`);
  }

  /** Field workers who know to look sometimes bring back a rock sample. */
  private maybeSample(u: Unit, node: ResourceNode) {
    const g = this.game;
    // v0.161: foragers bring back plants nobody can name yet, for a naturalist to work out
    if (u.job === "forager" && this.surface === "earth") {
      if (!g.has("natural_history") || g.random() >= SAMPLE_CHANCE) return;
      const unknown = PLANTS.filter((p) => !p.lore && !g.knowsPlant(p.id));
      if (unknown.length) g.addSample(PLANT_SAMPLE + unknown[Math.floor(g.random() * unknown.length)].id);
      return;
    }
    if (!g.has("natural_history") || g.random() >= SAMPLE_CHANCE) return;
    // loose rocks are whatever the ground is made of; an ore deposit is mostly its ore mineral
    const rock = this.surface === "earth" && (node.type === "rock" || node.type === "placer") ? this.rockAt(node.x, node.y) : undefined;
    const pct = new Map<string, number>(rock ? rock.minerals : node.mineral ? [[node.mineral, 20]] : []);
    const pool = rock ? MINERALS.filter((m) => pct.has(m.id)) : MINERALS.filter((m) => m.found.includes(node.type) || m.id === node.mineral);
    if (!pool.length) return;
    const weight = (m: typeof pool[0]) => (pct.get(m.id) ?? m.common) * (g.knows(`min:${m.id}`) ? 1 : 4);
    let r = g.random() * pool.reduce((a, m) => a + weight(m), 0);
    let pick = pool[0];
    for (const m of pool) { r -= weight(m); if (r <= 0) { pick = m; break; } }
    g.addSample(pick.id);
    this.popup(u.x, u.y - 1.3, "Found a sample", "#6fb58a");
    this.onSample(u, pick.id);
  }

  // ---------- fields and pastures ----------
  /** A farm's field, made from the soil under it the first time it's needed. */
  fieldOf(b: PlacedBuilding): Field {
    if (!b.field) b.field = newField(this.rockAt(b.x + 1, b.y + 1)?.id ?? "shale");
    return b.field;
  }
  private get loc() { return locationOf(this.game.s.loc); }
  /** v0.59: how well Hevea rubber trees yield here, 0..1: they need every month warm (coldest above ~18 °C) and rain most of the year */
  get heveaFactor() {
    const l = this.loc; if (!l) return 0;
    const cold = Math.min(...l.tempC), wet = l.wetDays.reduce((a, b) => a + b, 0);
    return Math.max(0, Math.min(1, (cold - 14) / 6)) * Math.max(0.1, Math.min(1, wet / 140));
  }
  /** v0.51: baskets carry more home per trip for those who gather by hand, so fewer walks back */
  /** v0.156: cord ties a bundle and a basket carries more, while there are any to use */
  basketLoad(job: string) {
    if (this.surface !== "earth" || (job !== "gatherer" && job !== "forager")) return 1;
    const g = this.game;
    return (job === "gatherer" && g.has("cordage") && this.gear.cord ? TIED_LOAD : 1) * (g.has("baskets") && this.gear.baskets ? BASKET_LOAD : 1);
  }
  /** v0.177: steam pumping and winding, and rubber belts, at the pits */
  pitFactor(job: string) {
    if (job === "shaftminer") return this.blasting ? 1.1 : 1;
    if (job !== "miner" && job !== "coalminer") return 1;
    return (this.steamed ? STEAM_MINE * (this.game.has("pneumatic_drills") ? ROCK_DRILL : 1) : 1) * (this.belted ? (job === "coalminer" ? 1.1 : 1.05) : 1) * (job === "miner" && this.blasting ? BLAST_MINE : 1);
  }
  /** v0.156: which made gear the colony has in hand today (checked each day when it is worn out) */
  gear: Record<"cord" | "baskets" | "snares" | "nets" | "dig" | "waterskins" | "firekits" | "firedrills" | "rafts" | "bedding" | "raincapes" | "poison" | "sails" | "tally" | "reckon" | "lamps" | "lenses" | "plates" | "pemmican" | "belting" | "containers" | "fatlamps" | "soap" | "bulbs" | "toolbits" | "instruments" | "cards" | "fibre" | "snowshoes" | "glassware" | "radios" | "fishtraps" | "specula" | "cells" | "magnetrons" | "billets" | "armillaries" | "airpumps" | "objectives" | "harpoons" | "canoes" | "tablets" | "regulators" | "chronometers" | "masers" | "whetstones" | "scrapers", boolean> = { scrapers: true, whetstones: true, masers: true, chronometers: true, regulators: true, tablets: true, canoes: true, harpoons: true, objectives: true, airpumps: true, armillaries: true, billets: true, magnetrons: true, cells: true, specula: true, fishtraps: true, radios: true, glassware: true, snowshoes: true, fibre: true, cards: true, instruments: true, toolbits: true, bulbs: true, soap: true, fatlamps: true, containers: true, belting: true, pemmican: true, plates: true, lenses: true, lamps: true, tally: true, reckon: true, rafts: true, bedding: true, raincapes: true, poison: true, firedrills: true, cord: true, baskets: true, snares: true, nets: true, dig: true, waterskins: true, firekits: true, sails: true };
  /** v0.172: for the People tab: what each trade at work has in hand, and what it is short of */
  gearReport() {
    const g = this.game, has = (t: string) => g.has(t), out: { job: string; items: { name: string; ok: boolean; what: string }[] }[] = [];
    if (this.surface !== "earth") return out;
    const metal = has("metal_tools");
    const rows: [string, [string, boolean, boolean, string][]][] = [
      ["gatherer", [["Cord to tie bundles", has("cordage"), this.gear.cord, "a quarter more a trip"], ["Baskets", has("baskets"), this.gear.baskets, "a quarter more a trip"], ["Tools from the knapping floor", has("stone_tools") && !metal, !this.selfKnap, `${10 * methodLevel((t) => g.has(t))}% faster`], ["Metal tools", metal, this.metalTooled, "twice as much"], ["Torches after dark (fat or sticks)", has("torches"), this.torchlit, "fewer night attacks"], ["Rain capes", has("rain_capes"), this.gear.raincapes, "dry three times longer"], ["Bedding mats", has("bedding"), this.gear.bedding, "rest sooner"]]],
      ["forager", [["Baskets", has("baskets"), this.gear.baskets, "a quarter more a trip"], ["Snares", has("snares"), this.gear.snares, "10% more"], ["Digging sticks", has("digging_sticks"), this.gear.dig, "10% more"], [`Plants known (${Math.round((g.plantFactor - 1) * 100)}% more)`, true, true, "identify more from samples"]]],
      ["woodcutter", [["Hafted axes", has("hafting") && !metal, !this.noAxes, "a quarter faster"], ["Ground stone axes", has("ground_axes") && !metal, this.groundAxes, "a fifth more, three times the life"], ["Birch tar to re-set heads", has("birch_tar") && !metal, this.tarred, "30% fewer axes lost"], ["Ochre in the tar", has("ochre") && !metal, this.ochred, "15% fewer again"], ["Metal tools", metal, this.metalTooled, "twice as much"]]],
      ["hunter", [["Weapons", has("spears"), this.huntWith !== "none", this.huntWith === "bow" ? "bows and arrows" : this.huntWith === "darts" ? "darts" : this.huntWith === "spear" ? "spears" : "none: a third slower"], ["A fed dog each", has("dogs"), this.dogsAtHeel, "a quarter more"], ["Snares", has("snares"), this.gear.snares, "15% more"], ["Birch tar to re-set points", has("birch_tar"), this.tarred, "30% fewer points lost"], ["Arrow poison", has("arrow_poison"), this.gear.poison, "a fifth more with darts or arrows"], ["Drive lines kept up (3+ hunters)", has("game_drives"), this.driving, "15% more"], ["Ochre in the tar", has("ochre"), this.ochred, "15% fewer again"]]],
      ["fisher", [["Lines and hooks", has("fishing"), this.tackle, "10% more"], ["Nets", has("nets"), this.gear.nets, "half as much again"], ["Barbed harpoons", has("harpoons"), this.gear.harpoons, "15% more"], ["Dugout canoe", has("dugouts"), this.gear.canoes, "15% more"], ["Sails", has("sails"), this.gear.sails, "10% more"], ["Fish traps set out", has("fish_traps"), this.gear.fishtraps, "a fifth more"]]],
      ["farmer", [["Sickles", has("sickles"), this.sickled, "reap 40% faster"], ["Oxen for the ard", has("ard"), this.oxPlough, "till 60% faster"], ["Ox yokes", has("ox_yokes"), this.yoked, "till a fifth faster"], ["Metal tools", metal, this.metalTooled, "twice as much"], ["Tractor fuel", has("tractors"), this.tractored, "till four times and reap twice as fast"]]],
      ["scout", [["Raft", has("rafts"), this.gear.rafts, "1 tile further"], ["Bow drill", has("fire_drill"), this.gear.firedrills, "1 tile further"], ["Fire kit", has("strike_a_light"), this.gear.firekits, "1 tile further"], ["Water skins", has("water_skins"), this.gear.waterskins, "2 tiles further"], ["Pemmican", has("bone_grease"), this.gear.pemmican, "2 tiles further"], ["Sewn clothes", has("sewn_clothing"), this.clothed, "1 tile further"], ["Sails", has("sails"), this.gear.sails, "2 tiles further"]]],
      ["smelter", [["Crucibles", has("crucibles"), this.crucibled, "10% more copper and bronze"], ["Coal for the blowing engine", has("steam_power"), this.steamed, "20% faster"]]],
      ["coalminer", [["Coal for the pumping engine", has("steam_power"), this.steamed, "a quarter more"], ["Rubber belts", has("rubber_belting"), this.belted, "10% more"]]],
      ["miner", [["Coal for the pumping engine", has("steam_power"), this.steamed, "a quarter more"], ["Rubber belts", has("rubber_belting"), this.belted, "5% more"], ["Explosive", has("explosives"), this.blasting, "15% more"], ["Metal picks", has("bronze_working"), this.metalTooled, metal ? "twice as much, and a quarter more" : "a quarter more"]]],
      ["quarrier", [["Timber rollers", has("megaliths"), this.rollers, "15% more"], ["Metal tools", metal, this.metalTooled, "twice as much"]]],
      ["shaftminer", [["Safety lamps", has("safety_lamp"), this.lamped, "a tenth the firedamp risk"], ["Black powder", has("blasting") && !has("explosives"), this.powdered, "hard rock more than twice as fast"], ["Explosive", has("explosives"), this.blasting, "10% more"], ["Leather buckets", has("leather_buckets"), this.leatherBuckets, "10% more"]]],
      ["driller", [[rigKind(has) === "rotary" ? "Rotary rig fuel" : "Cable rig coal", rigKind(has) !== "hand", this.rigPowered, has("combustion_engine") ? "refined fuel or coal for the engine" : "coal for the steam engine"], ["Drilling mud", has("drilling_mud"), this.mudded, "faster, fewer blowouts"], ["Roller-cone bits", has("tricone_bit"), this.bitted, "20% faster"]]],
      ["thinker", [["Wax tablets", has("natural_philosophy"), this.gear.tablets, "20% more"], ["Tally sticks", has("counting"), this.gear.tally, "10% more"], ["Clay to reckon on", has("mathematics"), this.gear.reckon, "a quarter more"]]],
      ["stargazer", [["Regulator clock", has("pendulum_clocks"), this.gear.regulators, "20% more"], ["Armillary sphere", has("astronomy"), this.gear.armillaries, "half as much again"], ["Telescope lenses", has("lenses"), this.gear.lenses, "half as much again"], ["Photographic plates", has("astrophotography"), this.gear.plates, "30% more"], ["Speculum mirrors", has("reflecting_telescope"), this.gear.specula, "40% more"], ["Achromatic objective", has("great_refractors"), this.gear.objectives, "40% more"], ["Radar magnetrons and current", has("radar"), this.gear.magnetrons && g.gridShare > 0.5, "10% more"], ["Maser amplifier and current", has("tracking_network"), this.gear.masers && g.gridShare > 0.5, "10% more"]]],
      ["prospector", [["Chronometer", has("marine_chronometer"), this.gear.chronometers, "10% faster"], ["Hand lenses", has("lenses"), this.gear.lenses, "10% faster"], ["Brass dial and compass", has("mine_surveying"), this.gear.instruments, "25% faster"]]],
      ["scholar", [["Wax tablets", has("natural_philosophy"), this.gear.tablets, "15% more"], ["Telegraph cells", has("telegraph"), this.gear.cells, "10% more"], ["Clay to reckon on", has("mathematics"), this.gear.reckon, "a quarter more"], ["Lamp oil to read by", has("kerosene_lamps"), this.gear.lamps, "10% more"], ["Light bulbs and current", has("incandescent_lamp"), this.gear.bulbs && g.gridShare > 0.5, "10% more"], ["Laboratory glassware", has("experiment"), this.gear.glassware, "20% more"], ["Crystal sets and a live transmitter", has("radio"), this.gear.radios && g.gridShare > 0.5, "20% more"], ["Current for wires, lamps and radio", has("electricity"), g.gridShare > 0.95, `${Math.round(g.gridShare * 100)}% of the bonus`]]],
      ["naturalist", [["Air pump", has("experiment"), this.gear.airpumps, "20% more"]]],
      ["potman", [["Aluminium fluoride for the bath", has("hall_heroult"), this.dosed, "10% more"]]],
      ["engineman", [["Dynamo brushes", has("dynamo"), this.brushed, "10% more power from each generator"]]],
      ["engineer", [["Bonding wire", has("integrated_circuits"), this.bonded, "20% more"], ["Germanium", has("transistors"), this.junctioned, "20% more"]]],
      ["researcher", [["Memory chips", has("dram"), this.drammed, "10% more"], ["Ruby laser rods", has("lasers"), this.lased, "10% more"], ["X-ray tubes and current", has("xray_crystallography"), this.diffracted, "10% more"]]],
      ["pharmacist", [["X-ray tubes and current", has("xray_crystallography"), this.diffracted, "10% more"]]],
      ["rocketeer", [["Separation bolts", has("staging"), this.staged, "10% more"], ["Nitrogen tetroxide for test firings", has("hypergolic_propellants"), this.hotfired, "10% more"], ["Composite panels", has("composites"), this.composited, "10% more"], ["Guidance platforms", has("inertial_guidance"), this.guided, "10% more"], ["Cooled chamber liners", has("regenerative_cooling"), this.lined, "10% more"], ["Turbopump spares", has("turbopumps"), this.pumped, "10% more"]]],
      ["operator", [["Punched cards", has("punched_cards"), this.gear.cards, "20% more"], ["Optical fibre links", has("fiber_optics"), this.gear.fibre, "15% more"]]],
      ["smith", [["Steam hammer and coal", has("steam_hammer"), this.hammered, "25% more"], ["Tool bits for the NC machines", has("numerical_control"), this.gear.toolbits, "20% more"]]],
      ["knapper", [["Stone lamps after dark", has("fat_lamps"), this.gear.fatlamps, "15% more"], ["Antler billets", has("soft_hammers"), this.gear.billets, "15% more"]]],
      ["hideworker", [["Endscrapers", has("endscrapers"), this.gear.scrapers, "a fifth more"], ["Stone lamps after dark", has("fat_lamps"), this.gear.fatlamps, "15% more"]]],
      ["scribe", [["Paper", has("paper"), this.papered, "30% more"], ["Type and ink for the press", has("printing_press"), this.pressed, "three times as many texts"]]],
      ["weaver", [["Chlorine bleach", has("chlorine_bleach"), this.bleached, "20% more"], ["Aniline dyes", has("synthetic_dyes"), this.dyed, "10% more"]]],
    ];
    for (const [job, items] of rows) {
      if (!this.jobCount(job)) continue;
      const shown = items.filter((i) => i[1]).map(([name, , ok, what]) => ({ name, ok, what }));
      if (shown.length) out.push({ job, items: shown });
    }
    return out;
  }
  /** v0.177: the steam engines at mines and furnaces have coal today; the pit belts have rubber */
  steamed = false;
  belted = false;
  /** v0.178: the miners have explosive for today's blasting */
  blasting = false;
  /** v0.176: the farm's tractors have fuel today (checked daily) */
  tractored = false;
  /** v0.175: the oil rigs have fuel for their engines today (checked daily) */
  rigPowered = false;
  /** v0.162: every hunter has a fed dog at heel (checked daily) */
  dogsAtHeel = false;
  /** v0.163: the fishers have line and hooks to replace what they lose (checked daily) */
  tackle = false;
  /** v0.164: the farmers have sickles to reap with (checked daily) */
  sickled = false;
  yoked = false;
  /** v0.167: the workers who need them have metal tools in hand (checked daily) */
  metalTooled = false;
  /** v0.168: timber rollers and sledges for the quarriers (checked daily) */
  rollers = false;
  /** v0.169: leather buckets for the shafts, paper for the scribes (checked daily) */
  leatherBuckets = false;
  papered = false;
  /** v0.248: the presses have type and ink today */
  pressed = false;
  /** v0.249: the clinic can X-ray today: doctors, current and plates */
  xrayed = false;
  /** v0.170: chlorine for the weavers' bleaching (checked daily) */
  bleached = false;
  dyed = false;
  composited = false;
  /** v0.275: the researchers' computers have memory chips */
  drammed = false;
  dosed = false;
  lased = false;
  insulated = false;
  bonded = false;
  brushed = false;
  junctioned = false;
  hammered = false;
  staged = false;
  hotfired = false;
  guided = false;
  lined = false;
  pumped = false;
  /** v0.277: the lunar haulers' rovers have spares */
  roving = false;
  screened = false;
  sintered = false;
  icebitted = false;
  beamed = false;
  grown = false;
  /** v0.278: the pastures have hurdles to fold the flock at night */
  hurdled = false;
  /** v0.279: the smelters have crucibles */
  crucibled = true;
  /** v0.280: the shaft miners have sound safety lamps */
  lamped = true;
  /** v0.281: the battery houses have lead and acid to renew their plates */
  plated = true;
  /** v0.282: X-ray tubes and current for the diffractometers */
  diffracted = false;
  /** kWh a battery house holds: half when its plates are sulfated and shedding */
  get batteryKWh() { return BATTERY.kWh * (this.plated ? 1 : 0.5); }
  private preyTaken = 0;
  /** v0.234: lime putty for replastering stone and brick walls and floors (checked daily) */
  plastered = false;
  creosoted = false;
  thatched = false;
  pasteurized = false;
  /** v0.265: powder in store for the blasters */
  powdered = true;
  /** v0.266: drilling mud in store for the rigs */
  mudded = true;
  bitted = true;
  rigHas = (t: string) => t === "drilling_mud" ? this.game.has(t) && this.mudded : t === "tricone_bit" ? this.game.has(t) && this.bitted : this.game.has(t);
  /** the techs a mine works with: powder blasting only while there is powder (or dynamite) */
  mineHas = (t: string) => t === "blasting" ? this.game.has("blasting") && (this.game.has("explosives") || this.powdered) : this.game.has(t);
  /** v0.164: oxen to pull an ard: the ard known and two head or more on the pastures */
  get oxPlough() { return this.game.has("ard") && (this.game.s.builds.pasture ?? 0) > 0 && (this.game.s.herd ?? 0) >= 2; }
  /** v0.162: the dogs eat gnawed bone first, then meat; fed, the pack grows to two a hunter; hungry, it dwindles */
  private tendDogs() {
    const g = this.game, s = g.s, r = s.r;
    if (this.surface !== "earth" || !g.has("dogs")) { this.dogsAtHeel = false; return; }
    if (s.dogs == null) s.dogs = FIRST_DOGS;
    const hunters = this.workers.filter((u) => u.job === "hunter").length, cap = hunters * 2 + 2;
    const bone = Math.min(r.bone ?? 0, s.dogs * DOG_BONE_DAY), boneFood = (bone / DOG_BONE_DAY) * DOG_FOOD_DAY * 0.5; // bone is half a dog's ration
    if (bone > 0) { r.bone -= bone; this.track("bone", -bone); }
    const want = Math.max(0, s.dogs * DOG_FOOD_DAY - boneFood), meat = Math.min(Math.max(0, r.food), want);
    if (meat > 0) { r.food -= meat; this.track("food", -meat); }
    const fed = want > 0 ? meat / want : 1;
    if (fed >= 0.99) s.dogs = Math.min(cap, s.dogs + (s.dogs * DOG_BIRTHS) / 365);
    else s.dogs = Math.max(0, s.dogs - s.dogs * (1 - fed) * 0.05); // they stray or die
    this.dogsAtHeel = hunters > 0 && fed >= 0.99 && Math.floor(s.dogs) >= hunters;
  }
  /** v0.156: wear out cord, baskets, snares and nets; hand out the first few when a craft is learned */
  /** v0.246: at night, with no reactor, the fuel cells burn stored hydrogen and oxygen and make water */
  private runFuelCells() {
    const g = this.game, r = g.s.r;
    if (!g.has("fuel_cells") || this.buildings.some((b) => b.kind === "moonreactor") || this.lunarSun > 0.5) return;
    this.fuelCelled = (r.hydrogen ?? 0) >= FC_H2_DAY && (r.oxygen ?? 0) >= FC_O2_DAY;
    if (!this.fuelCelled) return;
    r.hydrogen -= FC_H2_DAY; this.track("hydrogen", -FC_H2_DAY);
    r.oxygen -= FC_O2_DAY; this.track("oxygen", -FC_O2_DAY);
    r.water = (r.water ?? 0) + FC_WATER_DAY; this.track("water", FC_WATER_DAY);
  }
  /** v0.241: the dust wears through the outer layers; miners go out in worn suits (no bonus) when the store runs dry */
  /** v0.274: a crystal set to listen on, while the transmitter has current */
  get radioFactor() { return this.game.has("radio") && this.gear.radios && this.game.gridShare > 0.5 ? RADIOED : 1; }
  /** v0.263: share of the Moon habitats under their full regolith cover */
  get bermShare() {
    const habs = this.buildings.filter((b) => b.kind === "habitat" || b.kind === "lander").length;
    return habs ? Math.min(1, (this.game.s.berm ?? 0) / (habs * BERM_REGOLITH)) : 0;
  }
  private wearSuits() {
    this.runFuelCells();
    // v0.263: regolith is heaped over the habitats a little each day, once shielding is known
    const g = this.game, habs = this.buildings.filter((b) => b.kind === "habitat" || b.kind === "lander").length, short = habs * BERM_REGOLITH - (g.s.berm ?? 0);
    if (g.has("radiation_shielding") && short > 0) { const pile = Math.min(short, BERM_PER_DAY, g.s.r.regolith ?? 0); if (pile > 0) { g.s.r.regolith -= pile; this.track("regolith", -pile); g.s.berm = (g.s.berm ?? 0) + pile; } }
    const arrays = this.buildings.filter((b) => b.kind === "solarfarm").length, pv = arrays * PV_KG_DAY, rr = this.game.s.r;
    this.panelled = this.game.has("solar_cells") && arrays > 0 && (rr.pvcells ?? 0) >= pv;
    if (this.panelled) { rr.pvcells -= pv; this.track("pvcells", -pv); }
    // v0.277: rover spares for the haulers
    const haulers = this.workers.filter((u) => u.job === "moonhauler").length, rNeed = haulers * ROVER_KG_DAY;
    this.roving = g.has("lunar_rovers") && haulers > 0 && (g.s.r.roverparts ?? 0) >= rNeed;
    if (this.roving) { g.s.r.roverparts -= rNeed; this.track("roverparts", -rNeed); }
    const r = this.game.s.r, n = this.workers.filter((u) => u.job === "moonminer" || u.job === "regolithminer").length, need = n * SUIT_KG_DAY;
    this.suited = this.game.has("spacesuits") && n > 0 && (r.suits ?? 0) >= need;
    if (this.suited) { r.suits -= need; this.track("suits", -need); }
    // v0.284: dust screens scoured away on the miners' visors, seals and radiators
    this.screened = this.game.has("dust_mitigation") && n > 0 && (r.dustscreens ?? 0) >= n * SCREEN_KG_DAY;
    if (this.screened) { r.dustscreens -= n * SCREEN_KG_DAY; this.track("dustscreens", -n * SCREEN_KG_DAY); }
    // v0.324: magnetrons in the regolith miners' microwave sintering heads burn out
    const sinterers = this.workers.filter((u) => u.job === "regolithminer").length;
    this.sintered = this.game.has("sintered_regolith") && sinterers > 0 && (r.magnetrons ?? 0) >= sinterers * SINTER_MAG_DAY;
    if (this.sintered) { r.magnetrons -= sinterers * SINTER_MAG_DAY; this.track("magnetrons", -sinterers * SINTER_MAG_DAY); }
    // v0.295: coring bits dulled in the shadowed craters
    const icers = this.workers.filter((u) => u.job === "iceminer").length;
    this.icebitted = this.game.has("cold_trap_mining") && icers > 0 && (r.icebits ?? 0) >= icers * ICEBIT_KG_DAY;
    if (this.icebitted) { r.icebits -= icers * ICEBIT_KG_DAY; this.track("icebits", -icers * ICEBIT_KG_DAY); }
    // v0.306: laser terminals for the scientists' data
    const sci = this.workers.filter((u) => u.job === "lunarscientist").length;
    this.beamed = this.game.has("laser_comms") && sci > 0 && (r.laserterms ?? 0) >= sci * LASERTERM_KG_DAY;
    if (this.beamed) { r.laserterms -= sci * LASERTERM_KG_DAY; this.track("laserterms", -sci * LASERTERM_KG_DAY); }
    // v0.317: nutrient salts for the algae tanks beside the oxygen and water plants
    const techs = this.workers.filter((u) => u.job === "o2tech" || u.job === "watertech").length;
    this.grown = this.game.has("bioregenerative") && techs > 0 && (r.nutrients ?? 0) >= techs * NUTRIENT_KG_DAY;
    if (this.grown) { r.nutrients -= techs * NUTRIENT_KG_DAY; this.track("nutrients", -techs * NUTRIENT_KG_DAY); }
    // v0.303: filter beds for the base's recycled water
    const crew = this.workers.length, bNeed = crew * FILTER_KG_DAY;
    this.game.s.recycled = this.game.has("closed_loop_water") && crew > 0 && (r.filterbeds ?? 0) >= bNeed;
    if (this.game.s.recycled) { r.filterbeds -= bNeed; this.track("filterbeds", -bNeed); }
  }
  private wearGear() {
    const g = this.game, r = g.s.r, has = (t: string) => g.has(t), n = (j: string) => this.workers.filter((u) => u.job === j).length;
    const kits = (g.s.kits ??= {});
    for (const [t, kit] of Object.entries(STARTER_KIT)) if (has(t) && !kits[t]) { kits[t] = 1; for (const [k, v] of Object.entries(kit)) r[k as ResourceId] = (r[k as ResourceId] ?? 0) + v! * (KIT_PER_WORKER.has(k) ? Math.max(1, this.workers.length / (k === "baskets" ? 2 : 1)) : 1); }
    const use = (k: keyof World["gear"], tech: string, users: number, perDay: number, res: ResourceId = k as ResourceId) => {
      if (!has(tech) || users <= 0) { this.gear[k] = true; return; }
      const need = users * perDay;
      this.gear[k] = (r[res] ?? 0) >= need;
      if (this.gear[k]) { r[res] -= need; this.track(res, -need); }
    };
    use("cord", "cordage", n("gatherer"), CORD_TIE_KG_DAY);
    use("baskets", "baskets", n("gatherer") + n("forager") + n("hauler"), BASKET_KG_DAY);
    use("snares", "snares", n("hunter") + n("forager"), SNARE_KG_DAY);
    use("nets", "nets", n("fisher"), NET_KG_DAY);
    use("fishtraps", "fish_traps", n("fisher"), TRAP_KG_DAY);
    use("harpoons", "harpoons", n("fisher"), HARPOON_KG_DAY);
    use("scrapers", "endscrapers", n("hideworker"), SCRAPER_KG_DAY);
    use("canoes", "dugouts", n("fisher"), CANOE_KG_DAY);
    use("masers", "tracking_network", n("stargazer"), MASER_KG_DAY);
    use("chronometers", "marine_chronometer", n("prospector"), CHRONO_KG_DAY);
    use("regulators", "pendulum_clocks", n("stargazer"), REGULATOR_KG_DAY);
    use("tablets", "natural_philosophy", n("thinker") + n("scholar"), TABLET_KG_DAY);
    use("dig", "digging_sticks", n("forager"), DIGSTICK_KG_DAY, "sticks");
    use("waterskins", "water_skins", n("scout"), WATERSKIN_KG_DAY);
    use("firekits", "strike_a_light", n("scout"), FIREKIT_KG_DAY);
    use("firedrills", "fire_drill", n("scout"), FIREDRILL_KG_DAY);
    use("rafts", "rafts", n("scout"), RAFT_KG_DAY);
    use("pemmican", "bone_grease", n("scout"), PEMMICAN_KG_DAY);
    use("soap", "soap_making", this.workers.length, SOAP_KG_DAY);
    use("bulbs", "incandescent_lamp", n("scholar"), BULB_KG_DAY);
    use("glassware", "experiment", n("scholar"), GLASSWARE_KG_DAY);
    use("radios", "radio", n("scholar") + n("thinker"), RADIO_KG_DAY);
    use("toolbits", "numerical_control", n("smith"), TOOLBIT_KG_DAY);
    use("instruments", "mine_surveying", n("prospector"), INSTR_KG_DAY);
    use("cards", "punched_cards", n("operator"), CARD_KG_DAY);
    use("fibre", "fiber_optics", n("operator"), FIBRE_KG_DAY);
    use("fatlamps", "fat_lamps", n("knapper") + n("hideworker"), LAMP_FAT_DAY, "fat");
    use("billets", "soft_hammers", n("knapper"), BILLET_KG_DAY);
    use("belting", "vulcanization", n("engineman"), BELT_KG_DAY);
    use("containers", "containerization", this.units.filter((u) => u.vehicle).length, CONTAINER_KG_DAY);
    use("tally", "counting", n("thinker"), TALLY_STICKS_DAY, "sticks");
    use("reckon", "mathematics", n("thinker") + n("scholar"), RECKON_CLAY_DAY, "clay");
    use("lamps", "kerosene_lamps", n("scholar"), LAMP_FUEL_DAY, "fuel");
    use("lenses", "lenses", n("stargazer") + n("prospector"), LENS_KG_DAY);
    use("plates", "astrophotography", n("stargazer"), PLATE_KG_DAY);
    use("specula", "reflecting_telescope", n("stargazer"), SPECULUM_KG_DAY);
    use("armillaries", "astronomy", n("stargazer"), ARMILLARY_KG_DAY);
    use("airpumps", "experiment", n("naturalist"), AIRPUMP_KG_DAY);
    use("objectives", "great_refractors", n("stargazer"), OBJECTIVE_KG_DAY);
    use("cells", "telegraph", n("scholar"), CELL_KG_DAY);
    use("magnetrons", "radar", g.gridShare > 0.5 ? n("stargazer") : 0, MAGNETRON_KG_DAY);
    this.driving = false;
    if (has("game_drives") && (g.s.builds.drivelane ?? 0) > 0 && n("hunter") >= DRIVE_HANDS && (r.stones ?? 0) >= DRIVE_STONE_DAY) { r.stones -= DRIVE_STONE_DAY; this.track("stones", -DRIVE_STONE_DAY); this.driving = true; }
    use("bedding", "bedding", this.workers.length, BEDDING_KG_DAY);
    use("raincapes", "rain_capes", this.workers.filter((u) => u.job).length, CAPE_KG_DAY);
    // v0.271: snowshoes are worn (and worn out) only in the cold months
    use("snowshoes", "snowshoes", (this.env?.meanC ?? 10) < 2 ? this.workers.filter((u) => u.job).length : 0, SNOWSHOE_KG_DAY);
    use("poison", "arrow_poison", this.huntWith === "bow" || this.huntWith === "darts" ? n("hunter") : 0, POISON_KG_DAY);
    // v0.192: earth-oven stones crack and are thrown out; without fresh stones the ovens go cold and food is cooked plainly
    if (has("earth_ovens")) { const need = this.workers.length * OVEN_STONE_DAY; g.ovenStones = (r.stones ?? 0) >= need; if (g.ovenStones) { r.stones -= need; this.track("stones", -need); } } else g.ovenStones = true;
    use("sails", "sails", n("scout") + n("fisher"), SAIL_KG_DAY, "cloth");
    // v0.191: torches burn fat when there is fat, or a bundle of sticks when there isn't
    this.torchlit = false;
    if (has("torches")) {
      const out = this.workers.filter((u) => u.job && !u.job.startsWith("research")).length;
      const fat = out * TORCH_FAT_DAY, sticks = out * TORCH_STICKS_DAY;
      if ((r.fat ?? 0) >= fat) { r.fat -= fat; this.track("fat", -fat); this.torchlit = true; }
      else if ((r.sticks ?? 0) >= sticks) { r.sticks -= sticks; this.track("sticks", -sticks); this.torchlit = true; }
    }
    const metalUsers = this.workers.filter((u) => u.job && METAL_JOBS.has(u.job)).length;
    // v0.318: whetstones keep the edges up between visits to the smith
    use("whetstones", "whetstones", metalUsers, WHET_KG_DAY);
    const mNeed = metalUsers * METALTOOL_KG_DAY * metalWear(has) * (has("whetstones") && this.gear.whetstones ? HONED : 1);
    this.metalTooled = has("bronze_working") && metalUsers > 0 && (r.metaltools ?? 0) >= mNeed;
    if (this.metalTooled) { r.metaltools -= mNeed; this.track("metaltools", -mNeed); }
    // v0.175: an oil rig's engine: coal under the boiler, or refined fuel once there are combustion engines
    const drillers = n("driller");
    this.rigPowered = false;
    if (drillers > 0 && rigKind(has) !== "hand") {
      const res: ResourceId = has("combustion_engine") && (r.fuel ?? 0) >= drillers * RIG_FUEL_DAY ? "fuel" : "coal", need = drillers * (res === "fuel" ? RIG_FUEL_DAY * (has("octane_rating") ? OCTANE_SAVE : 1) : RIG_COAL_DAY);
      if ((r[res] ?? 0) >= need) { r[res] -= need; this.track(res, -need); this.rigPowered = true; }
    }
    // v0.177: steam engines pump and wind at the mines and blow the furnaces, on coal; rubber belts wear out
    const pitmen = n("miner") + n("coalminer"), steamUsers = pitmen + n("smelter"), sNeed = steamUsers * STEAM_COAL_DAY;
    this.steamed = has("steam_power") && steamUsers > 0 && (r.coal ?? 0) >= sNeed;
    if (this.steamed) { r.coal -= sNeed; this.track("coal", -sNeed); }
    const blasters = n("miner") + n("shaftminer"), xNeed = blasters * BLAST_NITRATE_DAY;
    this.blasting = has("explosives") && blasters > 0 && (r.nitrate ?? 0) >= xNeed;
    if (this.blasting) { r.nitrate -= xNeed; this.track("nitrate", -xNeed); }
    // v0.265: before dynamite, powder blasting burns black powder
    const pNeedB = blasters * POWDER_KG_DAY;
    this.powdered = has("blasting") && !has("explosives") && (blasters === 0 || (r.powder ?? 0) >= pNeedB);
    if (this.powdered && blasters > 0) { r.powder -= pNeedB; this.track("powder", -pNeedB); }
    // v0.266: rotary rigs lose mud into the rock
    const mNeed2 = drillers * MUD_KG_DAY;
    this.mudded = has("drilling_mud") && (drillers === 0 || (r.mud ?? 0) >= mNeed2);
    if (this.mudded && drillers > 0) { r.mud -= mNeed2; this.track("mud", -mNeed2); }
    // v0.289: roller-cone bits worn out on bottom
    const cbNeed = drillers * CONEBIT_KG_DAY;
    this.bitted = has("tricone_bit") && (drillers === 0 || (r.conebits ?? 0) >= cbNeed);
    if (this.bitted && drillers > 0) { r.conebits -= cbNeed; this.track("conebits", -cbNeed); }
    const bNeed = pitmen * BELT_RUBBER_DAY;
    this.belted = has("rubber_belting") && pitmen > 0 && (r.rubber ?? 0) >= bNeed;
    if (this.belted) { r.rubber -= bNeed; this.track("rubber", -bNeed); }
    const farmers = n("farmer");
    // v0.176: tractors run on diesel (or petrol); without it the farm goes back to oxen and sickles
    const tNeed = farmers * TRACTOR_FUEL_DAY * (has("octane_rating") ? OCTANE_SAVE : 1), tRes: ResourceId = (r.diesel ?? 0) >= tNeed ? "diesel" : "fuel";
    this.tractored = has("tractors") && farmers > 0 && (r[tRes] ?? 0) >= tNeed;
    if (this.tractored) { r[tRes] -= tNeed; this.track(tRes, -tNeed); }
    this.sickled = has("sickles") && farmers > 0 && (r.sickles ?? 0) >= farmers * SICKLE_KG_DAY;
    // v0.297: yokes for the plough oxen, re-cut as the straps chafe
    const yPast = g.s.builds.pasture ?? 0;
    this.yoked = has("ox_yokes") && this.oxPlough && yPast > 0 && (r.yokes ?? 0) >= yPast * YOKE_KG_DAY;
    if (this.yoked) { r.yokes -= yPast * YOKE_KG_DAY; this.track("yokes", -yPast * YOKE_KG_DAY); }
    if (this.sickled) { r.sickles -= farmers * SICKLE_KG_DAY; this.track("sickles", -farmers * SICKLE_KG_DAY); }
    const shafts = n("shaftminer"), scribes = n("scribe"), prospectors = n("prospector");
    this.leatherBuckets = has("leather_buckets") && shafts > 0 && (r.leather ?? 0) >= shafts * BUCKET_KG_DAY;
    if (this.leatherBuckets) { r.leather -= shafts * BUCKET_KG_DAY; this.track("leather", -shafts * BUCKET_KG_DAY); }
    this.papered = has("paper") && scribes > 0 && (r.fiber ?? 0) >= scribes * PAPER_FIBRE_DAY;
    if (this.papered) { r.fiber -= scribes * PAPER_FIBRE_DAY; this.track("fiber", -scribes * PAPER_FIBRE_DAY); }
    // v0.249: X-rays need a doctor, the grid and plates to expose
    const docs = n("doctor"), plateNeed = docs * XRAY_PLATE_DAY;
    this.xrayed = has("x_rays") && docs > 0 && g.gridShare > 0.5 && (r.plates ?? 0) >= plateNeed;
    if (this.xrayed) { r.plates -= plateNeed; this.track("plates", -plateNeed); }
    // v0.248: a press needs type to set and ink to print with
    this.pressed = this.papered && has("printing_press") && (r.typemetal ?? 0) >= scribes * TYPE_KG_DAY && (r.ink ?? 0) >= scribes * INK_KG_DAY;
    if (this.pressed) { r.typemetal -= scribes * TYPE_KG_DAY; this.track("typemetal", -scribes * TYPE_KG_DAY); r.ink -= scribes * INK_KG_DAY; this.track("ink", -scribes * INK_KG_DAY); }
    if (has("native_copper") && prospectors > 0) this.track("copper", g.add("copper", prospectors * NUGGET_KG_DAY));
    const weavers = n("weaver");
    this.bleached = has("chlorine_bleach") && weavers > 0 && (r.chlorine ?? 0) >= weavers * BLEACH_KG_DAY;
    if (this.bleached) { r.chlorine -= weavers * BLEACH_KG_DAY; this.track("chlorine", -weavers * BLEACH_KG_DAY); }
    // v0.282: X-ray tube filaments burn out
    const xUsers = n("researcher") + n("pharmacist");
    this.diffracted = has("xray_crystallography") && xUsers > 0 && g.gridShare > 0.5 && (r.xraytubes ?? 0) >= xUsers * XTUBE_KG_DAY;
    if (this.diffracted) { r.xraytubes -= xUsers * XTUBE_KG_DAY; this.track("xraytubes", -xUsers * XTUBE_KG_DAY); }
    // v0.281: lead-acid plates shed and sulfate; the battery houses renew them with lead and acid
    const banks = this.buildings.filter((b) => b.kind === "batteries").length;
    this.plated = !has("storage_batteries") || banks === 0 || ((r.lead ?? 0) >= banks * PLATE_LEAD_DAY && (r.acid ?? 0) >= banks * PLATE_ACID_DAY);
    if (has("storage_batteries") && banks > 0 && this.plated) { r.lead -= banks * PLATE_LEAD_DAY; r.acid -= banks * PLATE_ACID_DAY; this.track("lead", -banks * PLATE_LEAD_DAY); this.track("acid", -banks * PLATE_ACID_DAY); }
    // v0.280: gauzes tear and lamps are replaced
    const shafts2 = n("shaftminer");
    this.lamped = has("safety_lamp") && (shafts2 === 0 || (r.davylamps ?? 0) >= shafts2 * DAVY_KG_DAY);
    if (this.lamped && shafts2 > 0) { r.davylamps -= shafts2 * DAVY_KG_DAY; this.track("davylamps", -shafts2 * DAVY_KG_DAY); }
    // v0.279: crucibles crack after a few melts
    const smelters = n("smelter");
    this.crucibled = has("crucibles") && (smelters === 0 || (r.crucibles ?? 0) >= smelters * CRUCIBLE_KG_DAY);
    if (this.crucibled && smelters > 0) { r.crucibles -= smelters * CRUCIBLE_KG_DAY; this.track("crucibles", -smelters * CRUCIBLE_KG_DAY); }
    // v0.278: hurdles rot and are mended
    const pastures = g.s.builds.pasture ?? 0;
    this.hurdled = has("hurdles") && pastures > 0 && (r.hurdles ?? 0) >= pastures * HURDLE_KG_DAY;
    if (this.hurdled) { r.hurdles -= pastures * HURDLE_KG_DAY; this.track("hurdles", -pastures * HURDLE_KG_DAY); }
    // v0.273: the cold store's ammonia leaks away; canned food is eaten and the cans go with it
    g.s.fridged = has("refrigeration") && (r.ammonia ?? 0) >= FRIDGE_NH3_DAY;
    if (g.s.fridged) { r.ammonia -= FRIDGE_NH3_DAY; this.track("ammonia", -FRIDGE_NH3_DAY); }
    if (has("canning") && (r.cans ?? 0) > 0) { const open = r.cans * CANS_OPENED_DAY; r.cans -= open; this.track("cans", -open); }
    // v0.267: synthetic dyes for the weavers' cloth
    this.dyed = has("synthetic_dyes") && weavers > 0 && (r.dyes ?? 0) >= weavers * DYE_KG_DAY;
    if (this.dyed) { r.dyes -= weavers * DYE_KG_DAY; this.track("dyes", -weavers * DYE_KG_DAY); }
    // v0.269: composite panels for the rocket builders
    const rocketeers = n("rocketeer");
    this.composited = has("composites") && rocketeers > 0 && (r.composite ?? 0) >= rocketeers * COMPOSITE_KG_DAY;
    if (this.composited) { r.composite -= rocketeers * COMPOSITE_KG_DAY; this.track("composite", -rocketeers * COMPOSITE_KG_DAY); }
    // v0.305: separation bolts for the stages
    this.staged = has("staging") && rocketeers > 0 && (r.sepbolts ?? 0) >= rocketeers * SEPBOLT_KG_DAY;
    if (this.staged) { r.sepbolts -= rocketeers * SEPBOLT_KG_DAY; this.track("sepbolts", -rocketeers * SEPBOLT_KG_DAY); }
    // v0.323: oxidiser for the thruster test stands
    this.hotfired = has("hypergolic_propellants") && rocketeers > 0 && (r.tetroxide ?? 0) >= rocketeers * TETROX_KG_DAY;
    if (this.hotfired) { r.tetroxide -= rocketeers * TETROX_KG_DAY; this.track("tetroxide", -rocketeers * TETROX_KG_DAY); }
    // v0.301: aluminium fluoride to dose the pot lines' cryolite bath
    const potmen = n("potman");
    this.dosed = has("hall_heroult") && potmen > 0 && (r.alfluoride ?? 0) >= potmen * ALF3_KG_DAY;
    if (this.dosed) { r.alfluoride -= potmen * ALF3_KG_DAY; this.track("alfluoride", -potmen * ALF3_KG_DAY); }
    // v0.319: coal for the steam hammers' boilers
    const smiths = n("smith");
    this.hammered = has("steam_hammer") && smiths > 0 && (r.coal ?? 0) >= smiths * HAMMER_COAL_DAY;
    if (this.hammered) { r.coal -= smiths * HAMMER_COAL_DAY; this.track("coal", -smiths * HAMMER_COAL_DAY); }
    // v0.314: bonding wire for the chip engineers
    const engineers = n("engineer");
    this.bonded = has("integrated_circuits") && engineers > 0 && (r.bondwire ?? 0) >= engineers * BOND_KG_DAY;
    if (this.bonded) { r.bondwire -= engineers * BOND_KG_DAY; this.track("bondwire", -engineers * BOND_KG_DAY); }
    // v0.322: germanium for the chip engineers' junctions
    this.junctioned = has("transistors") && engineers > 0 && (r.germanium ?? 0) >= engineers * GERMANIUM_KG_DAY;
    if (this.junctioned) { r.germanium -= engineers * GERMANIUM_KG_DAY; this.track("germanium", -engineers * GERMANIUM_KG_DAY); }
    // v0.321: carbon brushes for every generator that turns a dynamo
    const dynamos = this.buildings.filter((b) => DYNAMO.has(b.kind)).length;
    this.brushed = has("dynamo") && dynamos > 0 && (r.brushes ?? 0) >= dynamos * BRUSH_KG_DAY;
    if (this.brushed) { r.brushes -= dynamos * BRUSH_KG_DAY; this.track("brushes", -dynamos * BRUSH_KG_DAY); }
    // v0.313: porcelain insulators for the lines out of each power station
    const stations = this.buildings.filter((b) => PRIME.has(b.kind)).length;
    this.insulated = has("transformers") && stations > 0 && (r.insulators ?? 0) >= stations * INSUL_KG_DAY;
    if (this.insulated) { r.insulators -= stations * INSUL_KG_DAY; this.track("insulators", -stations * INSUL_KG_DAY); }
    // v0.275: memory chips for the researchers' machines
    const researchers = n("researcher");
    // v0.302: ruby laser rods for the researchers' benches
    this.lased = has("lasers") && researchers > 0 && (r.laserrods ?? 0) >= researchers * LASER_KG_DAY;
    if (this.lased) { r.laserrods -= researchers * LASER_KG_DAY; this.track("laserrods", -researchers * LASER_KG_DAY); }
    this.drammed = has("dram") && researchers > 0 && (r.chips ?? 0) >= researchers * DRAM_KG_DAY;
    if (this.drammed) { r.chips -= researchers * DRAM_KG_DAY; this.track("chips", -researchers * DRAM_KG_DAY); }
    // v0.276: guidance platforms for the rockets
    this.guided = has("inertial_guidance") && rocketeers > 0 && (r.gyros ?? 0) >= rocketeers * GYRO_KG_DAY;
    if (this.guided) { r.gyros -= rocketeers * GYRO_KG_DAY; this.track("gyros", -rocketeers * GYRO_KG_DAY); }
    this.lined = has("regenerative_cooling") && rocketeers > 0 && (r.liners ?? 0) >= rocketeers * LINER_KG_DAY;
    if (this.lined) { r.liners -= rocketeers * LINER_KG_DAY; this.track("liners", -rocketeers * LINER_KG_DAY); }
    this.pumped = has("turbopumps") && rocketeers > 0 && (r.pumpparts ?? 0) >= rocketeers * PUMP_KG_DAY;
    if (this.pumped) { r.pumpparts -= rocketeers * PUMP_KG_DAY; this.track("pumpparts", -rocketeers * PUMP_KG_DAY); }
    // v0.234: every plastered stone or brick building takes a thin new coat now and then
    const walls = this.buildings.filter((b) => STRUCTURE[b.kind] && STRUCTURE[b.kind].kind !== "timber").length, pNeed = walls * PUTTY_KG_DAY;
    this.plastered = has("plaster") && walls > 0 && (r.limeputty ?? 0) >= pNeed;
    if (this.plastered) { r.limeputty -= pNeed; this.track("limeputty", -pNeed); }
    // v0.259: creosote keeps timber buildings from rotting, while there is creosote to retreat them
    const timbers = this.buildings.filter((b) => STRUCTURE[b.kind]?.kind === "timber").length, cNeed = timbers * CREOSOTE_KG_DAY;
    this.creosoted = has("creosoting") && timbers > 0 && (r.creosote ?? 0) >= cNeed;
    if (this.creosoted) { r.creosote -= cNeed; this.track("creosote", -cNeed); }
    // v0.288: milk heated and held at 72 °C, coal to heat it and a thermometer to know it
    this.pasteurized = has("pasteurization") && pastures > 0 && (r.coal ?? 0) >= pastures * PASTEUR_COAL_DAY && (r.thermometers ?? 0) >= pastures * THERMO_KG_DAY;
    if (this.pasteurized) { r.coal -= pastures * PASTEUR_COAL_DAY; r.thermometers -= pastures * THERMO_KG_DAY; this.track("coal", -pastures * PASTEUR_COAL_DAY); this.track("thermometers", -pastures * THERMO_KG_DAY); }
    // v0.286: thatch to patch the roofs of the wooden buildings
    this.thatched = has("thatching") && timbers > 0 && (r.thatch ?? 0) >= timbers * THATCH_KG_DAY;
    if (this.thatched) { r.thatch -= timbers * THATCH_KG_DAY; this.track("thatch", -timbers * THATCH_KG_DAY); }
    const quarriers = n("quarrier");
    this.rollers = has("megaliths") && quarriers > 0 && (r.wood ?? 0) >= quarriers * ROLLER_KG_DAY;
    if (this.rollers) { r.wood -= quarriers * ROLLER_KG_DAY; this.track("wood", -quarriers * ROLLER_KG_DAY); }
    const fishers = n("fisher");
    this.tackle = has("fishing") && fishers > 0 && (r.cord ?? 0) >= fishers * LINE_KG_DAY && (r.bonetools ?? 0) >= fishers * HOOK_KG_DAY;
    if (this.tackle) { r.cord -= fishers * LINE_KG_DAY; r.bonetools -= fishers * HOOK_KG_DAY; this.track("cord", -fishers * LINE_KG_DAY); this.track("bonetools", -fishers * HOOK_KG_DAY); }
  }
  /** v0.44: degrees of cold that clothing shuts out, beyond a hide cloak: tailored furs, then woven layers */
  /** v0.63: woven layers only count while there is linen to replace what wears out */
  get clothesWarmth() { const g = this.game; return (g.has("sewn_clothing") && this.clothed ? 7 : 0) + (g.has("looms") && g.s.r.cloth > 0.5 ? 2 : 0) + (g.has("factory_system") && g.s.r.cloth > 0.5 ? 1 : 0); }
  /** how much a wild food node gives this season, against its yearly mean */
  seasonYield(type: string) {
    if (CLASSIC) return 1;
    const y = SEASON_YIELD[type], e = this.env;
    // v0.90: through a hole in the ice, or not at all while it is too thin to stand on
    const ice = type === "fish" && this.riverIce > 0.5 ? (this.riverIce >= ICE.foot ? 0.4 : 0.15) : 1;
    if (type === "fish" && e && this.fishRun) return (y ? 1 + (y[e.season] - 1) * Math.min(1, Math.max(0.3, (Math.abs(e.lat) - 10) / 25)) : 1) * ice * RUN_CATCH;
    if (!y || !e) return ice;
    const swing = Math.min(1, Math.max(0.3, (Math.abs(e.lat) - 10) / 25));
    const m = 1 + (y[e.season] - 1) * swing;
    // v0.163: foragers who keep a calendar know when things ripen and lose half the lean-season shortfall
    if (type === "berry" && m < 1 && this.game.has("sky_watching")) return (1 - (1 - m) / 2) * ice;
    return m * ice;
  }
  /** The crop a field would sow now: the one the player pinned, if the season allows, or the best one. */
  cropToSow(b: PlacedBuilding) {
    const e = this.env;
    if (!e) return undefined;
    const f = this.fieldOf(b);
    if (b.recipe) { const c = CROP[b.recipe]; return c && cropKnown(c, this.loc.id, this.game.has) && canSow(this.loc, e.dayOfYear, e.meanC, c) ? c : undefined; }
    // v0.110: cane and beets are only worth growing with a sugar mill to take them
    const mill = this.buildings.some((m) => m.kind === "sugarmill");
    return pickCrop(f, this.loc, e.dayOfYear, e.meanC, this.game.has, (c) => c.res === "cane" && !mill);
  }
  /** Fields grow on their own; pastures spread dung on fields nearby. */
  private updateFields(dt: number) {
    const e = this.env;
    if (!e) return;
    const pastures = this.buildings.filter((b) => b.kind === "pasture");
    for (const b of this.buildings) {
      if (b.kind !== "farm") continue;
      const f = this.fieldOf(b);
      waterField(f, dt, this.rainRate, e.meanC, this.irrigated(b), this.game.has("field_drains"));
      const ev = growField(f, dt, e.meanC, this.airC, e.growth, birdGuard((t) => this.game.has(t)));
      const near = pastures.filter((p) => Math.hypot(p.x - b.x, p.y - b.y) <= 12).length;
      if (near) { const d = (dt / DAY) * near; f.n += MANURE.n * d; f.p += MANURE.p * d; f.k += MANURE.k * d; }
      if (ev === "frost") { this.game.log(`Frost killed the ${CROP[f.last!]?.name.toLowerCase() ?? "crop"} in a field.`, "bad"); this.onField(b, "frost"); }
      if (ev === "ripe") { this.game.log(`The ${CROP[f.crop!].name.toLowerCase()} is ripe. Reap it before it sheds.`, "good"); this.onField(b, "ripe"); }
    }
  }
  onField: (b: PlacedBuilding, what: "ripe" | "frost" | "harvest") => void = () => {};
  /** Spread nitrogen fertilizer from the store to bring a field up to this many kg of N a hectare. */
  fertilize(fd: { n: number }, toN: number) {
    const g = this.game;
    let want = Math.max(0, toN - fd.n) * FIELD_HA;
    for (const res of FERTILIZERS) {
      if (want <= 0) break;
      const kg = Math.min(g.s.r[res], fertilizerKg(want, res));
      if (kg <= 0) continue;
      g.s.r[res] -= kg; this.track(res, -kg);
      const n = kg * N_SHARE[res];
      fd.n += n / FIELD_HA; want -= n;
    }
  }
  /** A farmer's minutes at a field: till and sow, weed, or reap. */
  private farmWork(u: Unit, b: PlacedBuilding, f: number) {
    const fd = this.fieldOf(b), g = this.game;
    if (fd.stage === "fallow") {
      const c = this.cropToSow(b);
      if (!c) { u.timer = 0; u.waiting = "season"; return; }
      u.waiting = undefined; u.timer = 1;
      fd.crop = c.id;
      fd.work += f;
      if (fd.work < tillWork(this.oxPlough) * (g.has("iron_ploughshare") && this.metalTooled ? PLOUGHSHARE_TILL : 1) * (this.oxPlough && g.has("horse_harness") ? 0.9 : 1) * (this.yoked ? YOKED_TILL : 1) * (this.tractored ? TRACTOR_TILL : 1)) return;
      // sow: saved seed if there is any, or seed gathered from wild stands, which gives less
      const need = c.seed * 4;
      if (g.s.r[c.res] >= need) { g.s.r[c.res] -= need; this.track(c.res, -need); fd.seed = 1; } else fd.seed = 0.6;
      fd.variety = g.has("high_yield_varieties") ? HYV[c.id] ?? 1 : 1;
      if (g.has("fertilizer")) this.fertilize(fd, c.need.n * 1.2 * fd.variety);
      // v0.92: Thomas meal brings the field's phosphorus up to what the crop needs
      if (g.s.r.thomasmeal > 0 && fd.p < c.need.p * 1.2) {
        const kg = Math.min(g.s.r.thomasmeal, ((c.need.p * 1.2 - fd.p) * FIELD_HA) / MEAL_P);
        g.s.r.thomasmeal -= kg; this.track("thomasmeal", -kg); fd.p += (kg * MEAL_P) / FIELD_HA;
      }
      // v0.148: chaff dug back in: about 0.5% nitrogen, 0.1% phosphorus and 1% potassium, up to 500 kg a field
      if (g.s.r.chaff > 1) { const kg = Math.min(g.s.r.chaff, 500); g.s.r.chaff -= kg; this.track("chaff", -kg); fd.n += (kg * 0.005) / FIELD_HA; fd.p += (kg * 0.001) / FIELD_HA; fd.k += (kg * 0.01) / FIELD_HA; }
      // v0.164: manure from the heap, dug in at sowing
      if (g.has("manuring") && (g.s.r.manure ?? 0) > 1) { const kg = Math.min(g.s.r.manure, MANURE_FIELD_KG); g.s.r.manure -= kg; this.track("manure", -kg); fd.n += (kg * 0.006) / FIELD_HA; fd.p += (kg * 0.001) / FIELD_HA; fd.k += (kg * 0.005) / FIELD_HA; }
      fd.stage = "growing"; fd.gdd = 0; fd.birds = 0; fd.weeds = 0; fd.work = 0;
      this.popup(u.x, u.y - 1.3, `Sowed ${c.name.toLowerCase()}`, "#d8c45a");
      return;
    }
    if (fd.stage === "growing") {
      // hoeing weeds: about a day's work per hectare to clear a badly weedy field
      if (fd.weeds <= 0.01) { u.timer = 0; u.waiting = "growing"; return; }
      u.waiting = undefined; u.timer = 1;
      fd.weeds = Math.max(0, fd.weeds - f / (600 * 4));
      return;
    }
    u.waiting = undefined; u.timer = 1;
    fd.work += f;
    if (fd.work < reapWork() * (g.has("sickles") && this.sickled ? SICKLE_REAP : 1) * (this.tractored ? TRACTOR_REAP : 1)) return;
    const h = harvest(fd), kg = h.kg * (h.res === "grain" && g.has("domestic_einkorn") ? 1.1 : 1);
    // v0.148: cereals come in as sheaves, to be threshed and winnowed on the threshing floor
    const res: ResourceId = h.res === "grain" ? "sheaves" : h.res, amt = h.res === "grain" ? kg / SHEAF_GRAIN : kg;
    const pile = this.pileOf(b.uid);
    pile[res] = (pile[res] ?? 0) + amt;
    this.track(res, amt);
    g.gainXP(10 + kg / 200);
    g.log(`Harvest: ${Math.round(kg).toLocaleString("en-US")} kg of ${CROP[fd.last!].name.toLowerCase()}${res === "sheaves" ? `, in ${Math.round(amt).toLocaleString("en-US")} kg of sheaves to thresh` : ""}.`, "good");
    this.popup(u.x, u.y - 1.3, `+${Math.round(kg)} kg`, "#d8c45a");
    this.onField(b, "harvest");
  }

  // ---------- water: rain, rivers, floods, wells and sickness ----------
  private waterDistCache?: Uint16Array;
  /** Tiles to the nearest river or lake (breadth-first over the grid, worked out once). */
  distToWater(x: number, y: number) {
    if (!this.waterDistCache) {
      const d = new Uint16Array(this.w * this.h).fill(65535), q: number[] = [];
      for (let i = 0; i < d.length; i++) if (this.tiles[i] === 0) { d[i] = 0; q.push(i); }
      for (let h = 0; h < q.length; h++) {
        const i = q[h], x0 = i % this.w, y0 = (i / this.w) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x0 + dx, ny = y0 + dy;
          if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) continue;
          const ni = ny * this.w + nx;
          if (d[ni] > d[i] + 1) { d[ni] = d[i] + 1; q.push(ni); }
        }
      }
      this.waterDistCache = d;
    }
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 65535;
    return this.waterDistCache[y * this.w + x];
  }
  /** rain falling now, mm a day */
  get rainRate() {
    const e = this.env;
    if (!e) return 0;
    return e.weather === "rain" ? 6 + 20 * e.intensity : e.weather === "storm" ? 25 + 40 * e.intensity : 0;
  }
  /** rain over the last day or two, mm (decaying) */
  rainRecent = 0;
  /** tiles under floodwater, until this game time */
  flooded = new Set<number>();
  floodUntil = 0;
  /** Does a field get ditch water? It needs the know-how, a river or lake close by, and a farmer to tend the ditches. */
  irrigated(b: PlacedBuilding) {
    return this.game.has("irrigation") && this.distToWater(b.x + 1, b.y + 1) <= DITCH_RANGE && this.units.some((u) => u.building === b.uid && u.job === "farmer");
  }
  /** People one well can water, from the rock it's dug in. */
  wellServes(b: PlacedBuilding) { return Math.floor(aquiferOf(this.rockAt(b.x, b.y)).yield / WATER_PER_PERSON); }
  /** How many people the wells can water. */
  get wellCapacity() { let n = 0; for (const b of this.buildings) if (b.kind === "well") n += this.wellServes(b); else if (b.kind === "waterworks") n += this.waterworksServes(b); else if (b.kind === "aqueduct") n += Math.floor(this.aqueductFlow(b).litres / WATER_PER_PERSON); return n; }
  /** v0.83: the nearest hillside spring an aqueduct could be led from */
  springFor(x: number, y: number): { x: number; y: number } | undefined {
    let best: { x: number; y: number } | undefined, bd = Infinity;
    const R = AQUEDUCT.range;
    for (let yy = Math.max(1, y - R); yy <= Math.min(this.h - 2, y + R); yy++) for (let xx = Math.max(1, x - R); xx <= Math.min(this.w - 2, x + R); xx++) {
      if (this.tileAt(xx, yy) !== Tile.Hill) continue;
      const d = Math.hypot(xx - x, yy - y);
      if (d < bd && d <= R && d >= 3) { bd = d; best = { x: xx, y: yy }; }
    }
    return best;
  }
  private springCache = new Map<number, { x: number; y: number } | undefined>();
  /** An aqueduct's water: what the spring gives, what the channel can carry, and what reaches town after leaks. */
  aqueductFlow(b: PlacedBuilding) {
    if (!this.springCache.has(b.uid)) this.springCache.set(b.uid, this.springFor(b.x, b.y));
    const src = this.springCache.get(b.uid);
    if (!src) return { litres: 0, spring: 0, channel: 0, src, dist: 0 };
    const dist = Math.hypot(src.x - b.x, src.y - b.y);
    const spring = aquiferOf(this.rockAt(src.x, src.y)).yield * AQUEDUCT.springMult;
    const slope = AQUEDUCT.drop / Math.max(1, dist * TILE_M * AQUEDUCT.wind);
    const channel = channelFlow(AQUEDUCT.width, AQUEDUCT.depth, AQUEDUCT.n, slope) * 86400 * 1000;
    const leak = b.mortar || this.game.has("lime_mortar") ? AQUEDUCT.leakLined : AQUEDUCT.leak;
    return { litres: Math.min(spring, channel) * (1 - leak), spring, channel, src, dist };
  }
  /** Share of people drinking clean water. */
  get cleanWater() {
    if (this.surface !== "earth" || this.game.has("water_treatment")) return 1;
    return Math.min(1, this.wellCapacity / Math.max(1, this.workers.length));
  }
  /** Bouts of sickness per person per day at the moment. */
  get sickRate() {
    const dirty = 1 - this.cleanWater;
    if (dirty <= 0) return 0;
    const warm = Math.max(0.3, Math.min(1.6, 0.5 + this.airC / 30)); // germs breed faster in the warm
    return SICK_RATE * dirty * (1 + this.workers.length / 30) * warm * (this.game.has("sanitation") ? 0.3 : 1) * (this.game.has("soap_making") && this.gear.soap ? SOAPED : 1);
  }
  private updateWater(dt: number) {
    const e = this.env;
    if (!e) return;
    this.rainRecent += (this.rainRate * dt) / DAY;
    this.rainRecent -= this.rainRecent * Math.min(1, (0.7 * dt) / DAY);
    // v0.103: the river's yearly high water spills over the floodplain, unless embankments hold it in
    const stage = this.riverStage, high = stage >= SPILL * peakOf(this.game.s.loc) && peakOf(this.game.s.loc) >= 1.4 && this.riverIce < ICE.wheelStop;
    const rising = high && !this.wasHigh;
    this.wasHigh = high;
    if (rising && !this.game.has("levees")) {
      if (!this.flooded.size) this.floodPlain(true);
      this.floodUntil = Math.max(this.floodUntil, this.game.s.t + (SPILL_DAYS[this.game.s.loc ?? ""] ?? 3) * DAY);
    }
    // a big storm on wet ground: the river bursts its banks across the low land beside it
    if (!this.flooded.size && this.rainRecent > (this.game.has("levees") ? 70 : 40)) this.floodPlain(false);
    if (this.flooded.size && this.game.s.t > this.floodUntil) this.flooded.clear();
    // dirty water: dysentery, and cholera once there are enough people to foul the river badly
    const rate = CLASSIC ? 0 : this.sickRate;
    if (rate > 0) for (const u of this.units) {
      if (u.sick || u.hp <= 0) continue;
      if (this.game.random() < (rate * dt) / DAY) this.infect(u, this.workers.length >= 30 && this.game.random() < 0.15 ? "cholera" : "dysentery");
    }
  }
  /** v0.103: the river was at its yearly high water last step (the flood comes as it rises past it) */
  private wasHigh = false;
  /** the river over the low land beside it: crops standing there are lost, but the silt feeds the next */
  private floodPlain(season: boolean) {
    {
      for (let i = 0; i < this.tiles.length; i++) {
        const t = this.tiles[i];
        if ((t === 1 || t === 2) && this.distToWater(i % this.w, (i / this.w) | 0) <= 2 && ROCKS[this.rock[i]]?.id === "alluvium") this.flooded.add(i);
      }
      if (this.flooded.size) {
        this.floodUntil = this.game.s.t + 2 * DAY;
        let lost = 0;
        for (const b of this.buildings) {
          if (b.kind !== "farm" || ![0, 1].some((dy) => [0, 1].some((dx) => this.flooded.has((b.y + dy) * this.w + b.x + dx)))) continue;
          if (floodField(this.fieldOf(b))) lost++;
        }
        let gone = 0;
        for (let i = 0; i < this.roads.length; i++) {
          const rk = ROADS[this.roads[i]];
          if (rk?.bridge && this.game.random() < (BRIDGE_WASHOUT[rk.key] ?? 0)) { this.roads[i] = 0; gone++; }
        }
        if (gone) { this.roadVersion++; this.game.log(`The flood carried away ${gone} span${gone > 1 ? "s" : ""} of bridge.`, "bad"); }
        const month = MONTHS[this.env?.month ?? 0];
        this.game.log(season ? `The river is in its yearly flood, as it is every ${month}, and spreads over the low ground${lost ? `: ${lost} field${lost > 1 ? "s" : ""} of standing crops lost` : ""}. When it falls it leaves wet silt to sow into.` : `The river floods the low ground${lost ? `: ${lost} field${lost > 1 ? "s" : ""} of crops lost, but the silt will feed the next` : ". Fresh silt on the fields"}.`, lost ? "bad" : "");
        this.onFlood();
      }
    }
  }

  // ---------- disease and medicine ----------
  /** sick people a clinic's doctors can still take in */
  careRoom() {
    const doctors = this.units.filter((u) => u.job === "doctor" && u.state === "station" && !u.sick).length;
    return doctors * PATIENTS_PER_DOCTOR - this.units.filter((u) => u.disease && u.treated).length;
  }
  /** Catch a disease. How long it lasts and whether it kills are settled now, by the nursing and drugs on hand. */
  infect(u: Unit, id: string) {
    const d = DISEASE[id], g = this.game;
    if (!d || u.disease || (u.sick ?? 0) > 0 || u.hp <= 0) return false;
    if ((u.immune?.[id] ?? -1) > g.s.t) return false;
    u.disease = id;
    u.sick = (d.days[0] + g.random() * (d.days[1] - d.days[0])) * DAY;
    const care = this.careRoom() > 0;
    let anti = false;
    if (d.bacterial && g.has("antibiotics") && g.s.r.medicine >= DOSE.course) {
      g.s.r.medicine -= DOSE.course; this.track("medicine", -DOSE.course); anti = true;
      g.s.resistance = Math.min(RESISTANCE.max, (g.s.resistance ?? 0) + RESISTANCE.perCourse);
    }
    u.treated = care || undefined;
    u.fatal = g.random() < caseFatality(d, { care, rehydration: g.has("rehydration"), antibiotics: anti, resistance: g.s.resistance ?? 0 }) || undefined;
    this.popup(u.x, u.y - 1.3, d.name, "#c4566b");
    this.onSick(u);
    return true;
  }
  private recover(u: Unit) {
    const d = DISEASE[u.disease ?? "dysentery"];
    if (d?.immunity) (u.immune ??= {})[d.id] = this.game.s.t + Math.min(d.immunity, 1e9) * DAY;
    u.sick = undefined; u.disease = undefined; u.fatal = undefined; u.treated = undefined;
  }
  /** A serious wound can fester, or give tetanus from the soil. */
  private wounded(u: Unit) {
    const g = this.game;
    if (u.hp > 0 && !u.disease) {
      if (g.random() < (g.has("germ_theory") ? WOUND_INFECTION.antisepsis : WOUND_INFECTION.before)) this.infect(u, "sepsis");
      else if (g.random() < WOUND_TETANUS) this.infect(u, "tetanus");
    }
    this.onInjury(u);
  }
  /** Give one jab to someone who needs it. */
  private vaccinateOne() {
    const g = this.game;
    const vs = DISEASES.filter((d) => d.vaccine && g.has(d.vaccine.tech));
    for (const u of this.units) for (const d of vs) {
      const last = u.vax?.[d.id];
      if (last !== undefined && (d.immunity === 0 || d.immunity === Infinity || g.s.t - last < d.immunity * DAY)) continue;
      if (g.s.r.medicine < DOSE.vaccine) return false;
      g.s.r.medicine -= DOSE.vaccine; this.track("medicine", -DOSE.vaccine);
      (u.vax ??= {})[d.id] = g.s.t;
      if (g.random() < d.vaccine!.efficacy) (u.immune ??= {})[d.id] = g.s.t + (d.immunity && d.immunity < Infinity ? d.immunity : 20 * 365) * DAY;
      return true;
    }
    return false;
  }
  /** Person-to-person spread in crowded rooms, flu from the animals, TB in raw milk; resistance fades. */
  private updateDisease(dt: number) {
    const g = this.game, units = this.units, N = units.length;
    if (!N) return;
    const crowd = Math.max(1, N / Math.max(1, this.beds));
    const cold = this.env ? Math.max(0, Math.min(1, (12 - this.airC) / 20)) : 0.5;
    for (const d of DISEASES) {
      if (!d.r0) continue;
      let I = 0;
      for (const u of units) if (u.disease === d.id) I++;
      if (!I) continue;
      const p = beta(d) * crowd * (g.has("germ_theory") ? QUARANTINE : 1) * (d.id === "influenza" ? 0.5 + cold : 1) * (I / N) * (dt / DAY);
      for (const u of units) if (!u.disease && g.random() < p) this.infect(u, d.id);
    }
    if (g.s.resistance) g.s.resistance = Math.max(0, g.s.resistance - (RESISTANCE.decayPerDay * dt) / DAY);
    if (this.surface !== "earth") return;
    const year = 365 * DAY;
    const herders = this.jobCount("herder");
    if (herders && g.random() < (FLU_SPILLOVER_PER_YEAR * herders * dt) / year) { const u = units[Math.floor(g.random() * N)]; if (this.infect(u, "influenza")) g.log(`${u.name} has caught a new strain of influenza from the animals. It spreads person to person, fastest in the cold and in crowded rooms.`, "bad"); }
    if ((g.s.builds.pasture ?? 0) > 0 && !this.pasteurized) for (const u of units) if (g.random() < (BOVINE_TB_PER_YEAR * dt) / year) this.infect(u, "tuberculosis");
  }
  onFlood: () => void = () => {};
  onSick: (u: Unit) => void = () => {};

  // ---------- v0.88: coal smoke and smog ----------
  /** across the built-up area, m */
  private townWidth() {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const b of this.buildings) { x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + 2); y1 = Math.max(y1, b.y + 2); }
    return x1 > x0 ? Math.sqrt((x1 - x0) * (y1 - y0)) * TILE_M : 0;
  }
  /** what each kind of control leaves of the smoke and SO2 */
  airControls() {
    const g = this.game;
    return {
      smoke: (g.has("smoke_abatement") ? SMOG.abatement : 1) * (g.has("smokeless_zones") ? SMOG.smokeless : 1) * (g.has("tall_chimneys") ? SMOG.tallChimney : 1),
      so2: (g.has("flue_gas_scrubbing") ? 1 - SMOG.scrubber : 1) * (g.has("tall_chimneys") ? SMOG.tallChimney : 1),
    };
  }
  /** Smoke from every grate and furnace mixes under the lid and blows away with the wind; calm winter nights trap it. */
  private updateAir(dt: number) {
    const g = this.game, e = this.env;
    // emissions, g/min, smoothed over about an hour
    const k = Math.min(1, dt / 60);
    this.smokeQ += (this.fumes.smoke / Math.max(dt, 1e-6) - this.smokeQ) * k;
    this.so2Q += (this.fumes.so2 / Math.max(dt, 1e-6) - this.so2Q) * k;
    this.fumes.smoke = 0; this.fumes.so2 = 0;
    const hour = Math.floor(g.s.t / 60);
    if (hour === this.airHour) return;
    this.airHour = hour;
    this.townM = this.townWidth();
    const wind = e?.wind ?? 4;
    this.mixM = mixingHeight(this.night, wind, e?.meanC ?? 12, e?.weather === "fog");
    const c = this.airControls();
    this.smoke = boxConcentration(this.smokeQ, wind, this.mixM, this.townM) * c.smoke;
    this.so2 = boxConcentration(this.so2Q, wind, this.mixM, this.townM) * c.so2;
    // each chimney's plume, downwind of it
    this.stacks.clear();
    for (const [uid, a] of this.stackAcc) this.stacks.set(uid, { smoke: a.smoke / 60, so2: a.so2 / 60 });
    this.stackAcc.clear();
    this.windDir = windToward(e?.lat ?? 50, Math.floor(g.s.t / DAY));
    const stable = this.night && wind < 5, cx = Math.cos(this.windDir), cy = Math.sin(this.windDir), tall = g.has("tall_chimneys");
    const plumes: { x: number; y: number; h: number; q: number }[] = [];
    for (const [uid, q] of this.stacks) {
      const b = this.buildings.find((x) => x.uid === uid);
      if (!b) continue;
      const size = BUILDING[b.kind]?.size ?? 2;
      const h0 = STACK_H[b.kind] ?? 12, h = tall && h0 > 5 ? Math.max(h0, TALL_STACK_M) : h0;
      plumes.push({ x: (b.x + size / 2) * TILE_M, y: (b.y + size / 2) * TILE_M, h, q: q.smoke * c.smoke / (tall ? SMOG.tallChimney : 1) + q.so2 * c.so2 / (tall ? SMOG.tallChimney : 1) });
    }
    this.plumes = plumes; this.plumeAir = { stable, wind, cx, cy };
    const back = this.smoke + this.so2;
    let worst = 0;
    for (const u of this.units) {
      let x = back;
      for (const p of plumes) {
        const dx = u.x * TILE_M - p.x, dy = u.y * TILE_M - p.y;
        x += plumeAt(p.q, dx * cx + dy * cy, -dx * cy + dy * cx, p.h, wind, stable);
      }
      u.smog = x; worst = Math.max(worst, x);
    }
    this.worstAir = worst;
    // bronchitis: an hour's chance for each person, from a hash so the same colony gets the same smog
    for (const u of this.units) {
      const over = (u.smog ?? 0) - SMOG.threshold;
      if (over <= 0 || u.disease || (u.sick ?? 0) > 0 || u.hp <= 0) continue;
      if (hash01(u.id, hour) < (SMOG.bronchitisRate * over) / 24) this.smokeSick(u, hour);
    }
  }
  /** the dirtiest air anyone breathed this hour, µg/m³ of smoke and SO2 */
  worstAir = 0;
  private plumes: { x: number; y: number; h: number; q: number }[] = [];
  private plumeAir = { stable: false, wind: 4, cx: 1, cy: 0 };
  /** v0.91: smoke and SO2 at a tile this hour, µg/m³ (for the air lens) */
  airAt(tx: number, ty: number) {
    const a = this.plumeAir;
    let v = this.smoke + this.so2;
    for (const p of this.plumes) {
      const dx = (tx + 0.5) * TILE_M - p.x, dy = (ty + 0.5) * TILE_M - p.y;
      v += plumeAt(p.q, dx * a.cx + dy * a.cy, -dx * a.cy + dy * a.cx, p.h, a.wind, a.stable);
    }
    return v;
  }
  /** v0.91: what the ground at a tile carries, kPa (for the ground lens) */
  bearingAt(x: number, y: number) { return (BEARING[this.rockAt(x, y).id] ?? 800) * (this.distToWater(x, y) <= WET_GROUND ? 0.5 : 1); }
  private smokeSick(u: Unit, hour: number) {
    const d = DISEASE.bronchitis;
    u.disease = d.id;
    u.sick = (d.days[0] + hash01(u.id + 7919, hour) * (d.days[1] - d.days[0])) * DAY;
    const care = this.careRoom() > 0;
    u.treated = care || undefined;
    u.fatal = hash01(u.id + 104729, hour) < caseFatality(d, { care, resistance: this.game.s.resistance ?? 0 }) || undefined;
    this.popup(u.x, u.y - 1.3, d.name, "#9a8f78");
    this.onSick(u);
  }

  // ---------- deep mines ----------
  /** water the mine's pumps lift, m³ a day */
  minePumping(b?: PlacedBuilding) {
    const gin = this.game.has("horse_gin") ? MINING.gin : 0;
    if (!b?.mine) return gin;
    return gin + this.liftPerDay(this.pumpKW(b), b.mine.depth);
  }
  /** m³ a day a pump driven by this many kW lifts from this depth */
  liftPerDay(kW: number, depth: number) { return kW > 0 ? (kW * 1000 * 86400 * PUMP_EFF) / (RHO_WATER * G * Math.max(5, depth)) : 0; }
  /** kW the mine's pumps want to keep the sump dry */
  pumpNeed(b: PlacedBuilding) {
    const m = b.mine!, gin = this.game.has("horse_gin") ? MINING.gin : 0;
    const want = Math.max(0, this.mineInflow(b) + (m.water > 0.5 ? m.water : 0) - gin);
    return want > 0 ? (want * RHO_WATER * G * Math.max(5, m.depth)) / (86400 * PUMP_EFF * 1000) : 0;
  }
  /** power going to the pumps (they get it before the winding gear) */
  pumpKW(b: PlacedBuilding) { return Math.min(this.powerIn.get(b.uid) ?? 0, this.pumpNeed(b)); }
  /** water seeping in, m³ a day: more the deeper below the water table, and in water-bearing rock */
  mineInflow(b: PlacedBuilding) {
    const m = b.mine!, aq = aquiferOf(this.rockAt(b.x, b.y));
    return MINING.inflowPerM * (aq.yield / 1000) * Math.max(0, m.depth - aq.depth);
  }
  /** 0..1 how breathable the air is down there */
  mineAir(b: PlacedBuilding) { return b.mine!.depth > MINING.badAir && !this.game.has("ventilation") ? 0.5 : 1; }
  /** chance a day of a firedamp explosion */
  firedampRisk(b: PlacedBuilding) {
    const m = b.mine!;
    if (!m.coal) return 0;
    return MINING.firedamp * (m.depth / 100) * (this.game.has("ventilation") ? 0.3 : 1) * (this.game.has("safety_lamp") && this.lamped ? 0.1 : 1) * this.game.safetyMult("firedamp");
  }
  private updateMines(dt: number) {
    for (const b of this.buildings) {
      const m = b.mine;
      if (!m) continue;
      m.water = Math.max(0, m.water + ((this.mineInflow(b) - this.minePumping(b)) * dt) / DAY);
      const crew = this.units.filter((u) => u.building === b.uid && u.state === "station");
      if (crew.length && this.game.random() < (this.firedampRisk(b) * dt) / DAY) {
        for (const u of crew) { u.hp -= 50; u.injured = Math.max(u.injured ?? 0, 3 * DAY); u.hurtBy = "a firedamp explosion"; this.wounded(u); }
        this.game.log(`Firedamp exploded in the coal mine ${Math.round(m.depth)} m down. ${crew.length} hurt.`, "bad");
        this.game.openInquiry("firedamp", `Firedamp explosion in the coal mine, ${Math.round(m.depth)} m down`);
        this.onBlast(b);
      }
    }
  }
  onBlast: (b: PlacedBuilding) => void = () => {};
  /** A shaft miner's minutes: bail out water, sink the shaft, or cut ore. */
  private mineWork(u: Unit, b: PlacedBuilding, f: number) {
    const m = b.mine, g = this.game;
    if (!m) { u.timer = 0; return; }
    u.timer = 1; u.waiting = undefined;
    if (m.water > MINING.floodAt) { m.water = Math.max(0, m.water - (f * MINING.bail) / 600); u.waiting = "flooded"; return; }
    if (m.reserve <= 0) { u.timer = 0; u.waiting = "exhausted"; return; }
    f *= this.designMult(b, "speed");
    const timber = (dm: number) => {
      const need = dm * MINING.timberPerM * this.designMult(b, "timber");
      if (g.s.r.wood < need) return false;
      g.s.r.wood -= need; this.track("wood", -need);
      return true;
    };
    // harder rock cuts slower; fire against the face (and later powder and drills) wins it back
    const rk = this.rockAt(b.x, b.y), cut = cutRate(rk, this.mineHas);
    const fire = g.has("fire_setting") && !this.mineHas("blasting") && rk.ucs > 60;
    const timberAndFire = (dm: number) => {
      if (fire) { const w = dm * FIRE_WOOD_PER_M; if (g.s.r.wood < w + dm * MINING.timberPerM) return false; g.s.r.wood -= w; this.track("wood", -w); }
      return timber(dm);
    };
    f *= cut;
    if (m.depth < MINING.firstLevel) {
      const dm = f / MINING.sinkWork;
      if (!timberAndFire(dm)) { u.timer = 0; u.waiting = "inputs"; return; }
      m.depth = Math.min(MINING.firstLevel, m.depth + dm);
      if (m.depth >= MINING.firstLevel) g.log(`The shaft reached the ore ${MINING.firstLevel} m down.`, "good");
      return;
    }
    const rate = m.res === "tinore" ? 0.7 : 0.9;
    const amt = Math.min(m.reserve, rate * f * this.mineAir(b) * g.handMultiplier * this.toolFactor("shaftminer") * this.pitFactor("shaftminer") * (this.leatherBuckets ? BUCKETS : 1));
    const dm = amt / MINING.orePerM;
    if (!timberAndFire(dm)) { u.timer = 0; u.waiting = "inputs"; return; }
    m.reserve -= amt; m.depth += dm;
    const pile = this.pileOf(b.uid);
    pile[m.res] = (pile[m.res] ?? 0) + amt;
    this.track(m.res, amt);
    // v0.258: the weathered top of a lead vein is rich in calamine (zinc carbonate); once brass is known it is kept, not tipped on the spoil heap
    if (m.res === "leadore" && g.has("brass_making")) { const z = amt * CALAMINE_PER_ORE; pile.calamine = (pile.calamine ?? 0) + z; this.track("calamine", z); }
    // v0.266: and the heavy barite gangue, once drillers want it for their mud
    if (m.res === "leadore" && g.has("drilling_mud")) { const z = amt * BARITE_PER_ORE; pile.barite = (pile.barite ?? 0) + z; this.track("barite", z); }
    // v0.301: and the fluorspar, once the pot lines want fluoride
    if (m.res === "leadore" && g.has("hall_heroult")) { const z = amt * FLUOR_PER_ORE; pile.fluorspar = (pile.fluorspar ?? 0) + z; this.track("fluorspar", z); }
    g.gainXP(amt * 0.2);
    if (m.reserve <= 0) g.log(`The mine is worked out at ${Math.round(m.depth)} m.`, "bad");
  }

  // ---------- power: water wheels, windmills, steam engines ----------
  /** kW delivered to each machine-using building this minute */
  powerIn = new Map<number, number>();
  /** kW each prime mover could give now, and what it's giving */
  powerAvail = new Map<number, number>();
  powerUsed = new Map<number, number>();
  /** which wheel a water wheel is, from what you know and the lie of the land */
  wheelKind(b: PlacedBuilding): WheelKind {
    if (!this.game.has("millwrighting")) return WHEELS.undershot;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (this.tileAt(b.x + dx, b.y + dy) === 4) return WHEELS.overshot;
    return WHEELS.breastshot;
  }
  /** how much of its race a water wheel gets now, 0..1.2: by the river's season, nothing when it's frozen, little in a flood */
  riverFlow() {
    // v0.90: ice in the race stops the wheel long before the river freezes solid
    if (this.riverIce >= ICE.wheelStop) return 0;
    // v0.103: the river's own year, from far upstream, plus a little from rain on the valley; a wheel takes no more
    // than its race carries, and stops when the flood backs the tail water up over it
    const q = this.riverStage + Math.min(0.2, this.rainRecent / 200);
    return q >= DROWN ? 0.25 : Math.min(1.2, 0.2 + 0.8 * q);
  }
  /** v0.103: the river's flow now against its yearly mean */
  get riverStage() { const e = this.env; return e ? regimeAt(this.game.s.loc, e.month, (e.dayOfMonth - 1) / 30.4) : 1; }
  /** wind at the sails, m/s */
  windAt(b: PlacedBuilding) { return (this.env?.wind ?? 4) * WIND.hub * (this.tileAt(b.x, b.y) === 4 ? WIND.hill : 1); }
  /** v0.113: kW a geothermal plant gives here at full reservoir pressure */
  get geoFull() { return geoKW(reservoirOf(this.game.s.loc).tC, this.game.has("binary_cycle")); }
  /** v0.113: the reservoir loses pressure to every plant drawing on it, less with the brine reinjected; rain recharges it */
  private drawReservoir(dt: number) {
    const s = this.game.s, n = this.buildings.filter((b) => b.kind === "geothermal").length;
    if (!n && s.geoP === undefined) return;
    const yr = dt / (DAY * 365), p0 = s.geoP ?? 1;
    const p = Math.max(0.2, Math.min(1, p0 - n * (this.game.has("reinjection") ? DRAW_REINJECTED : DRAW) * yr + (1 - p0) * RECHARGE * yr));
    if (p0 >= 0.8 && p < 0.8) this.game.log("The geothermal wells are losing pressure: a fifth of the steam is gone. Put the spent water back down (reinjection) or drill fewer plants.", "bad");
    s.geoP = p;
  }
  /** v0.112: wind at a turbine's hub, 50 m up */
  turbineWind(b: PlacedBuilding) { return (this.env?.wind ?? 4) * TURBINE_WIND.shear * (this.tileAt(b.x, b.y) === 4 ? WIND.hill : 1); }
  /** ½ρAv³Cp, with the air thinner up high; the sails don't turn in a calm and are furled in a gale */
  windPower(v: number, furl: number = WIND.furl) {
    if (v < WIND.cutIn || v > furl) return 0;
    const rho = RHO_AIR * Math.exp(-locationOf(this.game.s.loc).elevation / 8500);
    return Math.min(WIND.rated, (0.5 * rho * WIND.area * v ** 3 * WIND.cp) / 1000);
  }
  /** above this wind the sails must be furled */
  furlAt(b: PlacedBuilding) { let f = WIND.furl; for (const o of this.partsOf(b)) if (o.furl) f = Math.max(f, o.furl); return f; }
  /** the best steam engine you know how to build */
  engineKind(): EngineKind { let e = ENGINES[0]; for (const k of ENGINES) if (this.game.has(k.tech)) e = k; return e; }
  engineFuel(): (typeof FUEL_ORDER)[number] | undefined { return FUEL_ORDER.find((k) => this.game.s.r[k] > 0.5 && this.game.has(FUEL_TECH[k])); }
  engineCrewed(b: PlacedBuilding) { return this.units.some((u) => u.building === b.uid && u.state === "station" && !u.sick && !u.injured); }
  /** kW this prime mover can give right now */
  primePower(b: PlacedBuilding) {
    if (!this.machineRunning(b)) return 0;
    return this.rawPower(b) * this.designMult(b, "out");
  }
  private rawPower(b: PlacedBuilding) {
    // v0.244: fresh gaskets and drive belts: less steam lost, less slip
    if (b.kind === "steamengine" || b.kind === "powerstation") return this.rawPower0(b) * (this.game.has("vulcanization") && this.gear.belting ? BELTED : 1) * (b.kind === "powerstation" && this.brushed ? BRUSHED : 1);
    return this.rawPower0(b) * (DYNAMO.has(b.kind) && this.brushed ? BRUSHED : 1);
  }
  private rawPower0(b: PlacedBuilding) {
    if (b.kind === "waterwheel") { const k = this.wheelKind(b); return (RHO_WATER * G * k.flow * k.head * k.eff * this.riverFlow()) / 1000; }
    if (b.kind === "windmill") return this.windPower(this.windAt(b), this.furlAt(b));
    if (b.kind === "steamengine") return this.engineCrewed(b) && this.engineFuel() ? this.engineKind().kW : 0;
    if (b.kind === "geothermal") return this.game.has("electricity") ? this.geoFull * (this.game.s.geoP ?? 1) : 0;
    if (b.kind === "windturbine") return this.game.has("electricity") ? turbineKW(this.turbineWind(b), RHO_AIR * Math.exp(-locationOf(this.game.s.loc).elevation / 8500)) : 0;
    if (b.kind === "solarpark") return this.game.has("electricity") && this.env ? solarKW(sunSine(this.env.lat, this.env.dayOfYear, this.env.timeOfDay), this.env.weather) * (this.env.weather === "snow" && this.env.intensity > 0.3 ? 0.2 : 1) : 0;
    if (b.kind === "fissionplant") return this.game.s.r.fuelrods > 0.001 ? PLANT_KW * Math.min(1, this.units.filter((u) => u.building === b.uid && u.state === "station" && !u.sick && !u.injured).length / 2) : 0;
    if (b.kind === "powerstation") return this.game.has("electricity") && this.engineFuel() ? TURBINE.kW * Math.min(1, this.units.filter((u) => u.building === b.uid && u.state === "station" && !u.sick && !u.injured).length / 2) : 0;
    return 0;
  }
  /** kW a building's machines want now: only while someone works there (mine pumps run anyway) */
  powerDemand(b: PlacedBuilding) {
    const use = POWER_USE[b.kind];
    if (!use) return 0;
    const crewed = this.units.some((u) => u.building === b.uid && u.state === "station");
    return (crewed ? this.useKW(b) : 0) + (b.mine ? this.pumpNeed(b) : 0);
  }
  /** kW a building's machines take when running: a computer's depends on what it is built from */
  useKW(b: PlacedBuilding) { if (b.kind === "enrichmentplant" && this.game.has("gas_centrifuge")) return (POWER_USE.enrichmentplant.kW * SWU_KWH.centrifuge) / SWU_KWH.diffusion; return b.kind === "computer" ? this.computerOf(b)?.sw.kW ?? POWER_USE.computer.kW : POWER_USE[b.kind]?.kW ?? 0; }
  /** a computer's switching elements and how it holds its program */
  computerOf(b: PlacedBuilding): { sw: SwitchKind; mem: MemoryKind } | undefined {
    if (b.kind !== "computer" || !b.machine) return undefined;
    const sw = SWITCHES[b.machine.parts.switching], mem = MEMORY[b.machine.parts.memory];
    return sw && mem ? { sw, mem } : undefined;
  }
  /** defects per cm² on the wafers, and the share of chips that work */
  defects() { return this.game.has("clean_rooms") ? DEFECTS.clean : DEFECTS.room; }
  chipYield() { return chipYield(this.defects()); }
  /** recoverable alumina in the bauxite dug here */
  bauxiteGrade() { return bauxiteGrade(this.loc.koppen); }
  /** knowledge a minute one operator gets from this computer at full power */
  computerRate(b: PlacedBuilding) { const c = this.computerOf(b); return c ? computeKnowledge(c.sw.adds, c.mem.share, c.mem.feed) * (1 - downtime(c.sw.failsPerDay, c.sw.fixMin)) : 0; }
  /** how far power from a prime mover reaches this building, in tiles */
  powerReach(to: PlacedBuilding) {
    if (this.game.has("electricity")) return Infinity;
    return to.kind === "mineshaft" && this.game.has("flat_rods") ? REACH.rods : REACH.shaft;
  }
  /** tiles between the edges of two buildings */
  gap(a: PlacedBuilding, b: PlacedBuilding) {
    const sa = BUILDING[a.kind].size, sb = BUILDING[b.kind].size;
    const dx = Math.abs(a.x + sa / 2 - (b.x + sb / 2)) - (sa + sb) / 2, dy = Math.abs(a.y + sa / 2 - (b.y + sb / 2)) - (sa + sb) / 2;
    return Math.max(0, dx, dy);
  }
  /** 0..1 how much of what its machines need the building is getting (pumps come first in a mine) */
  powerShare(b: PlacedBuilding) {
    const use = POWER_USE[b.kind];
    if (!use) return 0;
    const got = (this.powerIn.get(b.uid) ?? 0) - (b.mine ? this.pumpKW(b) : 0);
    return Math.max(0, Math.min(1, got / this.useKW(b)));
  }
  /** Share out what the wheels, mills and engines give, nearest first; engines burn fuel for what they give. */
  private updatePower(dt: number) {
    this.powerIn.clear(); this.powerAvail.clear(); this.powerUsed.clear(); this.wiredIn.clear(); this.wireLost = 0;
    const sources = this.buildings.filter((b) => PRIME.has(b.kind));
    const g = this.game, elec = g.has("electricity"), out = g.s.t < this.blackoutUntil;
    const banks = elec ? this.buildings.filter((b) => b.kind === "batteries") : [];
    // v0.205: how much of what the colony's machines ask for the grid actually gives; electric light and motors only
    // help where the current reaches
    const share = (v: number) => { if (this.surface === "earth") g.gridShare += (v - g.gridShare) * Math.min(1, dt / 30); };
    if (!sources.length && !banks.length) { share(0); return; }
    for (const s of sources) this.powerAvail.set(s.uid, this.primePower(s));
    let totalWant = 0;
    const short = new Map<PlacedBuilding, number>();
    let wiredWant = 0, wiredGot = 0;
    for (const c of this.buildings) {
      let need = this.powerDemand(c);
      if (need <= 0) continue;
      totalWant += need;
      const mech = this.mechReach(c);
      // shafts and belts from anything close by; with electricity, wires from anywhere (nearest first)
      const near = sources.filter((s) => !WIRED.has(s.kind) && this.gap(s, c) <= mech || elec).sort((a, b) => this.gap(a, c) - this.gap(b, c));
      let got = 0, wired = 0;
      for (const s of near) {
        const byWire = WIRED.has(s.kind) || this.gap(s, c) > mech;
        if (byWire && out) continue;
        const left = (this.powerAvail.get(s.uid) ?? 0) - (this.powerUsed.get(s.uid) ?? 0);
        if (left <= 0) continue;
        const k = byWire ? this.wireEff(s, c, need) : 1;
        const take = Math.min(left, need / k);
        this.powerUsed.set(s.uid, (this.powerUsed.get(s.uid) ?? 0) + take);
        got += take * k; need -= take * k;
        if (byWire) { wired += take * k; this.wireLost += take * (1 - k); }
        if (need <= 1e-9) break;
      }
      if (elec && need > 1e-9) { short.set(c, need); wiredWant += need; }
      if (wired > 0) { this.wiredIn.set(c.uid, wired); wiredWant += wired; wiredGot += wired; }
      if (got > 0) this.powerIn.set(c.uid, got);
    }
    // batteries make up what's short, then soak up what's spare
    if (banks.length && !out) {
      const h = dt / 60;
      let gap = [...short.values()].reduce((a, b) => a + b, 0), give = 0;
      for (const b of banks) { const kw = Math.min(BATTERY.kW, ((b.charge ?? 0) / h), gap - give); if (kw <= 0) continue; b.charge = (b.charge ?? 0) - kw * h; give += kw; }
      if (give > 0) for (const [c, n] of short) { const add = (give * n) / gap; this.powerIn.set(c.uid, (this.powerIn.get(c.uid) ?? 0) + add); this.wiredIn.set(c.uid, (this.wiredIn.get(c.uid) ?? 0) + add); wiredGot += add; }
      for (const b of banks) {
        let room = Math.min(BATTERY.kW, (this.batteryKWh - (b.charge ?? 0)) / (h * BATTERY.eff));
        for (const s of sources) {
          if (room <= 0) break;
          const left = (this.powerAvail.get(s.uid) ?? 0) - (this.powerUsed.get(s.uid) ?? 0);
          if (left <= 0) continue;
          const take = Math.min(left, room);
          this.powerUsed.set(s.uid, (this.powerUsed.get(s.uid) ?? 0) + take);
          b.charge = Math.min(this.batteryKWh, (b.charge ?? 0) + take * h * BATTERY.eff); room -= take;
        }
      }
      gap = 0;
    }
    let totalGot = 0;
    for (const v of this.powerIn.values()) totalGot += v;
    share(out ? 0 : totalWant > 0 ? Math.min(1, totalGot / totalWant) : sources.length ? 1 : 0);
    // when the wires are asked for far more than the generators give, the grid trips
    if (elec && !out && wiredWant > 5 && wiredGot < 0.7 * wiredWant) {
      this.blackoutUntil = g.s.t + BLACKOUT_MIN;
      g.log(`Blackout: the machines asked for ${Math.round(wiredWant)} kW and the generators could give ${Math.round(wiredGot)}. The grid is down for half an hour. Build more generators or batteries, or put fewer people on powered work.`, "bad");
    }
    // engines burn fuel for the work they do: kg = energy / (efficiency × heat of the fuel)
    for (const s of sources) {
      // v0.105: the reactor burns fuel rods by the energy it sends out, and the same mass comes out spent
      if (s.kind === "fissionplant") { const kg = Math.min(g.s.r.fuelrods, ((this.powerUsed.get(s.uid) ?? 0) * dt) / 60 / KWH_PER_KG); if (kg > 0) { g.s.r.fuelrods -= kg; this.track("fuelrods", -kg); g.s.r.spentfuel += kg; this.track("spentfuel", kg); } continue; }
      if (s.kind !== "steamengine" && s.kind !== "powerstation") continue;
      const used = this.powerUsed.get(s.uid) ?? 0, fuel = this.engineFuel();
      if (used <= 0 || !fuel) continue;
      const kg = (used * 1000 * 60 * dt) / (this.engineEff(s) * this.fuelMJ(fuel) * 1e6);
      g.s.r[fuel] = Math.max(0, g.s.r[fuel] - kg); this.stackOf = s.uid; this.track(fuel, -kg); this.stackOf = undefined;
      if (s.kind === "steamengine" && g.random() < (this.boilerRisk(s) * dt) / DAY) this.boilerBurst(s);
    }
  }
  /** the crude oil under this colony */
  crude(): Crude { return CRUDES[LOCATION_CRUDE[this.game.s.loc] ?? "brent"] ?? REF_CRUDE; }
  /** gas burned off at the wells (kg, since the start) */
  flared = 0;
  /** kW each building gets by wire this minute, and what the wires lose in all */
  wiredIn = new Map<number, number>();
  wireLost = 0;
  /** the grid is down until this game time */
  blackoutUntil = 0;
  /** how far shafts and belts carry power, tiles */
  mechReach(to: PlacedBuilding) { return to.kind === "mineshaft" && this.game.has("flat_rods") ? REACH.rods : REACH.shaft; }
  /** the voltage you know how to send power at */
  gridKind(): Grid { let k = GRIDS[0]; for (const x of GRIDS) if (this.game.has(x.tech)) k = x; return k; }
  /** share of the power that arrives when sent by wire from s to c: dynamo and motor, and the line's resistance */
  wireEff(s: PlacedBuilding, c: PlacedBuilding, kW: number) {
    const k = this.gridKind();
    const eff = MACHINE_EFF * MACHINE_EFF * (1 - lineLoss(kW, k.volts, Math.max(1, this.gap(s, c)) * MAINS.tileM, k.area));
    // v0.313: sound insulators keep the current from leaking to earth along the poles
    return this.insulated ? 1 - (1 - eff) * INSULATED : eff;
  }
  /** fuel an engine burns a day at full power, kg */
  engineBurn(fuel = this.engineFuel() ?? "coal", b?: PlacedBuilding) { const k = this.engineKind(); return (k.kW * 1000 * 86400) / (this.engineEff(b) * this.fuelMJ(fuel) * 1e6); }
  /** how much of the fuel's heat this engine turns into work */
  engineEff(b?: PlacedBuilding): number { if (b?.kind === "powerstation") return this.turbineEff(b); return this.engineKind().eff * (b ? this.designMult(b, "eff") * this.coolingFactor(b) : 1) * (this.game.has("thermodynamics") ? 1.1 : 1) * (this.game.has("boring_mill") ? 1.15 : 1); }
  /** cold condenser water: a river or lake, a well or a cooling tower close by */
  coolingWater(b: PlacedBuilding) { return this.distToWater(b.x, b.y) <= 3 || this.buildings.some((o) => (o.kind === "well" || o.kind === "coolingtower") && this.gap(o, b) <= 3); }
  /** the condenser's temperature, K: warm tank water costs efficiency by Carnot */
  condenserK(b: PlacedBuilding) { return this.coolingWater(b) ? CONDENSER_K.cold : CONDENSER_K.warm; }
  private coolingFactor(b: PlacedBuilding) { const th = satT(this.engineKind().bar) + 273.15; return carnot(th, this.condenserK(b)) / carnot(th, CONDENSER_K.cold); }
  /** the Carnot limit for this engine now */
  engineCarnot(b: PlacedBuilding) { return carnot(satT(this.engineKind().bar) + 273.15, this.condenserK(b)); }
  /** heat an engine throws away, kW: everything the fuel gave that didn't become work */
  engineWaste(b: PlacedBuilding) { const used = this.powerUsed.get(b.uid) ?? 0; return used > 0 ? used / this.engineEff(b) - used : 0; }
  /** water a pumping station gets to the town, m³ a day: pump power against the standpipe and the friction in the main */
  waterworksFlow(b: PlacedBuilding) {
    const kW = this.powerIn.get(b.uid) ?? 0;
    if (kW <= 0) return 0;
    const pipe = this.partsOf(b).find((o) => o.pipe)?.pipe;
    if (!pipe) return 0;
    const l = Math.max(1, Math.hypot(b.x - this.camp.x, b.y - this.camp.y)) * MAINS.tileM;
    return pipeFlow(kW, MAINS.pumpEff * this.designMult(b, "eff"), MAINS.head, l, pipe.d, pipe.eps, pipe.maxHead) * 86400;
  }
  /** people a pumping station waters */
  waterworksServes(b: PlacedBuilding) { return Math.floor((this.waterworksFlow(b) * 1000) / WATER_PER_PERSON); }
  /** chance a day the boiler bursts: the engine's pressure, its boiler and valve, wear, and what inquiries taught */
  boilerRisk(b: PlacedBuilding) { return this.engineKind().boilerRisk * (0.5 + 4 * (b.wear ?? 0)) * this.designMult(b, "risk") * this.game.safetyMult("boiler"); }
  /** A boiler bursts: the engine house is wrecked and anyone near is scalded. */
  boilerBurst(b: PlacedBuilding) {
    const near = this.units.filter((u) => u.building === b.uid || Math.hypot(u.x - (b.x + 0.5), u.y - (b.y + 0.5)) < 2.5);
    if (!this.remove(b, 0.1)) return;
    for (const u of near) { u.hp -= 40; u.injured = Math.max(u.injured ?? 0, 3 * DAY); u.hurtBy = "a boiler explosion"; this.wounded(u); }
    this.game.log(`A boiler burst and wrecked the engine house.${near.length ? ` ${near.length} scalded.` : ""}`, "bad");
    this.game.openInquiry("boiler", "Boiler explosion at the engine house");
    this.onBlast(b);
  }
  /** a power station's turbine: much bigger and more efficient than any piston engine */
  turbineEff(b: PlacedBuilding) { return TURBINE.eff * this.coolingFactor(b) * (this.game.has("thermodynamics") ? 1.1 : 1); }
  /** what the colony's prime movers give and what's asked of them, kW */
  powerTotals() {
    let avail = 0, used = 0, want = 0;
    for (const v of this.powerAvail.values()) avail += v;
    for (const v of this.powerUsed.values()) used += v;
    for (const b of this.buildings) want += this.powerDemand(b);
    return { avail, used, want };
  }

  // ---------- machines you design: parts, wear, breakdowns, refits ----------
  /** the options fitted in each slot */
  partsOf(b: PlacedBuilding): PartOption[] {
    const m = b.machine;
    if (!m) return [];
    return Object.entries(m.parts).map(([slot, id]) => partOf(b.kind, slot, id)).filter((o): o is PartOption => !!o);
  }
  /** product of one effect over the fitted parts; worn-out parts slow the work */
  designMult(b: PlacedBuilding, key: "speed" | "fuel" | "risk" | "out" | "eff" | "timber") {
    let m = 1;
    for (const o of this.partsOf(b)) m *= o[key] ?? 1;
    if ((key === "speed" || key === "out") && b.machine && Object.values(b.machine.cond).some((c) => c < WORN)) m *= 0.8;
    return m;
  }
  designHeat(b: PlacedBuilding) { let h = 0; for (const o of this.partsOf(b)) h += o.heat ?? 0; return h; }
  /** heat a building adds over its fuel: its parts, and for a blast furnace its tall stack and a powered blast */
  buildingHeat(b: PlacedBuilding) { let h = this.designHeat(b); if (b.kind === "blastfurnace") h += 100 + 200 * this.powerShare(b); return h; }
  /** a slot whose part has worn right through */
  brokenSlot(b: PlacedBuilding) { const m = b.machine; if (!m) return undefined; return Object.keys(m.cond).find((k) => m.cond[k] <= 0); }
  /** a machine that can work now: nothing broken and nothing being fitted */
  machineRunning(b: PlacedBuilding) { return !b.machine || (!b.machine.fit && !this.brokenSlot(b)); }
  /** Choose a different part for a slot. Paid now; the machine stops while it's fitted. */
  setPart(b: PlacedBuilding, slot: string, option: string) {
    const o = partOf(b.kind, slot, option), m = b.machine, g = this.game;
    if (!o || !m || m.fit || m.parts[slot] === option || !g.has(o.requires) || !g.canAfford(o.cost)) return false;
    g.pay(o.cost);
    m.fit = { slot, option, work: 0, need: FIT_WORK, paid: true };
    g.log(`Fitting a ${o.name.toLowerCase()} to the ${BUILDING[b.kind].name.toLowerCase()}.`);
    return true;
  }
  /** what replacing a worn-out part takes: spare parts if there are enough, otherwise its materials (or a fifth of the building's) and twice the work */
  replaceCost(b: PlacedBuilding, slot: string): { spares: number; cost: Partial<Record<ResourceId, number>> } {
    const o = partOf(b.kind, slot, b.machine!.parts[slot])!;
    const sp = this.game.has("interchangeable_parts") ? Math.max(1, Math.ceil(o.spares * 0.75)) : o.spares; // v0.171: parts made to gauge
    if (o.spares > 0 && this.game.s.r.spares >= sp) return { spares: sp, cost: {} };
    const raw = Object.keys(o.cost).length ? o.cost : Object.fromEntries(Object.entries(BUILDING[b.kind].cost).map(([k, v]) => [k, Math.ceil(v! * 0.2)]));
    return { spares: 0, cost: raw };
  }
  /** v0.260: a repair is welded (30% less work) only with rods in store and current for the arc; the rods are used up */
  weld() {
    const g = this.game, r = g.s.r;
    if (!g.has("arc_welding") || this.surface !== "earth" || g.gridShare < 0.3 || (r.electrodes ?? 0) < ELECTRODES_PER_FIT) return 1;
    r.electrodes -= ELECTRODES_PER_FIT; this.track("electrodes", -ELECTRODES_PER_FIT);
    return WELDED;
  }
  /** Fitting work: start a replacement for a broken part, pay for it, then put the hours in. */
  private fitWork(u: Unit | undefined, b: PlacedBuilding, f: number) {
    const m = b.machine!, g = this.game;
    if (!m.fit) {
      const slot = this.brokenSlot(b);
      if (!slot) return;
      m.fit = { slot, option: m.parts[slot], work: 0, need: FIT_WORK * this.weld(), paid: false };
    }
    const fit = m.fit;
    if (!fit.paid) {
      const c = this.replaceCost(b, fit.slot);
      if (c.spares) { g.s.r.spares -= c.spares; this.track("spares", -c.spares); }
      else if (g.canAfford(c.cost)) { g.pay(c.cost); fit.need *= 2; }
      else { if (u) { u.timer = 0; u.waiting = "inputs"; } return; }
      fit.paid = true;
    }
    if (u) { u.timer = 1; u.waiting = "fitting"; }
    fit.work += f;
    if (fit.work >= fit.need) {
      const o = partOf(b.kind, fit.slot, fit.option);
      m.parts[fit.slot] = fit.option; m.cond[fit.slot] = 1; m.fit = undefined;
      g.log(`The ${BUILDING[b.kind].name.toLowerCase()} has a new ${o?.name.toLowerCase() ?? "part"}.`, "good");
    }
  }
  /** Parts wear while their machine works; worn-through parts break. Machines with nobody to fit parts get millwrights in, slowly. */
  private updateMachines(dt: number) {
    for (const b of this.buildings) {
      const m = b.machine;
      if (!m) continue;
      const crew = this.units.filter((u) => u.building === b.uid && u.state === "station");
      if (m.fit || this.brokenSlot(b)) { if (!crew.length) this.fitWork(undefined, b, dt * 0.5); continue; }
      const working = crew.some((u) => u.timer > 0) || (b.kind === "garage" && this.units.some((u) => u.shed === b.uid && u.state === "walk")) || (this.powerUsed.get(b.uid) ?? 0) > 0 || (b.kind === "waterwheel" || b.kind === "windmill") && (this.powerAvail.get(b.uid) ?? 0) > 0;
      if (!working) continue;
      for (const [slot, id] of Object.entries(m.parts)) {
        const o = partOf(b.kind, slot, id);
        if (!o || o.life >= 9999) continue;
        const before = m.cond[slot] ?? 1;
        m.cond[slot] = before - dt / (o.life * DAY * (this.game.has("alloy_steels") ? 1.5 : 1) * (this.game.has("engineering") ? ENGINEERED_LIFE : 1));
        if (before > 0 && m.cond[slot] <= 0) { this.game.log(`The ${o.name.toLowerCase()} of a ${BUILDING[b.kind].name.toLowerCase()} wore out. It stops until a new one is fitted.`, "bad"); this.onBreak(b, o); }
      }
    }
  }
  onBreak: (b: PlacedBuilding, o: PartOption) => void = () => {};

  /** An operator's minute at the computer. Parts fail at random, the whole machine stops while the
   *  failed one is found, and a failed tube needs another from stock. */
  private computeWork(u: Unit, b: PlacedBuilding, f: number, dt: number) {
    const g = this.game, c = this.computerOf(b);
    if (!c) { u.timer = 0; return; }
    if (b.tubeOut) {
      if (g.s.r.tubes < TUBE_KG) { u.timer = 0; u.waiting = "tubes"; return; }
      g.s.r.tubes -= TUBE_KG; this.track("tubes", -TUBE_KG);
      b.tubeOut = false; b.down = g.s.t + c.sw.fixMin;
    }
    if (b.down && g.s.t < b.down) { u.timer = 1; u.waiting = "debugging"; return; }
    const crew = Math.max(1, this.units.filter((x) => x.building === b.uid && x.state === "station" && x.job === "operator").length);
    if (g.random() < (c.sw.failsPerDay * dt) / DAY / crew) {
      b.fails = (b.fails ?? 0) + 1;
      if (c.sw.id === "tube") b.tubeOut = true; else b.down = g.s.t + c.sw.fixMin;
      u.timer = 0; u.waiting = "debugging";
      return;
    }
    u.timer = 1; u.waiting = undefined;
    g.add("knowledge", computeKnowledge(c.sw.adds, c.mem.share, c.mem.feed) * f * (g.has("punched_cards") && this.gear.cards ? CARDED : 1) * (g.has("fiber_optics") && this.gear.fibre ? FIBRED : 1));
  }

  // ---------- construction: ground, wear, collapse, bridges ----------
  /** What the ground under a building can carry, kPa: the rock, halved when waterlogged, more with footings. */
  bearing(b: PlacedBuilding) {
    const size = BUILDING[b.kind].size;
    let worst = Infinity;
    for (let y = b.y; y < b.y + size; y++) for (let x = b.x; x < b.x + size; x++) {
      const v = this.bearingAt(x, y);
      if (v < worst) worst = v;
    }
    return worst * (b.footing === "concrete" ? 8 : b.footing === "stone" ? 3 : 1);
  }
  /** How hard a building presses on its ground compared with what the ground can carry. Over 1, it sinks and cracks. */
  loadRatio(b: PlacedBuilding) { const st = STRUCTURE[b.kind]; return st && this.surface === "earth" ? st.load / this.bearing(b) : 0; }
  /** Would this kind of building, put here, sink? (for placing) */
  overloadAt(kind: string, x: number, y: number) {
    const st = STRUCTURE[kind];
    if (!st || this.surface !== "earth") return 0;
    const g = this.game, b = BUILDING[kind];
    const footing = g.has("concrete") && g.s.r.cement >= b.size * b.size * 4 && st.load >= 30 ? "concrete" : g.has("foundations") && st.load >= 15 ? "stone" : undefined;
    return st.load / this.bearing({ uid: -1, kind, x, y, footing });
  }
  /** Fraction of its life a building loses per day here and now. */
  wearRate(b: PlacedBuilding) {
    const st = STRUCTURE[b.kind];
    if (!st || this.surface !== "earth") return 0;
    let r = 1 / (st.life * 365);
    if (b.mortar) r /= 3;
    // v0.166: mudbrick walls for houses; lime plaster over stone and brick
    if (st.kind === "timber" && BUILDING[b.kind]?.housing && this.game.has("mudbrick")) r *= 0.5;
    if (st.kind !== "timber" && this.game.has("plaster") && this.plastered) r *= 0.75; // v0.234: only while there is putty to replaster with
    // damp rots timber: wetter places wear wooden buildings faster
    if (st.kind === "timber" && this.creosoted) r *= CREOSOTED;
    if (st.kind === "timber" && this.thatched) r *= THATCHED;
    if (st.kind === "timber") { const wet = locationOf(this.game.s.loc).wetDays.reduce((a, d) => a + d, 0); r *= (0.5 + wet / 120) * localRot(this.game.s.loc); } // v0.89: and some woods resist rot
    const over = this.loadRatio(b);
    if (over > 1) r += 0.01 * (over - 1) * (this.game.has("geometry") ? 0.5 : 1); // settlement cracks
    const e = this.env;
    if (e?.weather === "storm" && st.kind === "timber") r += 0.01 * e.intensity * (this.thatched ? 0.5 : 1);
    if (this.flooded.size && this.flooded.has(b.y * this.w + b.x) && st.kind !== "steel") r += 0.05;
    return r;
  }
  private updateWear(dt: number) {
    if (this.surface !== "earth" || CLASSIC) return; // v0.329: no wear, quakes, predators or gear in Classic
    const fallen: PlacedBuilding[] = [];
    for (const b of this.buildings) {
      if (!STRUCTURE[b.kind]) continue;
      b.wear = (b.wear ?? 0) + (this.wearRate(b) * dt) / DAY;
      if (b.wear >= 1) fallen.push(b);
    }
    for (const b of fallen) this.collapse(b);
    // v0.74: earthquakes, as often as they really strike here
    const rate = QUAKE_PER_YEAR[this.game.s.loc ?? ""] ?? 0.001;
    // rolled once a game day from its own hash, so quakes don't disturb the rest of the simulation's dice
    const day = Math.floor(this.game.s.t / DAY);
    if (day !== this.quakeDay) {
      this.quakeDay = day;
      const h = quakeHash(this.seed, day);
      if (h < rate / 365) this.quake(0.5 + quakeHash(this.seed + 1, day) * 0.5);
      if (this.surface === "earth") { this.spaceWeather(day); this.prowl(day); this.knap(); this.wearGear(); this.tendDogs(); this.migrate(day); this.tendHerd(); }
    }
  }
  /** v0.121: hours each person spent working out beyond the camp today, weighted for the dark */
  wild = new Map<number, number>();
  /** v0.121: once a day, each person who worked out in the wild may have met a predator */
  private prowl(day: number) {
    const pr = predatorOf(this.game.s.loc), g = this.game;
    for (const [id, hours] of this.wild) {
      const u = this.units.find((x) => x.id === id);
      if (!u || hours <= 0) continue;
      if (quakeHash(this.seed + 11 + id * 31, day) >= attackChance(hours, pr.danger, g.has)) continue;
      const dmg = 20 + 45 * quakeHash(this.seed + 12 + id * 31, day);
      u.hp -= dmg; u.hurtBy = `a ${pr.name}`; u.injured = Math.max(u.injured ?? 0, 720 + 1440 * quakeHash(this.seed + 13 + id * 31, day));
      this.predatorAt = { x: u.x, y: u.y, t: g.s.t };
      this.popup(u.x, u.y - 1, `${u.name} attacked`, "#e2675c");
      if (u.hp > 0) {
        g.log(`${u.name} was attacked by a ${pr.name} working out from camp, and needs to rest.${g.s.seen.predator ? "" : ` This land has ${pr.plural}. ${g.has("dogs") ? "" : "Dogs stand guard; "}${g.has("torches") ? "" : "torches keep them back after dark; "}working closer to camp is safer.`}`, "bad");
        this.wounded(u);
      }
      g.s.seen.predator = 1;
    }
    this.wild.clear();
    // v0.278: predators take animals from the pastures at night
    if ((g.s.herd ?? 0) > 0 && (g.s.builds.pasture ?? 0) > 0) {
      const lost = herdLoss(g.s.herd!, pr.danger, g.has, this.hurdled);
      g.s.herd = Math.max(0, g.s.herd! - lost); this.preyTaken += lost;
      if (this.preyTaken >= 1) { const n = Math.floor(this.preyTaken); this.preyTaken -= n; g.log(`${n === 1 ? "An animal was" : `${n} animals were`} taken from the pasture in the night by ${pr.plural}.${g.has("hurdles") ? (this.hurdled ? "" : " The fold needs hurdles.") : ""}`, "bad"); }
    }
  }
  /** v0.134: the salmon are running in the river */
  get fishRun() { return this.surface === "earth" && !!this.env && !!runOn(this.game.s.loc, this.env.dayOfYear) && this.riverIce < 0.5; }
  /** v0.133: once a day, a migrating herd may arrive within reach of camp, or move on */
  private migrate(day: number) {
    const g = this.game, e = this.env;
    if (!e) return;
    const t = g.s.t;
    if (this.nodes.some((n) => n.migrant != null && n.migrant <= t)) {
      const gone = new Set(this.nodes.filter((n) => n.migrant != null && n.migrant <= t).map((n) => n.id));
      this.nodes = this.nodes.filter((n) => !gone.has(n.id));
      for (const id of gone) this.nodeById.delete(id);
      for (const u of this.units) if (u.node != null && gone.has(u.node)) u.node = undefined;
    }
    const run = runOn(g.s.loc, e.dayOfYear);
    if (run && e.dayOfYear === run.start) g.log(`The ${run.fish} are running up the river to spawn. For ${Math.round(run.days / 7)} weeks the fishing gives ${RUN_CATCH} times the usual catch.${g.has("fishing") ? "" : " Learn fishing to share in it."}`, "good");
    const win = herdWindow(g.s.loc, e.dayOfYear), m = migrationOf(g.s.loc);
    if (!win || !m || this.nodes.some((n) => n.migrant != null)) return;
    const a0 = quakeHash(this.seed + 21, day) * Math.PI * 2, r = HERD_R[0] + quakeHash(this.seed + 22, day) * (HERD_R[1] - HERD_R[0]);
    const until = t + (win.start + win.days - e.dayOfYear) * DAY;
    let id = this.nodes.reduce((mx, n) => Math.max(mx, n.id), 0) + 1, made = 0;
    for (let i = 0; i < HERD_TRAILS * 2 && made < HERD_TRAILS; i++) {
      const a = a0 + (i - HERD_TRAILS) * 0.11;
      const x = Math.round(this.camp.x + 1 + Math.cos(a) * r), y = Math.round(this.camp.y + 1 + Math.sin(a) * r);
      if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1 || this.tiles[y * this.w + x] === Tile.Water || this.nodes.some((n) => n.x === x && n.y === y) || this.buildingAt(x, y)) continue;
      const n: ResourceNode = { id: id++, type: "game", x, y, amount: 60, max: 60, ox: (quakeHash(this.seed + 23 + i, day) - 0.5) * 0.4, oy: (quakeHash(this.seed + 24 + i, day) - 0.5) * 0.4, scale: 1, migrant: until };
      this.nodes.push(n); this.nodeById.set(n.id, n); this.reveal(x + 0.5, y + 0.5, 3); made++;
    }
    if (!made) return;
    const dirs = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
    const side = dirs[Math.round(((a0 % (Math.PI * 2)) / (Math.PI / 4))) % 8];
    g.log(`${m.plural[0].toUpperCase()}${m.plural.slice(1)} are passing ${Math.round(r)} tiles to the ${side}, heading ${win.dir}. ${g.has("spears") ? "Hunters will find plenty for a few days." : "With spears, hunters could take some as they pass."}`, "good");
    this.popup(this.camp.x + 1, this.camp.y - 1, `The ${m.name} are passing`, "#e9c46a");
  }
  /** where the last attack happened, for the renderer */
  predatorAt?: { x: number; y: number; t: number };
  /** v0.114: an aurora in tonight's sky: the storm's strength and the game minute it fades */
  aurora?: { g: number; until: number };
  /** v0.114: a severe solar storm, rolled once a game day from its own hash: aurora, tripped grids, lost satellites */
  private spaceWeather(day: number) {
    const g = this.game, s = g.s;
    const lvl = stormLevel(quakeHash(this.seed + 7, day), quakeHash(this.seed + 8, day), s.year);
    if (!lvl) return;
    s.storms = (s.storms ?? 0) + 1;
    const lat = this.env?.lat ?? locationOf(s.loc).lat, fc = g.has("space_weather_forecasting");
    const seen = Math.abs(lat) >= auroraLat(lvl);
    if (seen) this.aurora = { g: lvl, until: s.t + DAY };
    const hit: string[] = [];
    if (g.has("power_grid") && quakeHash(this.seed + 9, day) < gridTrip(lvl, lat, fc)) { this.blackoutUntil = s.t + STORM_BLACKOUT; hit.push("currents induced in the long transmission lines overloaded the transformers and tripped the grid: nine hours to bring it back"); }
    else if (g.has("telegraph") && !g.has("power_grid") && lvl >= 5) hit.push("the telegraph lines sparked and ran on the storm's own current with the batteries disconnected, as in 1859");
    let lost = 0;
    (s.sats ?? []).forEach((sat, i) => { if (quakeHash(this.seed + 10 + i, day) < satLoss(lvl, fc)) { sat.life = 0; lost++; } });
    if (lost) { s.sats = s.sats!.filter((x) => x.life > 0); s.builds.satellite = Math.max(0, (s.builds.satellite ?? 0) - lost); hit.push(`${lost === 1 ? "a satellite was" : `${lost} satellites were`} killed by charged particles in its electronics`); }
    if (s.station?.crew.length) { s.station.shelterUntil = s.t + SHELTER_H * 60; hit.push(`the station crew spent ${SHELTER_H} hours in the shielded shelter, with no science`); }
    if (!seen && !hit.length) return;
    const name = lvl >= 5 ? "An extreme solar storm" : "A severe solar storm";
    g.log(`${name}: ${seen ? `${lvl >= 5 ? "red and green aurora" : "the aurora"} will fill the night sky here${hit.length ? ", and " : "."}` : ""}${hit.join("; ")}${hit.length ? "." : ""}${hit.length && !fc && g.has("space_probes") ? " Space weather forecasting would have given an hour's warning." : ""}`, hit.length ? "bad" : "good");
  }
  /** v0.75: tiles on fire now, and game minutes each has left to burn */
  burning = new Map<number, number>();
  /** how scorched each tile is, 0..1, fading as it greens again */
  burnt?: Float32Array;
  private fireDay = -1;
  private fireMinute = -1;
  /** v0.75: wildfires in the dry season, spreading through grass and woods; roads, water and rain stop them */
  private updateFire() {
    const g = this.game, e = this.env;
    if (!e) return;
    const loc = g.s.loc ?? "", L = locationOf(loc);
    const wet = e.weather === "rain" || e.weather === "storm" || e.weather === "snow";
    const dry = !wet && e.meanC > 14 && (L.wetDays[e.month] <= 4 || e.season === 1 || e.season === 2);
    const day = Math.floor(g.s.t / DAY);
    if (day !== this.fireDay) {
      this.fireDay = day;
      if (this.burnt) for (let i = 0; i < this.burnt.length; i++) if (this.burnt[i] > 0) this.burnt[i] = Math.max(0, this.burnt[i] - 1 / 90);
      // v0.257: early in the dry season, once a year, a cool burn in a ring round camp
      if (dry && g.has("cultural_burning") && !this.burning.size && day - (g.s.lastBurn ?? -999) >= 300) this.coolBurn(day);
      if (dry && quakeHash(this.seed + 7, day) < (FIRE_PER_YEAR[loc] ?? 0.1) / 150) this.igniteFar(day);
    }
    if (!this.burning.size) return;
    if (wet) { this.burning.clear(); g.log("The rain has put the wildfire out.", "good"); return; }
    const minute = Math.floor(g.s.t / 60);
    if (minute === this.fireMinute) return;
    const steps = Math.min(30, this.fireMinute < 0 ? 1 : minute - this.fireMinute);
    this.fireMinute = minute;
    this.burnt ??= new Float32Array(this.w * this.h);
    const add: number[] = [];
    for (const [i, left] of this.burning) {
      const rest = left - steps;
      if (rest <= 0) { this.burning.delete(i); this.burnt[i] = 1; continue; }
      this.burning.set(i, rest);
      const x = i % this.w, y = (i / this.w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) continue;
        const j = ny * this.w + nx;
        if (this.burning.has(j) || this.burnt[j] > 0.3 || this.roads[j]) continue;
        const t = this.tiles[j]; if (t !== Tile.Grass && t !== Tile.Forest) continue;
        if (quakeHash(j + this.seed, minute) < (t === Tile.Forest ? 0.05 : 0.035) * steps) add.push(j);
      }
    }
    for (const j of add) if (this.burning.size < 500) this.igniteTile(j);
    if (!this.burning.size) g.log("The wildfire has burnt itself out.");
  }
  /** v0.257: cool, patchy fires in the grass round camp: a firebreak, and fresh shoots that draw game */
  private coolBurn(day: number) {
    const g = this.game;
    this.burnt ??= new Float32Array(this.w * this.h);
    let n = 0;
    for (let y = Math.max(0, this.camp.y - BURN_R1); y <= Math.min(this.h - 1, this.camp.y + BURN_R1); y++)
      for (let x = Math.max(0, this.camp.x - BURN_R1); x <= Math.min(this.w - 1, this.camp.x + BURN_R1); x++) {
        const d = Math.hypot(x - this.camp.x, y - this.camp.y), i = y * this.w + x;
        if (d < BURN_R0 || d > BURN_R1 || this.tiles[i] !== Tile.Grass || this.buildingAt(x, y)) continue;
        if (quakeHash(i + this.seed * 3, day) < 0.25) continue; // a patchwork, not a clean sweep
        this.burnt[i] = 1; n++;
      }
    g.s.lastBurn = day;
    if (n) g.log(`Cool fires were set in the grass round camp (${n} patches). The burnt ring will stop a summer wildfire, and the green shoots will draw game for three months.`, "good");
  }
  /** v0.257: game drawn to the green pick after a cool burn */
  get greenPick() { const g = this.game; return g.has("cultural_burning") && Math.floor(g.s.t / DAY) - (g.s.lastBurn ?? -999) < GREEN_PICK_DAYS; }
  private igniteTile(i: number) {
    this.burning.set(i, 25 + (quakeHash(i, 3) * 20 | 0));
    const x = i % this.w, y = (i / this.w) | 0;
    for (const n of this.nodes) if (n.x === x && n.y === y && (n.type === "tree" || n.type === "deadwood" || n.type === "grass" || n.type === "berry")) { n.amount *= 0.2; if (NODE_KIND[n.type].regrow) this.regrowing?.add(n); }
    const b = this.buildingAt(x, y);
    if (b && STRUCTURE[b.kind]?.kind === "timber") { b.wear = (b.wear ?? 0) + 0.5; if (b.wear >= 1) this.collapse(b); }
  }
  private igniteFar(day: number) {
    for (let k = 0; k < 40; k++) {
      const x = 2 + Math.floor(quakeHash(this.seed + 11, day * 41 + k) * (this.w - 4)), y = 2 + Math.floor(quakeHash(this.seed + 13, day * 43 + k) * (this.h - 4));
      const d = Math.hypot(x - this.camp.x, y - this.camp.y), t = this.tiles[y * this.w + x];
      if (d < 22 || d > 70 || (t !== Tile.Grass && t !== Tile.Forest)) continue;
      this.igniteTile(y * this.w + x);
      const dir = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"][Math.round(((Math.atan2(y - this.camp.y, x - this.camp.x) / Math.PI) * 4 + 8)) % 8];
      this.game.log(`A wildfire has started ${Math.round(d)} tiles to the ${dir}, in the dry ${this.tiles[y * this.w + x] === Tile.Forest ? "woods" : "grass"}. It spreads until rain, water or a road stops it, and it burns timber buildings in its way.`, "bad");
      this.game.s.fires = (this.game.s.fires ?? 0) + 1;
      return;
    }
  }
  /** v0.104: an aeronaut's ascent: fill the balloon, go up on the tether, map what can be seen, come down */
  private flyWork(u: Unit, b: PlacedBuilding, f: number) {
    const g = this.game, e = this.env;
    // nobody goes up in a storm, in fog or in a gale
    if (e && (e.weather === "storm" || e.weather === "fog" || e.wind > 12)) { u.timer = 0; u.waiting = "season"; return; }
    const fuel = 0.05 * f;
    if (!g.has("aerial_survey") && !g.has("hydrogen_balloons") && g.s.r.wood < fuel) { u.timer = 0; u.waiting = "inputs"; return; }
    if (!g.has("aerial_survey") && !g.has("hydrogen_balloons")) { g.s.r.wood -= fuel; this.track("wood", -fuel); }
    u.timer = 1; u.waiting = undefined;
    b.ascent = (b.ascent ?? 0) + f;
    if (b.ascent < ASCENT_MIN) return;
    b.ascent = 0;
    const cx = b.x + 1, cy = b.y + 1;
    if (g.has("aerial_survey")) {
      const n = this.reveal(cx, cy, Math.max(this.w, this.h));
      let mapped = 0, found = 0;
      const cells = [...Array(this.cellsW * Math.ceil(this.h / SURVEY_CELL)).keys()].filter((c) => !this.surveyed.has(c));
      for (let k = 0; k < PHOTO_CELLS && cells.length; k++) {
        const pick = cells.splice(Math.floor(hash01(this.seed + 31, g.s.t + k) * cells.length), 1)[0];
        const before = this.found.size;
        this.finishSurvey(u, pick); mapped++; found += this.found.size - before;
      }
      g.log(`The survey plane is back${n ? `, and the prints show ${num0(n)} tiles never seen before` : ""}: ${mapped} survey square${mapped === 1 ? "" : "s"} traced for outcrops${found ? `, ${found} buried deposit${found === 1 ? "" : "s"} found` : ""}.`, found ? "good" : "");
    } else {
      const kind = g.has("hydrogen_balloons") ? "hydrogen" : "hot";
      const n = this.reveal(cx, cy, SIGHT_TILES[kind]);
      g.add("knowledge", 1 + n / 400); this.track("knowledge", 1 + n / 400);
      if (n) g.log(`${u.name} went up ${BALLOON[kind].heightM} m in the balloon and mapped ${num0(n)} tiles of new country.`, "good");
    }
    g.gainXP(4);
    this.flights = (this.flights ?? 0) + 1;
  }
  /** v0.104: ascents and flights made (not saved; for the renderer) */
  flights?: number;
  /** v0.96: the last lightning strike (top centre of the building hit, in tiles, and whether a rod took it), for the renderer and sound */
  bolt?: { x: number; y: number; rod: boolean; uid: number };
  private boltHour = -1;
  /** v0.96: how tall a building stands for lightning, m: its chimney, or its roof */
  boltHeight(b: PlacedBuilding) {
    const st = STRUCTURE[b.kind]; if (!st) return 0;
    const h0 = STACK_H[b.kind];
    if (h0 !== undefined) return this.game.has("tall_chimneys") && h0 > 5 ? Math.max(h0, TALL_STACK_M) : Math.max(h0, ROOF_H[st.kind]);
    return ROOF_H[st.kind];
  }
  /** v0.96: expected lightning strikes a year on a building here (IEC 62305-2 collection area times the flash density) */
  boltRisk(b: PlacedBuilding) {
    if (this.surface !== "earth" || !STRUCTURE[b.kind]) return 0;
    const side = BUILDING[b.kind].size * TILE_M;
    return strikesPerYear(FLASH_DENSITY[this.game.s.loc ?? ""] ?? 1, collectionArea(side, side, this.boltHeight(b)));
  }
  /** v0.96: in a thunderstorm, lightning finds the tallest things in camp; rods carry it safely to earth */
  private updateLightning() {
    const g = this.game, e = this.env;
    if (!e || e.weather !== "storm") return;
    const hour = Math.floor(g.s.t / 60);
    if (hour === this.boltHour) return;
    this.boltHour = hour;
    const risks = this.buildings.map((b) => this.boltRisk(b)), total = risks.reduce((a, r) => a + r, 0);
    if (total <= 0) return;
    const ng = FLASH_DENSITY[g.s.loc ?? ""] ?? 1, p = (total / (thunderDays(ng) * THUNDER_HOURS)) * (0.5 + e.intensity);
    if (quakeHash(this.seed + 17, hour) >= p) return;
    let pick = quakeHash(this.seed + 19, hour) * total, i = 0;
    while (i < risks.length - 1 && pick > risks[i]) pick -= risks[i++];
    this.strike(this.buildings[i], quakeHash(this.seed + 23, hour));
  }
  /** v0.96: a bolt hits a building */
  strike(b: PlacedBuilding, r = 0.5) {
    const g = this.game, st = STRUCTURE[b.kind], name = BUILDING[b.kind].name.toLowerCase(), rod = g.has("lightning_rods");
    const size = BUILDING[b.kind].size;
    this.bolt = { x: b.x + size / 2, y: roofTop(b.y, size), rod, uid: b.uid };
    g.s.strikes = (g.s.strikes ?? 0) + 1;
    if (rod || !st) { g.log(`Lightning struck the ${name}. The rod carried it down to earth and nothing was hurt.`); return; }
    const harm = STRIKE_HARM[st.kind] * (0.6 + 0.8 * r);
    if (harm <= 0) { g.log(`Lightning struck the ${name}. Its steel frame carried the current down to earth.`); return; }
    b.wear = (b.wear ?? 0) + harm;
    const fell = b.wear >= 1;
    g.log(`Lightning struck the ${name}${st.kind === "timber" ? " and set the roof alight" : " and cracked the walls"}${fell ? ". It burnt and came down" : `: condition now ${Math.round((1 - b.wear) * 100)}%`}.${g.has("experiment") ? " An iron rod to earth would spare it." : ""}`, "bad");
    if (fell) this.collapse(b);
  }
  /** seconds of screen shake left */
  shake = 0;
  private quakeDay = -1;
  /** v0.74: strong shaking: masonry cracks and may come down; seismic design keeps most of it standing */
  quake(strength: number) {
    const g = this.game, mmi = Math.round(7 + strength * 2.4), fallen: PlacedBuilding[] = [];
    const design = g.has("seismic_design") ? 0.35 : 1;
    for (const b of this.buildings) {
      const st = STRUCTURE[b.kind]; if (!st) continue;
      b.wear = (b.wear ?? 0) + QUAKE_FRAGILITY[st.kind] * strength * design * (0.4 + g.random() * 0.8);
      if (b.wear >= 1) fallen.push(b);
    }
    this.shake = 2.5 + strength * 2;
    g.s.quakes = (g.s.quakes ?? 0) + 1;
    g.log(`An earthquake! The ground shook at intensity ${["", "", "", "", "", "", "", "VII", "VIII", "IX", "X"][mmi]} for half a minute. Stone and brick walls cracked${fallen.length ? `, and ${fallen.length} building${fallen.length > 1 ? "s" : ""} came down` : ""}.${g.has("seismic_design") ? "" : " Timber and steel frames ride it out far better than masonry."}`, "bad");
    for (const b of fallen) this.collapse(b);
  }
  /** A worn-out or overloaded building comes down. Anyone inside is hurt; a tenth of the materials can be salvaged. */
  collapse(b: PlacedBuilding) {
    const def = BUILDING[b.kind];
    const inside = this.units.filter((u) => u.building === b.uid || (u.x >= b.x && u.x < b.x + def.size && u.y >= b.y && u.y < b.y + def.size + 0.5));
    if (!this.remove(b, 0.1)) { b.wear = 0.99; return; }
    for (const u of inside) { u.hp -= 25 * this.game.safetyMult("collapse"); u.injured = Math.max(u.injured ?? 0, 2 * DAY); u.hurtBy = "a collapsing building"; this.wounded(u); }
    if (inside.length) this.game.openInquiry("collapse", `The ${def.name.toLowerCase()} collapsed on people inside`);
    this.game.log(`The ${def.name.toLowerCase()} collapsed${this.loadRatio(b) > 1 ? ": the ground under it gave way" : ""}.${inside.length ? ` ${inside.length} hurt.` : ""}`, "bad");
    this.onCollapse(b);
  }
  onCollapse: (b: PlacedBuilding) => void = () => {};
  /** The most worn building a builder should mend next. */
  private pickRepair(u: Unit) {
    let best: PlacedBuilding | undefined, score = 0;
    for (const b of this.buildings) {
      if ((b.wear ?? 0) < 0.05) continue;
      if (this.units.some((o) => o !== u && o.fix === b.uid)) continue;
      const s = (b.wear ?? 0) / (1 + Math.hypot(b.x - u.x, b.y - u.y) / 40);
      if (s > score) { score = s; best = b; }
    }
    return best;
  }
  /** Mending: an hour of work per tile of footprint takes off 10% wear, using a little of what the building is made of. */
  private repairWork(_u: Unit, b: PlacedBuilding, f: number) {
    const def = BUILDING[b.kind], g = this.game;
    const fix = Math.min(b.wear ?? 0, (f * 0.1) / (60 * def.size * def.size));
    // materials: a fifth of the building's cost for a full repair; v0.166: less when cut to measure and laid out true
    const share = 0.2 * (g.has("measures") ? 0.85 : 1) * (g.has("geometry") ? 0.9 : 1);
    for (const [k, v] of Object.entries(def.cost)) {
      if (k === "knowledge" || k === "food") continue;
      if (g.s.r[k as ResourceId] < v! * share * fix) return false;
    }
    for (const [k, v] of Object.entries(def.cost)) { if (k === "knowledge" || k === "food") continue; g.s.r[k as ResourceId] -= v! * share * fix; }
    b.wear = (b.wear ?? 0) - fix;
    g.gainXP(fix * 5);
    return true;
  }
  /** Tiles from the nearest bank, counting along bridges, if a bridge were put here. */
  bridgeReach(x: number, y: number) {
    const seen = new Map<number, number>([[y * this.w + x, 1]]), q = [y * this.w + x];
    for (let h = 0; h < q.length; h++) {
      const i = q[h], d = seen.get(i)!, cx = i % this.w, cy = (i / this.w) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= this.w || ny >= this.h) continue;
        const ni = ny * this.w + nx;
        if (!this.blocks(this.tiles[ni])) return d; // reached a bank
        if (seen.has(ni) || !ROADS[this.roads[ni]]?.bridge) continue;
        seen.set(ni, d + 1); q.push(ni);
      }
    }
    return Infinity;
  }
  private walkCache?: { v: number; tiles: Uint8Array };
  /** The ground as walkers see it: bridged water counts as land. */
  walkTiles() {
    if (this.surface !== "earth") return this.tiles;
    // v0.90: ice thick enough to bear a person is a road across the river
    const iced = this.riverIce >= ICE.foot, v = this.roadVersion * 2 + (iced ? 1 : 0);
    if (this.walkCache?.v === v) return this.walkCache.tiles;
    const t = this.tiles.slice();
    for (let i = 0; i < t.length; i++) if (ROADS[this.roads[i]]?.bridge || (iced && t[i] === Tile.Water)) t[i] = 2;
    this.walkCache = { v, tiles: t };
    return t;
  }

  // ---------- roads, mud and carts ----------
  roadAt(x: number, y: number) { return ROADS[this.roads[y * this.w + x]] ?? ROADS[0]; }
  /** How fast people walk on a tile: roads help, mud slows open ground and footpaths. */
  groundSpeed(x: number, y: number) {
    if (this.surface !== "earth" || x < 0 || y < 0 || x >= this.w || y >= this.h) return 1;
    const r = ROADS[this.roads[y * this.w + x]];
    return r.speed * (1 - 0.45 * this.mud * r.mud) * (this.flooded.size && this.flooded.has(y * this.w + x) && r.id < 2 ? 0.4 : 1);
  }
  /** for the pathfinder: time to cross a tile, relative to open dry ground */
  roadCost = (i: number) => {
    const r = this.roads[i];
    if (this.origin && !r) return groundDrag(this.tiles[i], this.tint?.[i] === 4) * (this.mud < 0.05 ? 1 : 1 / (1 - 0.45 * this.mud));
    if (!r && this.mud < 0.05) return 1;
    return 1 / (ROADS[r].speed * (1 - 0.45 * this.mud * ROADS[r].mud));
  };
  /** The cart a hauler pushes or drives, if any. */
  cartOf(u: Unit): string {
    if (u.vehicle) return u.vehicle;
    if (this.surface !== "earth" || !u.carry?.hauled) return "none";
    const hauler = !!(u.job && JOB[u.job].hauls);
    if (hauler && this.game.has("ox_carts")) return "oxcart";
    if (this.game.has("the_wheel")) return "handcart";
    return "none";
  }
  private cartSpeed(u: Unit) {
    const c = CARTS[this.cartOf(u) as keyof typeof CARTS] ?? CARTS.none;
    const onRoad = this.roads[Math.floor(u.y) * this.w + Math.floor(u.x)] >= 2;
    return c.speed * (onRoad ? 1 : 1 - c.mud * this.mud);
  }
  /** What one trip carries: by hand, or more with a cart. Station workers carrying their own goods take a handcart's worth at most. */
  haulLoad(u: Unit) {
    if (this.surface !== "earth") return HAUL_LOAD;
    // v0.245: boxed freight on lorries and trains
    if (u.vehicle) return this.vehicleStats(u.vehicle, u.shed).payload * (this.game.has("containerization") && this.gear.containers ? BOXED : 1);
    const hauler = !!(u.job && JOB[u.job].hauls);
    if (hauler && this.game.has("ox_carts")) return CARTS.oxcart.load * cartTack((t) => this.game.has(t));
    if (this.game.has("the_wheel")) return hauler ? CARTS.handcart.load : 30;
    return CARTS.none.load * (this.game.has("baskets") && this.gear.baskets ? BASKET_LOAD : 1);
  }
  private footstep(i: number) {
    if (this.roads[i] || this.blocks(this.tiles[i])) return;
    this.wear[i] += 1;
    if (this.wear[i] >= WEAR_TO_PATH && !this.buildingAt(i % this.w, Math.floor(i / this.w))) { this.roads[i] = 1; this.roadVersion++; }
  }
  /** Rain soaks open ground; sun and wind dry it; frozen ground is hard. */
  private updateMud(dt: number) {
    const e = this.env;
    if (!e) return;
    const c = this.airC;
    if (e.weather === "rain" || e.weather === "storm") this.mud = Math.min(1, this.mud + (dt * (0.4 + e.intensity)) / 240);
    else this.mud = Math.max(0, this.mud - (dt / (1.5 * DAY)) * Math.max(0.2, Math.min(1.5, c / 18)));
    if (c < -2) this.mud = Math.max(0, this.mud - dt / 120);
  }
  canRoad(key: string, x: number, y: number) {
    const r = ROAD_BY_KEY[key];
    if (!r || r.worn || this.surface !== "earth" || !this.game.has(r.requires)) return false;
    if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return false;
    if (r.bridge) { if (!this.blocks(this.tileAt(x, y)) || this.bridgeReach(x, y) > BRIDGE_SPAN[r.key]) return false; }
    else if (r.rail === "canal" && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => this.tileAt(x + dx, y + dy) === Tile.Water || ROADS[this.roads[(y + dy) * this.w + x + dx]]?.rail === "canal")) return false; // a canal has to be fed
    else if (this.blocks(this.tileAt(x, y))) return false;
    if (this.roads[y * this.w + x] === r.id || this.buildingAt(x, y)) return false;
    if (this.nodes.some((n) => n.x === x && n.y === y && n.amount >= 1 && this.isRevealed(n))) return false;
    return this.game.canAfford(this.roadPrice(r));
  }
  /** v0.173: what a tile of road costs here. Before puddled clay a canal holds water only in a brick and mortar trough */
  roadPrice(r: (typeof ROADS)[number]): Partial<Record<ResourceId, number>> {
    if (r.rail === "canal" && !this.game.has("puddled_clay")) return { bricks: UNPUDDLED_CANAL.bricks, lime: UNPUDDLED_CANAL.lime, stones: r.cost.stones ?? 0 };
    return r.cost;
  }
  /** Lay a road on one tile (paid for straight away). */
  buildRoad(key: string, x: number, y: number) {
    if (!this.canRoad(key, x, y)) return false;
    const r = ROAD_BY_KEY[key];
    // slag does the job of stone in a road bed
    const cost = { ...this.roadPrice(r) };
    if (cost.stones && this.game.s.r.slag >= cost.stones) { this.game.s.r.slag -= cost.stones; delete cost.stones; }
    if (cost.stones && this.game.s.r.debitage >= cost.stones) { this.game.s.r.debitage -= cost.stones; delete cost.stones; } // v0.146: knapping waste packs a road bed too
    this.game.pay(cost);
    this.roads[y * this.w + x] = r.id;
    this.roadVersion++;
    return true;
  }
  // ---------- vehicles: wagons, trains and lorries ----------
  /** what a vehicle can do: a lorry takes its engine, body and tyres from its garage's design */
  vehicleStats(id: string, shed?: number) {
    const v = VEHICLE[id];
    const s = { kW: v.kW, eff: v.eff ?? 0, fuel: v.fuel, mass: v.mass, payload: v.payload, cap: v.cap, crr: 1 };
    const b = shed !== undefined ? this.buildings.find((x) => x.uid === shed) : undefined;
    if (id === "lorry" && b?.machine) {
      s.mass = 0;
      for (const o of this.partsOf(b)) {
        const p = o.veh; if (!p) continue;
        if (p.kW) { s.kW = p.kW; s.eff = p.eff ?? s.eff; s.fuel = p.fuel ?? s.fuel; }
        if (p.mass) s.mass += p.mass;
        if (p.payload) s.payload = p.payload;
        if (p.crr) s.crr = p.crr;
        if (p.cap) s.cap = p.cap;
      }
    }
    return s;
  }
  /** rolling resistance under a vehicle on this tile */
  private crrAt(x: number, y: number, tyre = 1) {
    const r = this.roadAt(x, y);
    if (r.rail) return r.rail === "wood" ? 0.006 : r.rail === "canal" ? 0.001 : CRR.rail;
    const base = CRR[r.key] ?? CRR.none;
    return base * tyre * (r.mud ? 1 + (MUD_CRR - 1) * this.mud * r.mud : 1);
  }
  /** m/s a vehicle makes on a tile, loaded or empty */
  speedOn(id: string, shed: number | undefined, x: number, y: number, load: number) {
    const v = VEHICLE[id], s = this.vehicleStats(id, shed);
    if (v.animal) return v.animal.pace;
    return Math.min(s.cap, topSpeed(s.kW, s.mass + load, this.crrAt(x, y, s.crr)));
  }
  private vehicleSpeed(u: Unit) { return this.speedOn(u.vehicle!, u.shed, Math.floor(u.x), Math.floor(u.y), u.carry?.amt ?? 0); }
  /** sheds and garages with a vehicle free */
  private freeShed(v: Vehicle) {
    if (!v.shed) return -1;
    for (const b of this.buildings) {
      if (b.kind !== v.shed.kind || !this.machineRunning(b)) continue;
      if (this.units.filter((u) => u.shed === b.uid).length < v.shed.per) return b.uid;
    }
    return undefined;
  }
  /** tiles that rails of this kind cover, as a map the pathfinder reads (0 = rail, 1 = not) */
  private railCache = new Map<string, { v: number; tiles: Uint8Array }>();
  private railTiles(kind: "any" | "steel" | "canal") {
    const c = this.railCache.get(kind);
    if (c && c.v === this.roadVersion) return c.tiles;
    const t = new Uint8Array(this.w * this.h).fill(1);
    for (let i = 0; i < t.length; i++) { const r = ROADS[this.roads[i]]; if (r?.rail && (kind === "canal" ? r.rail === "canal" : r.rail !== "canal" && (kind === "any" || r.rail === "steel"))) t[i] = 0; }
    this.railCache.set(kind, { v: this.roadVersion, tiles: t });
    return t;
  }
  /** the tiles just outside a building's footprint */
  private ring(b: PlacedBuilding) {
    const s = BUILDING[b.kind].size, out: number[] = [];
    for (let y = b.y - 1; y <= b.y + s; y++) for (let x = b.x - 1; x <= b.x + s; x++) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
      if (x >= b.x && x < b.x + s && y >= b.y && y < b.y + s) continue;
      out.push(y * this.w + x);
    }
    return out;
  }
  /** The rails from beside a building to beside any store, shortest first (breadth-first over rail tiles). */
  railRoute(from: PlacedBuilding, kind: "any" | "steel" | "canal"): [number, number][] | undefined {
    const t = this.railTiles(kind), W = this.w;
    const goal = new Set<number>();
    for (const s of this.storages()) for (const i of this.ring(s)) if (!t[i]) goal.add(i);
    if (!goal.size) return undefined;
    const prev = new Int32Array(t.length).fill(-2), q: number[] = [];
    for (const i of this.ring(from)) if (!t[i]) { prev[i] = -1; q.push(i); }
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      if (goal.has(i)) {
        const path: [number, number][] = [];
        for (let k = i; k >= 0; k = prev[k]) path.push([k % W, Math.floor(k / W)]);
        return path.reverse();
      }
      const x = i % W, y = Math.floor(i / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= this.h) continue;
        const j = ny * W + nx;
        if (t[j] || prev[j] !== -2) continue;
        prev[j] = i; q.push(j);
      }
    }
    return undefined;
  }
  /** fuel for a round trip of this many metres, kg */
  tripFuel(id: string, shed: number | undefined, metres: number, load: number, crr: number) {
    const s = this.vehicleStats(id, shed);
    if (!s.fuel) return 0;
    return fuelKg(s.mass + load / 2, crr * s.crr, metres, s.eff, FUEL_MJ[s.fuel] ?? PETRO_MJ.fuel);
  }
  /** Pick the best vehicle for a load: a train if rails join this building to a store, else a lorry, else a cart. Pays the fuel. Returns the rail route for a train. */
  private chooseVehicle(u: Unit, b: PlacedBuilding, amt: number): [number, number][] | undefined {
    const g = this.game;
    u.vehicle = undefined; u.shed = undefined; u.railBack = undefined;
    if (amt < 20) return undefined;
    for (const v of VEHICLES) {
      if (!g.has(v.requires)) continue;
      const shed = this.freeShed(v);
      if (shed === undefined) continue;
      const sid = shed >= 0 ? shed : undefined;
      if (v.rail) {
        if (v.rail === "canal" && this.riverIce >= ICE.wheelStop) continue; // v0.90: iced in
        const route = this.railRoute(b, v.rail);
        if (!route || route.length < 3) continue;
        const fuel = this.tripFuel(v.id, sid, route.length * 2 * TILE_M, Math.min(amt, v.payload), CRR.rail);
        if (v.fuel && g.s.r[v.fuel] < fuel) continue;
        if (v.fuel) { g.s.r[v.fuel] -= fuel; this.track(v.fuel, -fuel); }
        u.vehicle = v.id; u.shed = sid;
        return route;
      }
      const s = this.vehicleStats(v.id, sid);
      const st = this.center(this.nearestStorage(u)), metres = Math.hypot(st.x - u.x, st.y - u.y) * 1.3 * 2 * TILE_M;
      const fuel = this.tripFuel(v.id, sid, metres, Math.min(amt, s.payload), this.crrAt(Math.floor(u.x), Math.floor(u.y)));
      if (s.fuel && g.s.r[s.fuel] < fuel) continue;
      if (s.fuel) { g.s.r[s.fuel] -= fuel; this.track(s.fuel, -fuel); }
      u.vehicle = v.id; u.shed = sid;
      return undefined;
    }
    return undefined;
  }
  /** Dig up a road. Half the stone comes back. */
  removeRoad(x: number, y: number) {
    const i = y * this.w + x, r = ROADS[this.roads[i]];
    if (!r || !r.id) return false;
    for (const [k, v] of Object.entries(this.roadPrice(r))) this.game.s.r[k as ResourceId] += v! * 0.5;
    this.roads[i] = 0; this.wear[i] = 0;
    this.roadVersion++;
    return true;
  }
  private roadList(): [number, number][] | undefined {
    const out: [number, number][] = [];
    for (let i = 0; i < this.roads.length; i++) if (this.roads[i]) out.push([i, this.roads[i]]);
    return out.length ? out : undefined;
  }

  // ---------- recipes ----------
  /** automatic furnaces: what each is making now, and since when */
  autoPick = new Map<number, { id: string; t: number }>();
  /** the recipe each building last worked on, for its fumes */
  lastRecipe = new Map<number, Recipe>();
  /** Recipes this colony can make in this building right now (known, and hot enough). */
  recipesOpen(job: Job, b?: PlacedBuilding) {
    const g = this.game, heat = b ? this.buildingHeat(b) : 0;
    return (job.recipes ?? []).filter((r) => g.has(r.requires) && g.furnaceTemp(r.fuel) + heat >= (r.minTemp ?? 0));
  }
  private canRun(r: Recipe) {
    const g = this.game;
    if (!Object.entries(r.inputs).every(([k, v]) => g.s.r[k as ResourceId] >= v!)) return false;
    // automatic furnaces stop well short of filling storage with one metal
    const out = Object.keys(r.outputs)[0] as ResourceId;
    if (g.s.r[out] >= (RECIPE_TARGET[out] ?? 100) * 2.5) return false;
    return Object.keys(r.outputs).some((k) => k !== "slag" && g.s.r[k as ResourceId] < g.cap(k as ResourceId) - 1);
  }
  private inputKeyCache = new Map<string, ResourceId[]>();
  /** every resource a job can consume, over all its recipes */
  inputKeys(job: Job): ResourceId[] {
    let k = this.inputKeyCache.get(job.id);
    if (!k) { const set = new Set<ResourceId>(Object.keys(job.inputs ?? {}) as ResourceId[]); for (const r of job.recipes ?? []) for (const x of Object.keys(r.inputs)) set.add(x as ResourceId); k = [...set]; this.inputKeyCache.set(job.id, k); }
    return k;
  }
  /** The recipe a building is on: the pinned one, or (automatic) whatever is shortest and has materials. */
  recipeFor(b: PlacedBuilding, job: Job): Recipe | undefined {
    const open = this.recipesOpen(job, b);
    if (b.recipe) return open.find((r) => r.id === b.recipe);
    const g = this.game, now = g.s.t;
    const cur = this.autoPick.get(b.uid);
    if (cur && now - cur.t < 30) { const r = open.find((x) => x.id === cur.id); if (r) return r; }
    let best: Recipe | undefined, score = Infinity;
    for (const r of open) {
      if (!this.canRun(r)) continue;
      const out = Object.keys(r.outputs)[0] as ResourceId;
      const sc = g.s.r[out] / (RECIPE_TARGET[out] ?? 100);
      if (sc < score) { score = sc; best = r; }
    }
    if (best) this.autoPick.set(b.uid, { id: best.id, t: now });
    else this.autoPick.delete(b.uid);
    return best;
  }
  /** Why a furnace has nothing it can make. */
  private recipeBlocked(b: PlacedBuilding, job: Job): "inputs" | "heat" {
    if (b.recipe) {
      const r = job.recipes!.find((x) => x.id === b.recipe);
      if (r && this.game.has(r.requires) && this.game.furnaceTemp(r.fuel) + this.buildingHeat(b) < (r.minTemp ?? 0)) return "heat";
    }
    return "inputs";
  }

  // ---------- prospecting ----------
  private get cellsW() { return Math.ceil(this.w / SURVEY_CELL); }
  cellOf(x: number, y: number) { return Math.floor(y / SURVEY_CELL) * this.cellsW + Math.floor(x / SURVEY_CELL); }
  cellCenter(cell: number) {
    const cx = cell % this.cellsW, cy = Math.floor(cell / this.cellsW);
    return { x: Math.min(this.w - 2, cx * SURVEY_CELL + SURVEY_CELL / 2), y: Math.min(this.h - 2, cy * SURVEY_CELL + SURVEY_CELL / 2) };
  }
  /** The nearest square nobody has searched or is searching, favouring hills where ore hides. */
  private pickSurvey(u: Unit) {
    const taken = new Set(this.units.filter((o) => o !== u && o.survey != null).map((o) => o.survey!));
    const cw = this.cellsW, ch = Math.ceil(this.h / SURVEY_CELL);
    let best: number | undefined, bd = Infinity;
    for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) {
      const cell = cy * cw + cx;
      if (this.surveyed.has(cell) || taken.has(cell)) continue;
      const c = this.cellCenter(cell);
      if (Math.hypot(c.x - this.camp.x, c.y - this.camp.y) > SURVEY_RANGE) continue;
      const t = this.tileAt(Math.floor(c.x), Math.floor(c.y));
      if (this.blocks(t)) continue;
      const d = Math.hypot(c.x - u.x, c.y - u.y) - (t === 4 ? 10 : 0);
      if (d < bd) { bd = d; best = cell; }
    }
    return best;
  }
  /** Finish searching a square: any buried deposit in it is found. */
  finishSurvey(u: Unit, cell: number, follow = true) {
    const g = this.game;
    this.surveyed.add(cell);
    const c = this.cellCenter(cell);
    const rock = this.rockAt(c.x, c.y);
    g.add("knowledge", 2);
    this.track("knowledge", 2);
    let found = 0;
    for (const n of this.nodes) {
      if (!n.hidden || this.found.has(n.id) || this.cellOf(n.x, n.y) !== cell) continue;
      this.found.add(n.id);
      found++;
      g.gainXP(6);
      this.popup(n.x + 0.5, n.y - 0.5, `Found ${NODE_KIND[n.type].name.toLowerCase()}!`, "#e9c46a");
      g.log(`${u.name} found a buried ${NODE_KIND[n.type].name.toLowerCase()} in the ${rock.name.toLowerCase()}.`, "good");
      this.onFind(u, n);
    }
    // v0.173: with a geological map the prospector follows the same rock into the next squares, as Smith followed his strata
    if (follow && g.has("geological_maps")) {
      const cx = cell % this.cellsW, cy = Math.floor(cell / this.cellsW);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy, nc = ny * this.cellsW + nx;
        if (nx < 0 || ny < 0 || nx >= this.cellsW || ny >= Math.ceil(this.h / SURVEY_CELL) || this.surveyed.has(nc)) continue;
        const d = this.cellCenter(nc);
        if (this.rockAt(d.x, d.y) !== rock || Math.hypot(d.x - this.camp.x, d.y - this.camp.y) > SURVEY_RANGE * 1.5) continue;
        const before = this.found.size;
        this.finishSurvey(u, nc, false);
        found += this.found.size - before;
      }
    }
    // v0.175: reflection seismology sees oil traps under the neighbouring squares too
    if (follow && g.has("seismic_survey")) for (const n of this.nodes) {
      if (n.type !== "oil" || !n.hidden || this.found.has(n.id) || Math.hypot(n.x - c.x, n.y - c.y) > SURVEY_CELL * SEISMIC_CELLS) continue;
      this.found.add(n.id); found++; this.onFind(u, n);
      g.log(`${u.name}'s seismic shots show an oil trap under the ${this.rockAt(n.x, n.y).name.toLowerCase()}.`, "good");
    }
    if (!follow) return;
    if (!found) this.popup(u.x, u.y - 1, `Nothing in the ${rock.name.toLowerCase()}`, "#a9a69c");
    // a prospector who knows natural history brings back a rock sample
    if (g.has("natural_history") && g.random() < 0.5) {
      const pool = MINERALS.filter((m) => rock.minerals.some(([id]) => id === m.id));
      const pct = new Map(rock.minerals);
      let r = g.random() * pool.reduce((a, m) => a + (pct.get(m.id) ?? 1) * (g.knows(`min:${m.id}`) ? 1 : 4), 0);
      for (const m of pool) { r -= (pct.get(m.id) ?? 1) * (g.knows(`min:${m.id}`) ? 1 : 4); if (r <= 0) { g.addSample(m.id); this.onSample(u, m.id); break; } }
    }
    if (found) this.game.onStructureChange();
  }

  track(res: ResourceId, amt: number) {
    this.flow[res] = (this.flow[res] ?? 0) + amt;
    if (amt < 0 && (res === "coal" || res === "coke" || res === "charcoal")) {
      const e = emission(res, this.game.s.grade.coal ?? 29);
      this.fumes.smoke += -amt * e.smoke; this.fumes.so2 += -amt * e.so2;
      if (this.stackOf !== undefined) { const a = this.stackAcc.get(this.stackOf) ?? { smoke: 0, so2: 0 }; a.smoke += -amt * e.smoke; a.so2 += -amt * e.so2; this.stackAcc.set(this.stackOf, a); }
    }
    if (amt > 0) {
      const s = this.game.s, m = (s.made ??= {}); m[res] = (m[res] ?? 0) + amt;
      // the best day's output of each thing, for the quest book
      const day = Math.floor(s.t / DAY);
      if (!s.today || s.today.day !== day) s.today = { day, made: {} };
      const d = (s.today.made[res] = (s.today.made[res] ?? 0) + amt), best = (s.bestDay ??= {});
      if (d > (best[res] ?? 0)) best[res] = d;
    }
  }
  /** how fast this person works against the original pace: food, water and air come at full speed so nobody starves */
  paceOf(u: Unit) { const p = this.game.pace; return p === 1 || !u.job || LIFELINE_JOBS.has(u.job) ? 1 : p; }

  popup(x: number, y: number, text: string, color = "#e6e4dc") {
    if (this.popups.length >= 40) return;
    // several at once in the same spot: stack them so they don't print over each other
    const crowd = this.popups.filter((p) => p.t < 1 && Math.abs(p.x - x) < 2 && Math.abs(p.y - p.t * 0.8 - y) < 0.4 + 0.5 * this.popups.length).length;
    this.popups.push({ x, y: y - crowd * 0.45, text, t: 0, color });
  }

  private move(u: Unit, dt: number) {
    const base = WALK_SPEED * dt * (this.surface === "moon" ? 0.8 * (u.job === "moonhauler" && this.roving ? ROVER_SPEED : 1) : this.cartSpeed(u));
    let left = u.vehicle ? WALK_SPEED * dt * (this.vehicleSpeed(u) / WALK_MS) : base * this.groundSpeed(Math.floor(u.x), Math.floor(u.y));
    if (this.origin && !u.vehicle && u.path.length) left = this.realPace(u.x, u.y, u.path[0][0], u.path[0][1]) * dt * this.groundSpeed(Math.floor(u.x), Math.floor(u.y)) * (u.carry ? 0.9 : 1) * limber(u.stiff);
    while (left > 0 && u.path.length) {
      const [tx, ty] = u.path[0];
      const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.01) u.facing = dx > 0 ? 1 : -1;
      if (EMPTY && this.origin) this.walked(u, Math.min(d, left));
      if (d <= left) {
        u.x = tx; u.y = ty; u.path.shift(); left -= d;
        // feet wear paths into the ground where people walk most
        if (this.surface === "earth" && !u.vehicle) this.footstep(Math.floor(ty) * this.w + Math.floor(tx));
      }
      else { u.x += (dx / d) * left; u.y += (dy / d) * left; left = 0; }
    }
    return u.path.length === 0;
  }

  private nearestStorage(u: Unit) {
    let best = this.buildings[0], bd = Infinity;
    for (const b of this.storages()) { const c = this.center(b); const d = Math.hypot(c.x - u.x, c.y - u.y); if (d < bd) { bd = d; best = b; } }
    return best;
  }

  private deliver(u: Unit) {
    if (!u.carry) return;
    if (u.carry.p != null && u.carry.amt > 0) { const s = this.game.s, have = Math.max(0, s.r.ore); s.grade.oreP = ((s.grade.oreP ?? u.carry.p) * have + u.carry.p * u.carry.amt) / (have + u.carry.amt); } // v0.92
    const got = this.game.add(u.carry.res, u.carry.amt, !!u.carry.hauled, u.carry.grade);
    // oil comes up with gas dissolved in it: saved once there are separators and pipelines, flared before
    if (u.carry.res === "oil" && !u.carry.hauled) { const gas = got * GAS_OIL_RATIO; if (this.game.has("natural_gas")) this.track("gas", this.game.add("gas", gas)); else this.flared += gas; }
    if (!u.carry.hauled) { this.track(u.carry.res, got); this.game.gainXP(EMPTY ? XP.home : got * 0.2); this.onDeliver(u, u.carry.res); }
    if (u.carry.hides) this.track("hides", this.game.add("hides", u.carry.hides));
    if (u.carry.bone) this.track("bone", this.game.add("bone", u.carry.bone));
    // v0.264: in summer woodcutters lop leafy branches too, dried in bundles for the herd's winter
    if (u.carry.res === "wood" && !u.carry.hauled && u.job === "woodcutter" && this.game.has("leaf_fodder") && (this.env?.growth ?? 0) >= 0.5) this.track("leafhay", this.game.add("leafhay", got * LEAF_PER_WOOD));
    if (got + 0.01 < u.carry.amt && u.carry.res === "slag" as ResourceId) { /* slag that doesn't fit is dumped */ }
    else if (got + 0.01 < u.carry.amt) this.popup(u.x, u.y - 0.9, `Storage full: ${u.carry.res}`, "#e2675c");
    else this.popup(u.x, u.y - 0.9, `+${fmtAmt(got)} ${u.carry.res}${EMPTY && !u.carry.hauled ? ` · +${XP.home} XP` : ""}`, "#e9a23b");
    u.carry = undefined;
    u.haulFrom = undefined;
  }

  private pickNode(u: Unit, job: Job): ResourceNode | undefined {
    if (u.orderNode) {
      const n = this.nodeById.get(u.orderNode);
      // restart #6: nobody sets off into the dark, only to spots inside the firelight
      if (n && this.canHarvest(n) && this.dark && !this.inLight(n.x + 0.5, n.y + 0.5)) { this.popup(u.x, u.y - 1.1, "Too dark", "#e2675c"); this.setJob(u, null); return undefined; }
      if (n && this.canHarvest(n)) return n;
      u.orderNode = undefined;
    }
    if (u.once) { this.setJob(u, null); return undefined; } // v0.180: the errand's resource is gone: free again
    // v0.57: rare finds far out (fallen stars, salt licks, obsidian) are only fetched when you send someone
    let types = job.nodes!.filter((t) => !RARE_FINDS.has(t));
    if (types.length > 1) {
      // gatherers fetch whatever the camp is shortest on
      const r = this.game.s.r;
      types = [...types].sort((a, b) => r[NODE_KIND[a].gives] - r[NODE_KIND[b].gives]);
    }
    const claims = new Map<number, number>();
    for (const o of this.units) if (o !== u && o.node != null) claims.set(o.node, (claims.get(o.node) ?? 0) + 1);
    for (const type of types) {
      const best = this.nearestNode(type, u.x, u.y, (n) => {
        if (!this.canHarvest(n)) return Infinity;
        if (job.rocks && !job.rocks.includes(this.rockAt(n.x, n.y).id)) return Infinity;
        const k = claims.get(n.id) ?? 0;
        if (k >= 2) return Infinity;
        // land nobody has seen yet is a last resort: they go looking only when nothing known is left
        return Math.hypot(n.x - u.x, n.y - u.y) + k * 3 + (this.seen[n.y * this.w + n.x] ? 0 : 60);
      });
      if (best) return best;
    }
    return undefined;
  }

  private pickStation(u: Unit, job: Job) {
    const occupancy = (b: PlacedBuilding) => this.units.filter((o) => o !== u && o.building === b.uid && o.job).length;
    if (u.building) {
      const b = this.buildings.find((x) => x.uid === u.building);
      if (b && job.stations!.includes(b.kind) && occupancy(b) < (BUILDING[b.kind].capacity ?? 0)) return b;
    }
    let best: PlacedBuilding | undefined, bd = Infinity;
    for (const kind of job.stations!) {
      for (const b of this.buildings) {
        if (b.kind !== kind || occupancy(b) >= (BUILDING[kind].capacity ?? 0)) continue;
        const c = this.center(b), d = Math.hypot(c.x - u.x, c.y - u.y);
        if (d < bd) { bd = d; best = b; }
      }
      if (best) return best;
    }
    return undefined;
  }

  pileOf(uid: number) { let p = this.piles.get(uid); if (!p) { p = {}; this.piles.set(uid, p); } return p; }
  /** Goods waiting at a building, in total. */
  pileAt(uid: number) { return pileTotal(this.piles.get(uid) ?? {}); }
  /** Is there a hauler on this surface? Then station workers keep working instead of carrying. */
  private haulersFree() { return this.units.some((o) => o.job && JOB[o.job].hauls); }
  /** Take the biggest load from a building's pile and set off for storage. */
  private takeLoad(u: Unit, b: PlacedBuilding) {
    const pile = this.pileOf(b.uid);
    let best: ResourceId | undefined, amt = 0;
    for (const [k, v] of Object.entries(pile)) if (v! > amt) { amt = v!; best = k as ResourceId; }
    if (!best || amt < 0.5) return false;
    const rail = this.surface === "earth" && u.job && JOB[u.job].hauls ? this.chooseVehicle(u, b, amt) : undefined;
    // a wagon or lorry takes no more than the store has room for
    const take = Math.min(amt, this.haulLoad(u), u.vehicle ? Math.max(HAUL_LOAD, this.game.cap(best) - this.game.s.r[best]) : Infinity);
    pile[best] = amt - take;
    u.carry = { res: best, amt: take, hauled: true, grade: b.mine && b.mine.res === best ? b.mine.grade : undefined, p: b.mine && b.mine.res === best && best === "ore" ? b.mine.p : undefined };
    if (rail) { u.path = rail.map(([x, y]) => [x + 0.5, y + 0.5] as [number, number]); [u.x, u.y] = u.path[0]; // the wagons wait on the siding beside the works
      u.railBack = [...u.path].reverse(); u.state = "walk"; u.then = "deliver"; u.timer = 0; return true; }
    const s = this.nearestStorage(u), c = this.center(s);
    this.walk(u, c.x + (this.game.random() - 0.5) * 1.2, c.y + BUILDING[s.kind].size / 2 + 0.1, "deliver");
    return true;
  }
  private startHaul(u: Unit, b: PlacedBuilding) { u.haulFrom = b.uid; u.waiting = undefined; this.takeLoad(u, b); }
  private pickup(u: Unit) {
    const b = this.buildings.find((x) => x.uid === u.haulFrom);
    if (!b || !this.takeLoad(u, b)) { u.haulFrom = undefined; u.state = "idle"; u.timer = 0; }
  }
  /** The fullest pile that isn't already being fetched by enough haulers. */
  private pickPile(u: Unit) {
    let best: PlacedBuilding | undefined, score = 0;
    for (const b of this.buildings) {
      const total = this.pileAt(b.uid);
      if (total < 3) continue;
      const coming = this.units.filter((o) => o !== u && o.haulFrom === b.uid).length;
      const left = total - coming * HAUL_LOAD;
      if (left < 3) continue;
      const c = this.center(b), d = Math.hypot(c.x - u.x, c.y - u.y);
      const s = left / (4 + d) + (total >= BUFFER ? 10 : 0);
      if (s > score) { score = s; best = b; }
    }
    return best;
  }

  private wander(u: Unit) {
    const a = this.game.random() * Math.PI * 2, r = 1.5 + this.game.random() * 2.5;
    const x = Math.round(this.camp.x + 1 + Math.cos(a) * r), y = Math.round(this.camp.y + 1 + Math.sin(a) * r);
    if (x > 0 && y > 0 && x < this.w && y < this.h && !this.blocks(this.tileAt(x, y))) this.walk(u, x + 0.5, y + 0.5, "idle");
  }

  private step(u: Unit, dt: number, eff: number, outdoors = 1) {
    const g = this.game;
    const job = u.job ? JOB[u.job] : undefined;
    const tired = u.rest < 0.2 ? 0.7 : 1;
    switch (u.state) {
      case "sleep":
        return;

      case "walk":
        if (this.move(u, dt)) {
          u.timer = 0;
          if (u.then === "deliver") {
            const self = u.carry?.hauled && !!(u.job && JOB[u.job].stations); this.deliver(u); u.state = "idle"; u.timer = self ? 0 : -(1 + this.game.random() * 2);
            if (u.once) { this.setJob(u, null); u.timer = -1; } // v0.180: one trip done: free again
            if (!u.job) this.chores(u); // restart #6/#7: back at the pile, they see to the fire, or a building site, first
            // a train runs back down the line empty
            if (u.railBack?.length) { u.path = u.railBack; u.railBack = undefined; u.state = "walk"; u.then = "idle"; }
          }
          else if (u.then === "idle" && u.vehicle && VEHICLE[u.vehicle]?.rail) { u.vehicle = undefined; u.shed = undefined; u.state = "idle"; u.timer = -1; }
          else if (u.then === "pickup") this.pickup(u);
          else if (u.then === "idle") { u.state = "idle"; u.timer = -(1 + this.game.random() * 3); }
          else { u.state = u.then; if (u.then === "sleep" && this.fire) this.nightWood(u); }
        }
        return;

      case "hold":
        return;

      case "chore":
        this.choreStep(u, dt * tired * limber(u.stiff));
        return;

      case "repair": { // a builder mending a building
        const b = this.buildings.find((x) => x.uid === u.fix);
        if (!job?.repairs || !b || (b.wear ?? 0) < 0.005) { u.fix = undefined; u.state = "idle"; u.timer = 0; u.waiting = undefined; return; }
        const ok = this.repairWork(u, b, dt * eff * outdoors * tired * g.jobMultiplier(job.id));
        u.timer = ok ? 1 : 0; u.waiting = ok ? undefined : "inputs";
        if (!ok) { u.fix = undefined; u.state = "idle"; u.timer = -30; }
        this.accident(u, job, dt);
        return;
      }

      case "survey": { // a prospector reading the rocks of one square
        if (!job?.prospects || u.survey == null) { u.state = "idle"; return; }
        u.timer += dt * eff * outdoors * tired * this.toolFactor("prospector");
        if (u.timer < SURVEY_TIME) return;
        this.accident(u, job, SURVEY_TIME);
        if (u.hp <= 0) return;
        this.finishSurvey(u, u.survey);
        u.survey = undefined;
        u.state = "idle"; u.timer = 0;
        return;
      }

      case "work": { // field worker at a node
        const n = u.node ? this.nodeById.get(u.node) : undefined;
        if (!job || !n || !this.canHarvest(n)) { u.state = "idle"; u.node = undefined; return; }
        if (this.origin && EMPTY) { this.gatherAt(u, n, dt * tired * Math.max(0.5, outdoors) * limber(u.stiff)); return; }
        u.timer += dt * eff * outdoors * tired * (n.type === "tree" && this.surface === "earth" ? this.chopOf(n) : n.type === "oil" ? this.oilFlow(n) * rigSpeed(this.rigHas, this.rigPowered) : 1);
        if (u.timer >= WORK_TIME) {
          this.accident(u, job, WORK_TIME / Math.max(0.2, eff * outdoors * tired));
          this.maybeSample(u, n);
          if (u.hp <= 0) return;
          const res = job.takes ?? NODE_KIND[n.type].gives;
          // better tools speed up everyone who gathers on Earth
          const rate = (job.outputs[res] ?? job.finds?.[res] ?? 1) * (this.surface === "earth" ? g.handMultiplier : 1) * g.jobMultiplier(job.id) * this.toolFactor(job.id) * this.pitFactor(job.id) * this.seasonYield(n.type) * (job.id === "hunter" ? faunaOf(g.s.loc).meat : 1);
          if (job.id === "hunter" && !g.s.seen.firstHunt) { g.s.seen.firstHunt = 1; g.log(`${u.name} brings down a ${faunaOf(g.s.loc).grazerName}: meat for days, and a hide.`, "good"); }
          const take = Math.min(n.amount, rate * WORK_TIME * LOAD / 2 * this.basketLoad(job.id));
          n.amount -= take;
          if (NODE_KIND[n.type].regrow) this.regrowing?.add(n);
          if (res === "stones" && this.surface === "earth") this.noteToolstone(u, n);
          if (res === "food" && n.type === "berry") this.tasteRisk(u);
          if (n.type === "meteorite" && !this.game.s.seen["meteorite"]) { this.game.s.seen["meteorite"] = 1; this.game.log(`${u.name} found a fallen star: a lump of iron and nickel that came from the sky. People hammered meteoric iron into beads and blades thousands of years before anyone smelted ore (a dagger in Tutankhamun's tomb is made of it).`, "good"); }
          if (n.type === "saltlick" && !this.game.s.seen["saltlick"]) { this.game.s.seen["saltlick"] = 1; this.game.log(`${u.name} found a salt lick where animals come to the ground. Salt keeps meat and fish.`, "good"); }
          if (n.type === "game" && this.huntWith === "bow") n.amount = Math.max(0, n.amount - take * 0.1); // a bow brings down more, and thins the herd
          u.carry = { res, amt: take, grade: n.type === "coal" ? this.coalMJ(n) : n.type === "tree" && this.surface === "earth" ? this.woodOf(n).mj : n.grade != null ? this.gradeNow(n) : n.type === "ilmenite" ? 0.3 : undefined, hides: n.type === "game" ? take * HIDE_PER_FOOD : undefined, bone: n.type === "game" ? take * BONE_PER_FOOD : undefined, p: res === "ore" && this.surface === "earth" ? this.oreP(n) : undefined };
          this.checkZone(n, n.amount + take);
          // v0.175: a pipeline runs the oil from the wellhead to the tanks: the driller stays at the rig
          if (job.id === "driller" && g.has("pipelines")) { this.deliver(u); u.carry = undefined; u.timer = 0; if (u.once) this.setJob(u, null); return; }
          u.node = undefined;
          const s = this.nearestStorage(u), c = this.center(s);
          this.walk(u, c.x + (this.game.random() - 0.5) * 1.2, c.y + BUILDING[s.kind].size / 2 + 0.1, "deliver");
        }
        return;
      }

      case "station": {
        const b = this.buildings.find((x) => x.uid === u.building);
        if (!job || !b) { u.state = "idle"; return; }
        const pile = this.pileOf(b.uid);
        const physical = Object.keys(job.outputs).some((k) => !ABSTRACT.has(k)) || !!job.recipes;
        // v0.125: storage already full of everything this job makes: don't burn inputs on goods that would be thrown away
        if (physical && !job.recipes && Object.keys(job.inputs ?? {}).length && Object.keys(job.outputs).every((k) => ABSTRACT.has(k) || g.s.r[k as ResourceId] >= g.cap(k as ResourceId) - 1)) { u.timer = 0; u.waiting = "full"; return; }
        // v0.151: the smoker only dries what won't be eaten fresh: keep three days of fresh food back
        if (job.id === "smoker" && g.s.r.food < this.workers.length * FOOD_PER_PERSON * DAY * 3) { u.timer = 0; u.waiting = "inputs"; return; }
        if (physical && pileTotal(pile) >= BUFFER) {
          u.timer = 0; u.waiting = "full";
          // nobody hauls here: carry a load to storage yourself
          if (!this.haulersFree()) this.startHaul(u, b);
          return;
        }
        let f = eff * dt * g.jobMultiplier(job.id) * tired;
        if (job.id === "thinker" || job.id === "scholar" || job.id === "stargazer" || job.id === "knapper" || job.id === "hideworker" || job.id === "smith" || job.id === "naturalist" || job.id === "lunarscientist" || job.id === "o2tech" || job.id === "watertech") f *= this.toolFactor(job.id);
        if (b.kind === "henge") f *= HENGE;
        if (job.id === "lunarscientist" && (g.s.builds.trackingdish ?? 0) > 0) f *= DISH_LINK;
        if (job.id === "lunarscientist" && g.has("radiation_shielding")) f *= 1 + BERMED * this.bermShare;
        const use = POWER_USE[b.kind];
        if (use && use.job === job.id) f *= 1 + use.boost * this.powerShare(b) * (g.has("electric_motors") ? 4 / 3 : 1);
        if (use?.needs && use.job === job.id && !CLASSIC) {
          // electrolysis and compressors: no current, no product
          const share = this.powerShare(b);
          if (share <= 0) { u.timer = 0; u.waiting = "power"; return; }
          f *= share;
        }
        if (b.machine && job.id !== "shaftminer") {
          if (b.machine.fit || this.brokenSlot(b)) { this.fitWork(u, b, f); this.accident(u, job, dt); return; }
          f *= this.designMult(b, "speed");
        } else if (b.machine && (b.machine.fit || this.brokenSlot(b))) { this.fitWork(u, b, f); return; }
        if (job.id === "waterman") { const on = (this.powerIn.get(b.uid) ?? 0) > 0; u.timer = on ? 1 : 0; u.waiting = on ? undefined : "inputs"; if (on) g.add("knowledge", 0.002 * f); this.accident(u, job, dt); return; }
        if (job.id === "doctor") {
          // nursing the sick is counted in careRoom; spare time goes on vaccinating
          u.timer = 1; u.waiting = undefined;
          b.vacWork = (b.vacWork ?? 0) + f;
          while (b.vacWork >= VACCINATE_MIN) { b.vacWork -= VACCINATE_MIN; if (!this.vaccinateOne()) { b.vacWork = 0; break; } }
          g.add("knowledge", 0.002 * f);
          return;
        }
        if (job.id === "operator") { this.computeWork(u, b, f, dt); return; }
        if (job.id === "aeronaut") { this.flyWork(u, b, f * outdoors); return; }
        if (job.id === "reactorop") { const run = g.s.r.fuelrods > 0.001; u.timer = run ? 1 : 0; u.waiting = run ? undefined : "inputs"; if (run) g.add("knowledge", 0.01 * f); return; }
        if (job.id === "engineman") { const run = !!this.engineFuel(); u.timer = run ? 1 : 0; u.waiting = run ? undefined : "inputs"; if (run) g.add("knowledge", 0.005 * f); return; }
        if (job.id === "shaftminer") { this.mineWork(u, b, f); this.accident(u, job, dt); if (!this.haulersFree() && pileTotal(pile) >= HAUL_LOAD) this.startHaul(u, b); return; }
        if (job.id === "farmer" && this.surface === "earth" && !CLASSIC) { this.farmWork(u, b, f * outdoors); this.accident(u, job, dt); if (!this.haulersFree() && pileTotal(pile) >= HAUL_LOAD) this.startHaul(u, b); return; }
        if (job.id === "tapper") f *= this.heveaFactor;
        if (job.id === "icecutter") {
          const src = this.iceSource, room = this.iceRoom - (g.s.iceKg ?? 0);
          if (!src || room <= 0) { u.timer = 0; u.waiting = room <= 0 ? "full" : "season"; return; }
          u.timer = 1; u.waiting = undefined;
          g.s.iceKg = (g.s.iceKg ?? 0) + Math.min(room, f * outdoors * (src === "river" ? CUT_KG : POOL_KG));
          g.add("knowledge", 0.0005 * f);
          this.accident(u, job, dt);
          return;
        }
        if (job.id === "gardener") { const gr = growthAt(this.glassC); if (gr <= 0.02) { u.timer = 0; u.waiting = "season"; return; } f *= gr; }
        if (job.id === "beekeeper") { const flow = this.nectarFlow; if (flow <= 0) { u.timer = 0; u.waiting = "season"; return; } f *= flow; }
        if (job.id === "scholar" && g.s.r.texts > 0) f *= 1 + TEXT_BONUS * Math.min(1, g.s.r.texts / (TEXTS_PER_SCHOLAR * Math.max(1, this.jobCount("scholar"))));
        if (job.id === "scribe") {
          // the local medium goes in; texts come out
          const med = mediumOf(g.s.loc, g.has("paper"));
          for (const [k, v] of Object.entries(med.uses)) f = Math.min(f, g.s.r[k as ResourceId] / v!);
          u.timer = f > 0 ? 1 : 0; u.waiting = f > 0 ? undefined : "inputs";
          if (f <= 0) return;
          for (const [k, v] of Object.entries(med.uses)) { g.s.r[k as ResourceId] -= v! * f; this.track(k as ResourceId, -v! * f); }
          const amt = (job.outputs.texts ?? 0) * f;
          pile.texts = (pile.texts ?? 0) + amt; this.track("texts", amt);
          if (!this.haulersFree() && pileTotal(pile) >= HAUL_LOAD) this.startHaul(u, b);
          return;
        }
        if (job.id === "herder") {
          f *= Math.max(0.3, this.env ? this.env.growth : 1); // animals give less on winter hay
          const herd = herdOf(g.s.loc, g.has("crop_exchange"));
          if (!herd) { u.timer = 0; u.waiting = "noherd"; return; }
          // v0.153: in the growing season herders cut and stack hay for the winter
          if ((this.env?.growth ?? 0) >= 0.5) { const hay = (job.outputs.hay ?? 0) * f; pile.hay = (pile.hay ?? 0) + hay; this.track("hay", hay); }
          if (herd.wool) { u.timer = 1; u.waiting = undefined; const amt = herd.wool * f; pile.fiber = (pile.fiber ?? 0) + amt; this.track("fiber", amt); if (!this.haulersFree() && pileTotal(pile) >= HAUL_LOAD) this.startHaul(u, b); return; }
          // v0.165: before dairying, milk is only taken while the young are suckling in the grass season; milking every day keeps the herd in milk all year
          if (!g.has("dairying") && (this.env?.growth ?? 1) < 0.5) { u.timer = 0; u.waiting = "season"; return; }
          f *= herd.milk;
          // v0.153: milk comes from a well-fed herd, in proportion to the head on the pastures
          f *= Math.min(1, (g.s.herd ?? FOUNDING_HEAD) / ((g.s.builds.pasture ?? 1) * PASTURE_HEAD)) * (g.s.herdFed ?? 1);
        }
        // v0.154: what a station needs may already sit in its own building's pile (spinner -> weaver at the loom house): use it there
        if (physical) for (const k of this.inputKeys(job)) { const have = pile[k]; if (have && have > 0) { const take = Math.min(have, Math.max(0, g.cap(k) - g.s.r[k])); if (take > 0) { g.s.r[k] += take; pile[k] = have - take; } } }
        // furnaces: one recipe at a time, picked by the player or by what's shortest
        const rec = job.recipes ? this.recipeFor(b, job) : undefined;
        if (job.recipes && !rec) { u.timer = 0; u.waiting = this.recipeBlocked(b, job); return; }
        if (rec && job.id === "potter" && rec.id === "shape" && g.has("the_wheel")) f *= WHEEL_THROW; // v0.166: the potter's wheel
        if (job.id === "smith" && g.has("tongs_and_anvils")) f *= TONGS; // v0.167
        if (job.id === "brickmaker" && g.has("carpentry")) f *= MOULDS; // v0.169: wooden brick moulds
        if (job.id === "scribe" && this.papered) f *= this.pressed ? PRESS : PAPER;
        if (job.id === "spinner" && g.has("spinning_jenny")) f *= JENNY; // v0.170
        if (job.id === "smelter" && this.steamed) f *= STEAM_BLAST; // v0.177: a blowing engine
        if (rec?.id === "acid" && g.has("contact_process")) f *= CONTACT; // v0.179: a catalyst bed instead of lead chambers
        if (use && (job.id === "brickmaker" || job.id === "smelter" || job.id === "steelworker")) f *= 1 + (g.has("assembly_line") ? LINE : 0) * this.powerShare(b) + (job.id === "steelworker" && g.has("electric_arc_furnace") ? ARC_STEEL : 0) * this.powerShare(b);
        if (job.id === "weaver" && this.bleached) f *= BLEACHED;
        if (job.id === "weaver" && this.dyed) f *= DYED;
        if (job.id === "rocketeer" && this.composited) f *= COMPOSITED;
        if (job.id === "rocketeer" && this.guided) f *= GUIDED;
        if (job.id === "rocketeer" && this.lined) f *= LINED;
        if (job.id === "rocketeer" && this.pumped) f *= PUMPED;
        if (job.id === "rocketeer" && this.staged) f *= STAGED;
        if (job.id === "rocketeer" && this.hotfired) f *= FIRED;
        if (job.id === "researcher" && this.drammed) f *= DRAMMED;
        if (job.id === "potman" && this.dosed) f *= DOSED;
        if (job.id === "researcher" && this.lased) f *= LASED;
        if (job.id === "engineer" && this.bonded) f *= BONDED;
        if (job.id === "engineer" && this.junctioned) f *= JUNCTIONED;
        if ((job.id === "researcher" || job.id === "pharmacist") && this.diffracted) f *= DIFFRACTED;
        const inputs = rec ? rec.inputs : job.inputs, outputs = rec ? rec.outputs : job.outputs;
        const fm = b.machine ? this.designMult(b, "fuel") : 1;
        const need = (k: string, v: number) => v * (fm !== 1 && FUEL_RES.has(k) ? fm : 1);
        if (inputs) for (const [k, v] of Object.entries(inputs)) f = Math.min(f, g.s.r[k as ResourceId] / need(k, v!));
        u.timer = f > 0 ? 1 : 0; // 1 = busy (for animation), 0 = waiting on inputs
        u.waiting = f > 0 ? undefined : "inputs";
        if (f <= 0) { if (rec && !b.recipe) this.autoPick.delete(b.uid); return; }
        if (rec) this.lastRecipe.set(b.uid, rec);
        this.stackOf = b.uid;
        if (inputs) for (const [k, v] of Object.entries(inputs)) { const n = need(k, v!) * f; g.s.r[k as ResourceId] -= n; this.track(k as ResourceId, -n); }
        this.stackOf = undefined;
        let made = 0;
        // ore quality: richer ore gives more metal for the same work and fuel
        const hasT = (t: string) => t === "crucibles" ? g.has(t) && this.crucibled : g.has(t);
        const richRes = rec?.ore ? Object.keys(rec.outputs)[0] : job.id === "bayerman" ? "alumina" : rec?.id === "planar" ? "chips" : "";
        const crude = rec?.assay ? this.crude() : undefined;
        // v0.86: coke ovens and gasworks get what the coal's rank allows
        const coalMJ = g.s.grade.coal ?? REF_COAL_MJ, cokeQ = job.id === "coker" || job.id === "gasman" ? cokeQuality(coalMJ) : 1, gasQ = job.id === "gasman" ? gasYield(coalMJ) : 1;
        const rich = rec?.ore ? gradeFactor(g.s, rec.ore) : job.id === "bayerman" ? this.bauxiteGrade() / BAUXITE_REF : rec?.id === "planar" ? this.chipYield() / chipYield(DEFECTS.clean) : 1;
        // v0.92: phosphorus. Pig iron takes all the ore's phosphorus; acid converters and hearths leave it in the steel
        // (the Thomas converter's lime-and-dolomite lining takes it into the slag: Thomas meal in proportion to the P)
        let acid = 1, meal = 1;
        if (rec?.id === "bessemer" || (rec?.id === "openhearth" && !g.has("thomas_process"))) acid = acidYield(this.pigP);
        if (rec?.id === "thomas") meal = (inputs!.pigiron! * thomasMeal(this.pigP)) / rec.outputs.thomasmeal!;
        // v0.150: how much of the clay body is tempered, kept as a running average like the iron's phosphorus
        if (outputs.claybody && rec) { const amt = outputs.claybody * f, have = Math.max(0, g.s.r.claybody), t = rec.id === "plain" ? 0 : 1; g.s.grade.temper = ((g.s.grade.temper ?? t) * have + t * amt) / (have + amt); }
        if (outputs.pigiron) { const amt = outputs.pigiron * f, have = Math.max(0, g.s.r.pigiron), p = pigP(g.s.grade.oreP ?? 0.2, g.s.grade.ore ?? 0.5); g.s.grade.pigP = ((g.s.grade.pigP ?? p) * have + p * amt) / (have + amt); }
        for (const [k, v] of Object.entries(outputs)) {
          if ((k === "hay" || k === "manure") && job.id === "herder") continue; // v0.153: made above, in season only
          if (ABSTRACT.has(k)) { const got = g.add(k as ResourceId, v! * f); this.track(k as ResourceId, got); made += got; continue; }
          // v0.235: the crude's sulfur leaves the column as hydrogen sulfide; a Claus unit turns ~70% of it to sulfur (2 H2S + SO2 -> 3 S + 2 H2O)
          const amt = v! * f * (k === "sulfur" && crude ? (g.has("claus_process") ? crude.sulfur / BRENT_SULFUR : 0) : 1) * (k === "food" ? g.foodFactor : 1) * (k === richRes ? rich : 1) * (k === "charcoal" && job.id === "collier" ? charcoalDry(g.s.grade.woodM ?? GREEN_M) : 1) * (k === "blanks" ? blankYield(g.s.toolstone) : 1) * (job.id === "potter" ? this.potFactor(k, rec?.id) : 1) * (crude && k in crude.cuts ? crude.cuts[k as keyof Cuts] / REF_CRUDE.cuts[k as keyof Cuts] : 1) * (k === "coke" ? cokeQ : k === "gas" || k === "tar" ? gasQ : 1) * (k === "steel" ? acid : k === "thomasmeal" ? meal : 1) * (job.id === "smelter" || job.id === "steelworker" ? recovery(hasT, k) : 1) * (rec?.id === "bronzetools" && g.has("lost_wax") ? LOST_WAX : 1) * (job.id === "tanner" && k === "leather" && g.has("curriers_knife") ? CURRIED : 1) * (k === "spares" && g.has("screw_lathe") ? LATHE_SPARES : 1) * (rec?.id === "distill" && !g.has("fractionating_tower") ? (k === "fuel" ? STILL_LIGHT : k === "fueloil" ? 1 + (1 - STILL_LIGHT) * rec.outputs.fuel! / rec.outputs.fueloil! : 1) : 1);
          pile[k as ResourceId] = (pile[k as ResourceId] ?? 0) + amt;
          // food counts for experience by what it would feed, so a litre of milk is worth more than a berry
          this.track(k as ResourceId, amt); made += amt * (k === "food" ? 1 : FOOD_UNITS[k] ?? 1);
        }
        if (rec && made > 0) { const br = (g.s.byRecipe ??= {}); br[rec.id] = (br[rec.id] ?? 0) + made; }
        g.gainXP(made * 0.2);
        if (job.id === "naturalist") g.studyWork(f);
        this.accident(u, job, dt);
        // without haulers, workers take their own goods once a decent load builds up
        if (physical && !this.haulersFree() && pileTotal(pile) >= HAUL_LOAD) this.startHaul(u, b);
        return;
      }

      case "idle": {
        u.timer += dt;
        if (u.timer < 0) return;
        if (!job && this.chores(u)) return;
        if (!job) { if (u.timer > 3) this.wander(u); return; }
        if (job.hauls) {
          const b = this.pickPile(u);
          if (!b) { if (u.timer > 3) { u.timer = 0; this.wander(u); } return; }
          u.haulFrom = b.uid;
          const size = BUILDING[b.kind].size;
          this.walk(u, b.x + size / 2 + (this.game.random() - 0.5) * 0.6, b.y + size + 0.2, "pickup");
          return;
        }
        if (job.repairs) {
          const b = this.pickRepair(u);
          if (!b) { if (u.timer > 3) { u.timer = 0; this.wander(u); } return; }
          u.fix = b.uid;
          const size = BUILDING[b.kind].size;
          this.walk(u, b.x + size / 2 + (this.game.random() - 0.5) * 0.6, b.y + size + 0.2, "repair");
          return;
        }
        if (job.explores) {
          const t = this.pickFrontier(u);
          if (!t) { if (u.timer > 3) { u.timer = 0; this.wander(u); } return; }
          u.explore = t;
          this.walk(u, t.x + 0.5, t.y + 0.5, "idle");
          if (!u.path.length) { this.reveal(t.x, t.y, 2); u.explore = undefined; }
          return;
        }
        if (job.prospects) {
          const cell = this.pickSurvey(u);
          if (cell == null) { if (u.timer > 3) { u.timer = 0; this.wander(u); } return; }
          u.survey = cell;
          const c = this.cellCenter(cell);
          this.walk(u, c.x + 0.5, c.y + 0.5, "survey");
          return;
        }
        if (job.nodes) {
          const n = this.pickNode(u, job);
          if (!n) { if (u.timer > 3) { u.timer = 0; this.wander(u); } return; }
          u.node = n.id;
          this.walk(u, n.x + 0.5 + (this.game.random() - 0.5) * 0.4, n.y + 0.85, "work");
        } else if (job.stations) {
          const b = this.pickStation(u, job);
          if (!b) { u.stranded = true; if (u.timer > 3) { u.timer = 0; this.wander(u); } return; }
          u.stranded = false;
          u.building = b.uid;
          const size = BUILDING[b.kind].size;
          const slot = this.units.filter((o) => o.building === b.uid && o !== u).length;
          const ang = slot * 2.1 + 0.6;
          this.walk(u, b.x + size / 2 + Math.cos(ang) * (size / 2 + 0.2), b.y + size + 0.15 + Math.sin(ang) * 0.25, "station");
        }
        return;
      }
    }
  }
}

function needsName(n: ResourceNode) {
  const req = NODE_KIND[n.type].requires;
  return req ? req.replace(/_/g, " ") : "nothing";
}

export function fmtAmt(n: number) { return n >= 10 ? Math.round(n).toString() : n.toFixed(1).replace(/\.0$/, ""); }
export function pileTotal(a: Partial<Record<ResourceId, number>>) { let t = 0; for (const v of Object.values(a)) t += v ?? 0; return t; }
