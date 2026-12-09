// v0.329: the Classic content set (see core/mode.ts). Each function takes the full data list and,
// in Classic mode, returns only what the first version had, rewired to the original prerequisites.
import { CLASSIC, EMPTY } from "../core/mode";
import { FIRE_COST } from "../world/fire";
import { SHELTER } from "../world/shelter";
import type { Building, Job, MissionDef, Tech } from "./types";
import type { Part } from "./parts";

/** the 22 technologies of v0.01, with their original prerequisites */
export const CLASSIC_TECHS: Record<string, string[]> = {
  fire: [], stone_tools: [], language: [], shelter: ["stone_tools"],
  pottery: ["fire", "language"], farming: ["language"], kilns: ["pottery"], masonry: ["kilns"], writing: ["farming", "pottery"],
  mining: ["stone_tools"], smelting: ["mining", "kilns"], metal_tools: ["smelting"],
  coal: ["metal_tools"], steel: ["coal"], industrial_building: ["steel", "masonry"],
  oil_drilling: ["steel"], refining: ["oil_drilling"],
  electricity: ["steel"], electronics: ["electricity", "refining"], computers: ["electronics"],
  rocketry: ["computers"], life_support: ["rocketry"],
};
/** the resources of v0.01 (food stands for everything edible) */
export const CLASSIC_RES = new Set(["sticks", "stones", "fiber", "food", "knowledge", "wood", "clay", "bricks", "ore", "metal", "coal", "steel", "oil", "fuel", "plastic", "chips", "parts"]);
/** map nodes that exist in Classic */
export const CLASSIC_NODES = new Set(EMPTY ? [] : ["deadwood", "rock", "grass", "berry", "tree", "clay", "ore", "coal", "oil"]);

const SWAP: Record<string, string> = { copperore: "ore", copper: "metal", phenolic: "plastic", cement: "bricks", oxygen: "fuel", water: "food" };
function amounts<T extends Record<string, number | undefined>>(a: T): T {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(a)) { if (!v) continue; const r = CLASSIC_RES.has(k) ? k : SWAP[k]; if (r) out[r] = (out[r] ?? 0) + v; }
  return out as T;
}

export function classicTechs(list: Tech[]): Tech[] {
  if (!CLASSIC) return list;
  if (EMPTY) return [];
  return list.filter((t) => t.id in CLASSIC_TECHS).map((t) => ({
    ...t, requires: CLASSIC_TECHS[t.id], cost: t.id === "life_support" ? { knowledge: 15000, parts: 20 } : amounts(t.cost), jobBoost: undefined,
  }));
}

/** v0.01's jobs, in today's shapes: field jobs bring one thing home, station jobs turn inputs into outputs */
const JOB_EDIT: Record<string, Partial<Job>> = {
  gatherer: { nodes: ["deadwood", "rock", "grass"], outputs: { sticks: 1, stones: 1, fiber: 1 }, finds: undefined },
  forager: { nodes: ["berry"], outputs: { food: 1.6 } },
  scout: {}, hauler: {}, thinker: {}, digger: {}, brickmaker: {}, scholar: {}, coalminer: {}, driller: {}, researcher: {}, rocketeer: {},
  woodcutter: { outputs: { wood: 1.5 } },
  farmer: { outputs: { food: 2.6 } },
  miner: { nodes: ["ore"], outputs: { ore: 1 } },
  smelter: { inputs: { ore: 0.4, wood: 0.15 }, outputs: { metal: 0.25 }, recipes: undefined },
  steelworker: { inputs: { metal: 0.24, coal: 0.3 }, outputs: { steel: 0.22 }, recipes: undefined },
  refiner: { inputs: { oil: 0.5 }, outputs: { fuel: 0.3, plastic: 0.2 }, recipes: undefined },
  engineer: { inputs: { metal: 0.08, plastic: 0.08 }, outputs: { chips: 0.15 }, recipes: undefined },
};
export function classicJobs(list: Job[]): Job[] {
  if (!CLASSIC) return list;
  // 2026-12-07 restart #4: one person gathers fallen sticks and loose stones, one trip per click
  if (EMPTY) return list.filter((j) => j.id === "gatherer").map((j) => ({ ...j, verb: "Gather sticks, stones and leaves", nodes: ["deadwood", "rock", "litter"], outputs: { sticks: 1, stones: 1, leaves: 1 }, finds: undefined }));
  return list.filter((j) => j.surface === "earth" && j.id in JOB_EDIT).map((j) => {
    const e = { ...j, ...JOB_EDIT[j.id] };
    if (e.inputs) e.inputs = amounts(e.inputs);
    if ("recipes" in e && !e.recipes) delete e.recipes;
    if ("finds" in e && !e.finds) delete e.finds;
    return e;
  });
}

const CLASSIC_BUILDINGS = new Set(["camp", "stockpile", "leanto", "campfire", "hut", "farm", "granary", "kiln", "house", "library", "furnace", "warehouse", "steelmill", "apartment", "refinery", "chipfab", "lab", "launchpad"]);
export function classicBuildings(list: Building[]): Building[] {
  if (!CLASSIC) return list;
  // the restart keeps only the camp: the spot on the map the first person starts from (not buildable, holds nothing)
  if (EMPTY) return list.filter((b) => b.id === "camp" || b.id === "campfire" || b.id === "leanto" || b.id === "hut").map((b) => b.id === "leanto" || b.id === "hut"
    // restart #7: shelter, built by whoever is free near the fire
    ? ({ ...b, requires: undefined, needsBuilding: undefined, cost: { ...SHELTER[b.id].cost }, housing: SHELTER[b.id].sleeps, max: undefined, description: b.id === "leanto" ? "A ridge pole on two forked sticks, branches leaned against it and leaf litter piled on. Sleeps 2, about 4 °C warmer and dry. About 3 hours to build, close to the fire." : "A dome of bent poles thatched with brush, its base held down with stones. Sleeps 4, about 8 °C warmer and dry. About 12 hours of work; several people can build together." })
    : b.id === "camp"
    ? ({ ...b, name: "Starting spot", description: "Where the first person starts, and where the sticks and stones are piled.", cost: {} })
    // restart #6: the first thing people make, a ring of stones and a stack of kindling by the pile, lit with a hand drill
    : ({ ...b, requires: undefined, workBoost: undefined, capacity: 0, cost: { ...FIRE_COST }, max: 1, description: "A ring of stones and kindling by the pile, lit with a hand drill. It burns about 4 sticks an hour; its light lets people gather close by after dark, and sleeping by it keeps the night's cold out." }));
  return list.filter((b) => CLASSIC_BUILDINGS.has(b.id)).map((b) => ({ ...b, cost: amounts(b.cost) }));
}

export function classicMissions(list: MissionDef[]): MissionDef[] {
  if (!CLASSIC) return list;
  if (EMPTY) return [];
  const keep: Record<string, Partial<MissionDef>> = {
    sounding: {},
    mars_probe: { requires: "rocketry" },
    mars_colony: { after: ["mars_probe"], cost: { food: 220 }, description: "A habitat, a lander and supplies for the first settlers. Their landing on Mars ends the game." },
  };
  return list.filter((m) => m.id in keep).map((m) => ({ ...m, ...keep[m.id] }));
}

const DROP_PARTS = new Set(["cryo_tank", "cryo_engine", "ion_engine"]);
export function classicParts(list: Part[]): Part[] {
  if (!CLASSIC) return list;
  if (EMPTY) return [];
  return list.filter((p) => !DROP_PARTS.has(p.id)).map((p) => ({ ...p, requires: p.id === "habitat" ? "life_support" : "rocketry", cost: amounts(p.cost) }));
}
