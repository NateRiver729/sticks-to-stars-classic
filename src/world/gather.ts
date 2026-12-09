// 2026-12-07 restart, plan item #4: one person gathers sticks and stones on the real Earth, one trip per click.
// Real numbers: a person carries an armful of dry fallen sticks (about 8 kg, some 20 sticks of 0.4 kg) or two
// or three hand-sized stones (about 2 kg each). They walk at a forager's pace, 3.6 km/h on the flat, scaled by
// Tobler's hiking function for the slope, slower through woodland, scrub, sand and snow.
import { Tile } from "./map";

/** sticks in one armful, stones in one trip */
export const LOAD_OF: Record<string, number> = { deadwood: 20, rock: 3, litter: 10 };
/** restart #7: one "leaves" is about half a kilo of dry leaf litter; an armful scraped together is about 5 kg */
export const LEAF_KG = 0.5;
/** game minutes to pick up one load, searching the ground round the spot: about a quarter hour for an 8 kg
 *  armful of dry wood in good woodland (roughly 30 kg an hour by hand), less for a few stones */
export const PICK_MIN: Record<string, number> = { deadwood: 15, rock: 10, litter: 12 };
/** what lies at one spot when nobody has been there: sticks of fallen wood, loose stones */
export const SPOT_STOCK: Record<string, [number, number]> = { deadwood: [60, 120], rock: [6, 15], litter: [40, 100] };
/** Fallen wood builds back from branches the wind brings down: coarse woody debris falls at roughly 1-2 t a
 *  hectare a year in temperate woodland, about 40 sticks a year on the patch one spot stands for. Per game minute. */
export const DEADWOOD_REGROW = 40 / (365 * 1440);
/** metres in a tile */
export const TILE_M = 10;

/** Tobler's hiking function: walking speed in km/h for a slope (rise over run, + uphill) */
export const tobler = (slope: number) => 6 * Math.exp(-3.5 * Math.abs(slope + 0.05));
/** km/h -> tiles a game minute (one simulated second is one game minute) */
export const kmhToTiles = (kmh: number) => (kmh * 1000) / 60 / TILE_M;
/** Walking on flat open ground, tiles a game minute. Tobler's 5 km/h is a brisk hike on a path; someone
 *  foraging through rough country, looking at the ground, goes nearer 3.6 km/h (Z found 5 too quick). -> 6 */
export const FORAGE_KMH = 3.6;
export const FLAT_TILES = kmhToTiles(FORAGE_KMH);
/** how much harder a tile is to cross than open grass (1 = grass) */
export function groundDrag(tile: number, snow: boolean) {
  const t = tile === Tile.Forest ? 1.35 : tile === Tile.Hill ? 1.25 : tile === Tile.Sand ? 1.2 : 1;
  return t * (snow ? 1.5 : 1);
}

/** 2026-12-08 restart #5 (v0.0.5): everything people do earns experience (Z: "all things your characters can do
 *  get a certain amount of XP"), and each level needs half as much again as the one before */
export const XP = { pickSticks: 10, pickStones: 8, home: 10, per100m: 1, perHectareSeen: 1, layFire: 20, drillTry: 5, fireLit: 25, feedStick: 1, pickLeaves: 6, buildHour: 10, builtLeanto: 30, builtHut: 80, roofNight: 3 };
export const XP_FIRST = 800, XP_GROWTH = 1.8;
export const xpToNext = (level: number) => Math.round(XP_FIRST * Math.pow(XP_GROWTH, level - 1));
