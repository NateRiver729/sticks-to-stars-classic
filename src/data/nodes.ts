import type { NodeKind } from "./types";
import { EMPTY } from "../core/mode";

export const NODE_KINDS: NodeKind[] = [
  // 2026-12-07 restart #4: fallen wood builds back over a year or two (see world/gather.ts), not in hours
  { id: "deadwood", name: "Fallen branches", surface: "earth", gives: "sticks", amount: 30, regrow: EMPTY ? 40 / (365 * 1440) : 0.03 },
  // 2026-12-09 restart #7: dry leaf litter on the woodland floor, for thatching shelters. Broadleaf and conifer woods
  // drop some 3-5 t of leaves and needles a hectare a year (Bray & Gorham, "Litter production in forests of the world",
  // 1964): about 200 armful-tenths a year on the patch one spot stands for. Per game minute.
  { id: "litter", name: "Leaf litter", surface: "earth", gives: "leaves", amount: 60, regrow: 200 / (365 * 1440) },
  { id: "rock", name: EMPTY ? "Loose stones" : "Loose rocks", surface: "earth", gives: "stones", amount: 60 },
  { id: "grass", name: "Tall grass", surface: "earth", gives: "fiber", amount: 24, regrow: 0.04 },
  { id: "berry", name: "Berry bush", surface: "earth", gives: "food", amount: 40, regrow: 0.08 },
  { id: "nut", name: "Nut trees", surface: "earth", gives: "nuts", amount: 30, regrow: 0.02 },
  // v0.196: roots and tubers (bulrush, wild parsnip, pignut), dug with a stick: full of starch in autumn and winter when the berries are gone
  { id: "roots", name: "Wild roots", surface: "earth", gives: "food", requires: "digging_sticks", amount: 50, regrow: 0.03 },
  { id: "hive", name: "Wild bees' nest", surface: "earth", gives: "honey", requires: "honey_hunting", amount: 10, regrow: 0.004 },
  { id: "tree", name: "Tree", surface: "earth", gives: "wood", requires: "stone_tools", amount: 60, regrow: 0.06 },
  { id: "clay", name: "Clay bank", surface: "earth", gives: "clay", requires: "pottery", amount: 300, regrow: 0.01 },
  { id: "ore", name: "Iron ore outcrop", surface: "earth", gives: "ore", requires: "mining", amount: 3000 },
  { id: "coal", name: "Coal seam", surface: "earth", gives: "coal", requires: "coal", revealedBy: "coal", amount: 3000 },
  { id: "pitchblende", name: "Pitchblende vein", surface: "earth", gives: "uraniumore", requires: "radioactivity", amount: 2500 },
  { id: "oil", name: "Oil seep", surface: "earth", gives: "oil", requires: "oil_drilling", revealedBy: "oil_drilling", amount: 40000 },
  { id: "coppervein", name: "Copper outcrop", surface: "earth", gives: "copperore", requires: "mining", amount: 1500 },
  { id: "galena", name: "Lead vein", surface: "earth", gives: "leadore", requires: "mining", amount: 1000 },
  { id: "tinlode", name: "Tin lode", surface: "earth", gives: "tinore", requires: "mining", amount: 800 },
  { id: "placer", name: "River gravel", surface: "earth", gives: "tinore", requires: "panning", amount: 160, regrow: 0.004 },
  // v0.38: the Stone Age's own larder and quarry
  { id: "game", name: "Game trail", surface: "earth", gives: "food", requires: "spears", amount: 60, regrow: 0.025 },
  { id: "fish", name: "Fishing spot", surface: "earth", gives: "food", requires: "fishing", amount: 80, regrow: 0.05 },
  { id: "flint", name: "Flint nodules", surface: "earth", gives: "stones", amount: 90 },
  // v0.57: rare finds out in the unknown
  { id: "obsidian", name: "Obsidian flow", surface: "earth", gives: "stones", amount: 70 },
  { id: "saltlick", name: "Salt lick", surface: "earth", gives: "salt", amount: 40, regrow: 0.004 },
  { id: "meteorite", name: "Fallen star", surface: "earth", gives: "metal", amount: 18 },
  { id: "regolith", name: "Regolith drift", surface: "moon", gives: "regolith", amount: 1500 },
  { id: "ilmenite", name: "Ilmenite boulder", surface: "moon", gives: "ore", amount: 500 },
  { id: "ice", name: "Shadowed ice", surface: "moon", gives: "ice", requires: "ice_mining", amount: 1200 },
  { id: "helium3", name: "Helium-3 field", surface: "moon", gives: "helium3", requires: "helium3", revealedBy: "helium3", amount: 800 },
];

export const NODE_KIND = Object.fromEntries(NODE_KINDS.map((n) => [n.id, n])) as Record<NodeKind["id"], NodeKind>;
