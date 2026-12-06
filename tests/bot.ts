// The playthrough bot: plays the whole game with a simple strategy.
import { JOBS } from "../src/data/jobs";
import { MISSIONS } from "../src/data/missions";
import { TECHS } from "../src/data/techs";
import { Game, freshState } from "../src/game/game";
import { Colony } from "../src/world/colony";
import { rng } from "../src/world/map";
import type { World } from "../src/world/world";

// What the bot wants each worker doing, in priority order after food.
const ORDER = ["thinker", "gatherer", "woodcutter", "scholar", "digger", "brickmaker", "miner", "collier", "smelter", "woodcutter", "collier", "woodcutter", "miner", "collier", "quarrier", "limeburner", "researcher", "coalminer", "smelter", "woodcutter", "steelworker", "driller", "refiner", "engineer", "miner", "smelter", "rocketeer", "digger", "miner", "driller", "refiner", "engineer", "rocketeer", "steelworker", "miner", "smelter", "collier", "miner", "scholar", "thinker"];
// v0.329: Classic mode has only v0.01's jobs, so a shorter list that reaches each new one sooner
const CLASSIC_ORDER = ["thinker", "gatherer", "woodcutter", "digger", "scholar", "brickmaker", "miner", "smelter", "coalminer", "steelworker", "driller", "refiner", "engineer", "researcher", "rocketeer", "miner", "smelter", "steelworker", "refiner", "engineer", "rocketeer", "researcher", "woodcutter", "scholar", "rocketeer", "refiner", "steelworker", "miner", "smelter", "coalminer"];
const MOON_JOBS = ["o2tech", "watertech", "regolithminer", "iceminer", "lunarscientist", "moonminer", "he3miner"];
const STATION_BUILDING: Record<string, string> = { limeburner: "limekiln", collier: "clamp", farmer: "farm", herder: "pasture", brickmaker: "kiln", scholar: "library", smelter: "furnace", steelworker: "steelmill", refiner: "refinery", engineer: "chipfab", airman: "airsep", researcher: "lab", rocketeer: "launchpad", o2tech: "o2plant", watertech: "waterplant" };
const BY_COST = [...TECHS].sort((a, b) => (a.cost.knowledge ?? 0) - (b.cost.knowledge ?? 0));
const MISSION_ORDER = ["lunar_probe", "crewed_orbit", "lunar_landing", "mars_probe", "moon_crew", "venus_probe", "asteroid_survey", "jupiter_probe", "titan_probe", "mars_colony"];

/** optional side branches a simple player leaves alone: they don't lead to rockets */
export const SIDE = new Set(["endscrapers", "steam_hammer", "whetstones", "dugouts", "harpoons", "clay_temper", "brass_making", "creosoting", "punched_cards", "leaf_fodder", "snowshoes", "fish_traps", "soft_hammers", "thatching", "ox_yokes", "hurdles", "rotary_quern", "honey_hunting", "arrow_poison", "game_drives", "rain_capes", "torches", "sundials", "water_clocks", "mechanical_clocks", "pendulum_clocks", "marine_chronometer", "water_recovery", "electrolysis_oxygen", "sabatier", "reusable_boosters", "exercise_countermeasures", "space_weather_forecasting", "geothermal_power", "binary_cycle", "reinjection", "wind_turbines", "solar_farms", "sugar_milling", "beet_sugar", "ice_houses", "yakhchal", "glasshouses", "hot_water_heating", "space_stations", "modular_stations", "reprocessing", "radioactivity", "uranium_milling", "uranium_enrichment", "gas_centrifuge", "balloons", "hydrogen_balloons", "aerial_survey", "levees", "station_keeping", "high_yield_varieties", "stoneware", "porcelain", "dogs", "cats", "woodsheds", "beekeeping", "lightning_rods", "sodium_lamps", "led_lighting", "coppicing", "tall_chimneys", "smoke_abatement", "smokeless_zones", "flue_gas_scrubbing", "seismic_design", "crop_exchange", "field_drains", "paper", "fire_setting", "blasting", "timber_trackways", "barometer", "glazes", "rubber_plantations", "rubber_belting", "rubber_hoses", "synthetic_rubber", "bark_tanning", "saddlery", "leather_buckets", "curriers_knife", "bayer_process", "hall_heroult", "aluminium_alloys", "alumina_ceramics", "kroll_process", "dsa_anodes", "silicon_smelting", "siemens_process", "crystal_growth", "planar_process", "clean_rooms",
  // v0.35: the long Stone Age and the telescopes are side roads (cooking, plant lore and grinding stones are on the way to farming)
  "fire_keeping", "fire_drill", "strike_a_light", "earth_ovens", "digging_sticks", "hand_axes", "prepared_cores", "hafting", "birch_tar", "blades", "microliths", "bone_tools", "eyed_needles", "sewn_clothing", "water_skins", "snares", "spears", "spear_thrower", "bow", "fishing", "nets", "baskets", "ochre", "pathfinding", "reading_land", "rafts",
  // v0.42: the Neolithic side roads
  "wild_cereals", "sickles", "storage_pits", "domestic_einkorn", "flax", "spindle_whorls", "looms", "goats", "dairying", "cheese", "manuring", "ard", "mudbrick", "plaster", "megaliths", "native_copper", "sails",
  // v0.45: the Forge side roads; v0.46: Industry side roads; v0.47: oil side roads; v0.48: information and orbital side roads; v0.49: the Moon; v0.50: electric
  "dynamo", "incandescent_lamp", "transformers", "hydroelectric", "electrolytic_refining", "electric_arc_furnace", "arc_welding", "telephone", "x_rays", "electrochemistry", "synthetic_dyes", "explosives", "pneumatic_drills", "electric_trams",
  "sintered_regolith", "molten_regolith_electrolysis", "ilmenite_reduction", "cold_trap_mining", "lunar_rovers", "dust_mitigation", "closed_loop_water", "bioregenerative", "aerobraking", "gravity_assist", "he3_extraction", "radiation_storm_shelters", "in_situ_propellant", "laser_comms",
  "integrated_circuits", "photolithography", "microprocessor", "dram", "numerical_control", "cad", "lasers", "fiber_optics", "mass_spectrometry", "xray_crystallography", "jet_engines", "composites", "containerization", "statistical_quality", "radar", "weather_forecasting", "staging", "turbopumps", "regenerative_cooling", "inertial_guidance", "hypergolic_propellants", "ablative_heat_shields", "solar_cells", "fuel_cells", "telemetry", "tracking_network", "rendezvous_docking", "spacesuits", "sounding_rockets", "launch_escape",
  "kerosene_lamps", "cable_tool_drilling", "tricone_bit", "drilling_mud", "blowout_preventer", "seismic_survey", "pipelines", "fractionating_tower", "octane_rating", "asphalt_roads", "vulcanization", "refrigeration", "tractors", "canning",
  "newcomen_engine", "boring_mill", "screw_lathe", "interchangeable_parts", "canals", "puddled_clay", "crucible_steel", "rolling_mill", "gas_lighting", "chlorine_bleach", "spinning_jenny", "power_loom", "mine_surveying", "geological_maps", "portland_cement", "factory_system",
  "annealing", "crucibles", "casting_moulds", "arsenical_copper", "lost_wax", "tin_prospecting", "sheet_metal", "bloomery_craft", "tongs_and_anvils", "carburizing", "quenching", "tempering", "pattern_welding", "iron_ploughshare", "horse_harness", "horseshoes",
  "reflecting_telescope", "great_refractors", "astrophotography"]);

/** dt: the sim step in seconds. 0.1 matches the game; bigger steps play the same game far faster */
export function play(seed: number, maxSeconds = 30 * 3600, watch?: (sec: number, g: Game, c: Colony) => void, dt = 0.1, pace = 1) {
  const stride = Math.max(1, dt), sub = Math.round(stride / dt);
  const random = rng(seed);
  const g = new Game(Object.assign(freshState(), { pace }), random);
  const c = new Colony(g, seed);
  const w = c.earth;
  let sec = 0;
  for (; sec < maxSeconds && !g.s.won; sec += stride) {
    // cheapest first, so one big tech never starves the small ones
    for (const t of BY_COST) if (!SIDE.has(t.id) && g.techAvailable(t.id) && g.canAfford(t.cost)) g.research(t.id);
    // v0.205: electricity only helps where the current reaches, so a player builds a power station
    if (g.has("electricity") && !g.has("steam_turbine") && g.techAvailable("steam_turbine") && g.canAfford(TECHS.find((t) => t.id === "steam_turbine")!.cost)) g.research("steam_turbine");
    if (g.has("steam_turbine") && (g.s.builds.powerstation ?? 0) < (g.population > 40 ? 2 : 1) && w.canBuild("powerstation")) w.autoPlace("powerstation");
    if (g.population >= g.housing) {
      if (c.moon && c.moon.canBuild("habitat") && c.moonPeople >= 3) c.moon.autoPlace("habitat");
      for (const id of ["apartment", "house", "hut", "leanto"]) if (w.canBuild(id)) { w.autoPlace(id); break; }
    }
    for (const id of ["campfire", "knapfloor", "fibreshelter", "hiderack", "smokerack", "dairy", "well", "pasture", "farm", "threshfloor", "kiln", "clamp", "limekiln", "library", "furnace", "workshop", "warehouse", "steelmill", "refinery", "chipfab", "airsep", "lab", "launchpad", "teststand"]) {
      const have = g.s.builds[id] ?? 0;
      const limit = id === "well" ? have + (w.cleanWater < 1 ? 1 : 0) : id === "farm" ? (g.population >= 8 ? 1 : 0) : id === "pasture" ? Math.ceil(g.population / 8) : id === "library" ? 3 : id === "warehouse" ? 2 : id === "teststand" ? 1 : have ? have + (needsMore(w, id) ? 1 : 0) : 1;
      if (have < limit && w.canBuild(id)) w.autoPlace(id);
    }
    if (c.moon) for (const id of ["o2plant", "waterplant", "solarfarm", "moonlab"]) {
      const have = g.s.builds[id] ?? 0;
      if ((have === 0 || needsMore(c.moon, id)) && c.moon.canBuild(id)) c.moon.autoPlace(id);
    }
    if ((g.s.builds.satellite ?? 0) < 3 && w.canBuild("satellite")) w.launchSatellite();
    for (const id of MISSION_ORDER) {
      if (!MISSIONS.some((m) => m.id === id)) continue; // v0.329: Classic flies only a few
      if (id === "moon_crew" && (g.s.flown.moon_crew ?? 0) + g.s.missions.filter((m) => m.id === "moon_crew").length >= 2) continue;
      if (id === "moon_crew" && !g.has("ice_mining")) continue; // no ice, no water: wait before sending people to live there
      if (!c.blocker(id)) c.launch(id);
    }

    if (sec % 10 < stride) { rebalance(g, c); if (c.moon) rebalanceMoon(g, c.moon); }
    for (let k = 0; k < sub; k++) c.tick(dt);
    watch?.(sec, g, c);
  }
  return { g, c, minutes: sec / 60 };
}

function needsMore(w: World, building: string) {
  const job = Object.entries(STATION_BUILDING).find(([, b]) => b === building)?.[0];
  return !!job && w.strandedCount(job) > 0;
}

/** Workers a crewed mission is waiting for. */
function crewWanted(c: Colony) {
  for (const id of MISSION_ORDER) {
    const def = MISSIONS.find((m) => m.id === id);
    if (!def?.crew) continue;
    if (id === "moon_crew" && (c.game.s.flown.moon_crew ?? 0) >= 2) continue;
    const why = c.blocker(id);
    if (why && (why.includes("idle") || why === "Not enough materials")) return def.crew;
  }
  return 0;
}

function rebalance(g: Game, c: Colony) {
  const w = c.earth;
  const keepIdle = crewWanted(c);
  // work out how many of each job we want, then only move the people who need to change
  const ff = g.foodFactor;
  // food: milk from pastures first, berries for the rest; one field of grain for the stores
  const low = g.foodDays < 2;
  let units = g.population <= 2 && g.foodDays > 1 ? 0 : g.population * 0.12 * (low ? 2.2 : 1.4) / ff;
  // v0.329: in Classic nothing spoils, so a full store needs fewer hands on food
  if (TECHS.length <= 22 && g.s.r.food >= g.cap("food") * 0.8) units *= 0.5;
  const total = Math.max(0, w.workers.length - keepIdle);
  const want: Record<string, number> = {};
  let left = total;
  const herd = Math.min(left, (g.s.builds.pasture ?? 0) * 2, Math.ceil(units / 2));
  want.herder = herd; left -= herd;
  const forage = Math.min(left, Math.max(units > 0 ? 1 : 0, Math.ceil((units - herd * 2) / 0.6)));
  want.forager = forage; left -= forage;
  if ((g.s.builds.farm ?? 0) > 0 && left > 4) { want.farmer = 2; left -= 2; }
  // v0.148: someone has to thresh what the farmers bring in
  if ((g.s.builds.threshfloor ?? 0) > 0 && g.s.r.sheaves > 5 && left > 2) { want.thresher = Math.min(2, Math.ceil(g.s.r.sheaves / 400)); left -= want.thresher; }
  // wood runs out first in a big colony: put a couple more people on the axes when it does
  if (g.has("stone_tools") && g.s.r.wood < 60 && left > 8) { want.woodcutter = 2; left -= 2; }
  // v0.153: a cheesemaker once milk piles up
  if ((g.s.builds.dairy ?? 0) > 0 && left > 5 && g.s.r.milk > 50) { want.cheesemaker = 1; left -= 1; }
  // v0.151: one smoker puts by the surplus
  if ((g.s.builds.smokerack ?? 0) > 0 && left > 5 && g.s.r.food > g.population * 0.12 * 1440 * 4 && g.s.r.drymeat < 50 * g.population) { want.smoker = 1; left -= 1; }
  // v0.149: one hide worker keeps everyone in clothes
  if ((g.s.builds.hiderack ?? 0) > 0 && left > 4 && g.has("sewn_clothing") && g.s.r.clothing < 3 * Math.max(1, g.population / 10) && g.s.r.hides > 1) { want.hideworker = 1; left -= 1; }
  // v0.156: one cordmaker keeps the cord, baskets, snares and nets coming
  if ((g.s.builds.fibreshelter ?? 0) > 0 && left > 5 && g.s.r.fiber > 5 && (g.s.r.cord < 8 || (g.has("baskets") && g.s.r.baskets < 4) || (g.has("snares") && g.s.r.snares < 3) || (g.has("nets") && g.s.r.nets < 4) || (g.has("fire_drill") && g.s.r.firedrills < 0.3) || (g.has("bedding") && g.s.r.bedding < 1))) { want.cordmaker = 1; left -= 1; }
  // v0.167: a smith keeps the metal tools coming once there is a workshop
  if ((g.s.builds.workshop ?? 0) > 0 && left > 5 && g.s.r.metaltools < Math.max(3, g.population * 0.4) && (g.s.r.bronze > 2 || g.s.r.metal > 3)) { want.smith = 1; left -= 1; }
  // v0.146: one knapper keeps everyone in tools, axes and points once there is a floor
  if ((g.s.builds.knapfloor ?? 0) > 0 && left > 5 && (g.s.r.stonetools < 10 || (g.has("hafting") && g.s.r.axes < 5) || (g.has("spear_thrower") && g.s.r.points < 4) || (g.has("sickles") && g.s.r.sickles < 2) || (g.has("birch_tar") && g.s.r.birchtar < 1) || (g.has("ochre") && g.s.r.ochre < 0.3))) { want.knapper = 1; left -= 1; }
  // and iron ore for the furnaces, once there are furnaces waiting on it
  if (g.has("mining") && (g.s.builds.furnace ?? 0) > 0 && g.s.r.ore < 40 && left > 8) { want.miner = 2; left -= 2; }
  // rockets burn a lot of fuel: when it runs low, staff the refinery harder (v0.25: more techs made this tighter)
  if ((g.s.builds.refinery ?? 0) > 0 && g.s.r.fuel < (g.has("rocketry") ? 500 : 150) && g.s.r.oil > 50 && left > 8) { want.refiner = 2; left -= 2; } // v0.235: a space programme keeps a fuel reserve
  // v0.208: scribes fill the library shelves, which is where a library's worth is
  if ((g.s.builds.library ?? 0) > 0 && left > 6 && g.s.r.texts < 80 * (g.s.builds.library ?? 0)) { const n = Math.min(2, g.s.builds.library ?? 0); want.scribe = n; left -= n; }
  // v0.235: chips are cut from wafers now, a slower line: keep the fab staffed once rockets need them
  if ((g.s.builds.chipfab ?? 0) > 0 && g.has("rocketry") && g.s.r.chips < 40 && left > 8) { want.engineer = 3; left -= 3; }
  // v0.228: a player waiting on a launch puts people on the pad to build the parts
  if ((g.s.builds.launchpad ?? 0) > 0 && g.s.r.parts < 40 && g.s.r.steel > 20 && g.s.r.chips > 5 && left > 8) { want.rocketeer = 4; left -= 4; }
  // v0.228: rockets fly on liquid oxygen as well as fuel
  if ((g.s.builds.airsep ?? 0) > 0 && g.has("rocketry") && g.s.r.oxygen < 1500 && left > 6) { const n = g.s.r.oxygen < 600 ? 2 : 1; want.airman = n; left -= n; }
  if ((g.s.builds.powerstation ?? 0) > 0 && left > 4) { const n = Math.min(left - 2, 2 * (g.s.builds.powerstation ?? 0)); want.engineman = n; left -= n; }
  const open = (TECHS.length <= 22 ? CLASSIC_ORDER : ORDER).filter((id) => { const j = JOBS.find((x) => x.id === id); return !!j && g.has(j.requires); }); // v0.329: Classic has fewer jobs
  for (let i = 0; left > 0; i++, left--) want[open[i % open.length]] = (want[open[i % open.length]] ?? 0) + 1;
  for (const j of JOBS) if (j.surface === "earth") while (w.jobCount(j.id) > (want[j.id] ?? 0)) w.assign(j.id, -1);
  for (const [j, n] of Object.entries(want)) while (w.jobCount(j) < n && w.idleWorkers > keepIdle) if (!w.assign(j, 1)) break;
}

function rebalanceMoon(g: Game, m: World) {
  // air and water first, whichever is shorter; then everything else in turn
  const open = MOON_JOBS.filter((id) => g.has(JOBS.find((j) => j.id === id)!.requires));
  const water = ["iceminer", "watertech"], air = ["regolithminer", "o2tech", "regolithminer"]; // v0.229: an oxygen plant eats more than one miner scoops
  const first = g.s.r.water < g.s.r.oxygen ? [...water, ...air] : [...air, ...water];
  const order = [...first.filter((id) => open.includes(id)), ...open.filter((id) => !first.includes(id))];
  const want: Record<string, number> = {};
  for (let i = 0; i < m.workers.length; i++) want[order[i % order.length]] = (want[order[i % order.length]] ?? 0) + 1;
  for (const j of JOBS) if (j.surface === "moon") while (m.jobCount(j.id) > (want[j.id] ?? 0)) m.assign(j.id, -1);
  for (const [j, n] of Object.entries(want)) while (m.jobCount(j) < n && m.idleWorkers > 0) if (!m.assign(j, 1)) break;
}


