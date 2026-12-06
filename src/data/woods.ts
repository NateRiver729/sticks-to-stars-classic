// v0.89: the wood of each tree. Hard, dense wood is slow to fell with an axe but burns long; durable heartwood
// lasts decades in the weather where birch rots in a few years. Values are typical published figures for the
// species named: density at 12% moisture and Janka side hardness from The Wood Database (wood-database.com);
// natural durability classes of heartwood from EN 350 (1 very durable … 5 not durable); heat of dry wood from
// Telmo and Lousada (Biomass and Bioenergy, 2011): resinous softwoods carry a little more energy per kilo than
// hardwoods. The rainforest and gum figures are for typical species of the place (a mix of hardwoods such as
// cumaru and andiroba; river red gum), not one tree.
import { treesOf } from "./fauna";

export interface Wood { id: string; name: string; latin: string; density: number; janka: number; durability: 1 | 2 | 3 | 4 | 5; mj: number; note: string; /** v0.93: grows again from the cut stump (most broadleaves do; pines, larch, cypress and palms die) */ coppices: boolean }
export const WOODS: Record<string, Wood> = {
  oak: { id: "oak", name: "Oak", latin: "Quercus robur", density: 675, janka: 4980, durability: 2, mj: 19.0, note: "Heart of oak: ships, frames and barrels. The tannin in it fights rot.", coppices: true },
  pine: { id: "pine", name: "Scots pine", latin: "Pinus sylvestris", density: 550, janka: 2400, durability: 4, mj: 20.2, note: "Straight, light and resinous: easy to fell and split, quick to light, but it rots in the wet.", coppices: false },
  birch: { id: "birch", name: "Silver birch", latin: "Betula pendula", density: 640, janka: 5380, durability: 5, mj: 19.0, note: "Burns hot even half-dry, and its bark lights in the rain, but the wood rots within a few years outdoors.", coppices: true },
  olive: { id: "olive", name: "Olive", latin: "Olea europaea", density: 990, janka: 12010, durability: 2, mj: 19.5, note: "Dense, hard and twisted: hard work for the axe, superb firewood, beautiful in small pieces.", coppices: true },
  cypress: { id: "cypress", name: "Cypress", latin: "Cupressus sempervirens", density: 535, janka: 3300, durability: 2, mj: 20.0, note: "Fragrant and nearly rot-proof: doors, chests and temple beams that last for centuries.", coppices: false },
  palm: { id: "palm", name: "Date palm", latin: "Phoenix dactylifera", density: 450, janka: 2000, durability: 4, mj: 17.5, note: "Not true wood but a bundle of fibres: trunks for roof beams and fronds for thatch; poor fuel.", coppices: false },
  acacia: { id: "acacia", name: "Umbrella thorn", latin: "Vachellia tortilis", density: 850, janka: 8000, durability: 2, mj: 19.5, note: "Hard, heavy and thorny: slow to cut, but makes long-burning firewood and excellent charcoal.", coppices: true },
  jungle: { id: "jungle", name: "Rainforest hardwoods", latin: "Dipteryx, Carapa and others", density: 750, janka: 7000, durability: 2, mj: 19.5, note: "Giants of many kinds: some so hard they blunt an iron axe, all slow to dry in the damp.", coppices: true },
  eucalyptus: { id: "eucalyptus", name: "River red gum", latin: "Eucalyptus camaldulensis", density: 900, janka: 7000, durability: 2, mj: 19.6, note: "Heavy, interlocked and termite-proof: railway sleepers and fence posts; its oil makes the bush burn fiercely.", coppices: true },
  larch: { id: "larch", name: "Siberian larch", latin: "Larix sibirica", density: 640, janka: 3300, durability: 3, mj: 19.8, note: "The most durable conifer of the north: log houses, piles and boat planks.", coppices: false },
};
/** hardness the stone-and-iron axe pace is set at, N */
export const JANKA_REF = 4000;
/** density the reference pace is set at, kg/m³ */
export const DENSITY_REF = 650;
/** kilos of wood an axe brings down per hour, against the reference: it cuts volume more slowly in harder
 *  wood, but each cubic metre of dense wood weighs more */
export const chopRate = (w: Wood) => (w.density / DENSITY_REF) * Math.pow(JANKA_REF / w.janka, 0.35);
/** how fast timber buildings rot, by durability class */
export const ROT = [1, 0.6, 0.8, 1, 1.25, 1.5];
/** heat of a kilo of the reference firewood mix, MJ (dry basis) */
export const WOOD_REF_MJ = 19.3;

/** the kind of tree at a tile, from the place's forest mix (a steady hash: the same map, the same trees) */
export function treeKindAt(x: number, y: number, loc?: string) {
  let h = Math.imul(x ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(y + 0x165667b1, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  const r = (h >>> 0) / 4294967296, mix = treesOf(loc);
  return (mix.find(([, p]) => r < p) ?? mix[mix.length - 1])[0];
}
/** the woods of a place with their shares of the forest */
export function woodsOf(loc?: string): [Wood, number][] {
  const mix = treesOf(loc);
  return mix.map(([k, p], i) => [WOODS[k], p - (i ? mix[i - 1][1] : 0)] as [Wood, number]).filter(([w, s]) => w && s > 0);
}
/** the forest's average felling pace: the job's pace is set by the local woods, so this is what a tree is
 *  measured against */
export function localChop(loc?: string) { return woodsOf(loc).reduce((a, [w, s]) => a + chopRate(w) * s, 0); }
/** how fast local timber rots, the forest mix's average */
export function localRot(loc?: string) { return woodsOf(loc).reduce((a, [w, s]) => a + ROT[w.durability] * s, 0); }

// v0.93: coppicing. Broadleaved trees cut near the ground send up a ring of straight shoots from the stump (the
// "stool"), which grow far faster than a seedling because the roots are already there: hazel and ash rods 2 m
// tall in a year, poles in 7–20. People managed woods this way from the Neolithic (the Sweet Track across the
// Somerset Levels, 3806 BC, is built of coppiced hazel, ash and oak; Rackham, Ancient Woodland, 1980) until coal
// replaced charcoal. A coppiced wood yields 4–8 oven-dry tonnes a hectare a year against 2–4 from high forest
// that is clear-felled and left to seed (Forestry Commission yield models). Conifers mostly do not resprout:
// cut, they die, and the wood comes back only from seed.
/** regrowth of a cut tree that coppices, once the woods are managed, against one regrowing from seed */
export const COPPICE_REGROW = 2.5;
