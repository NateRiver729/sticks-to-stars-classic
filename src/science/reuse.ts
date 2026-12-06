// v0.116: reusable boosters. Most of a rocket's cost is its first stage (engines, tanks and avionics: about 60% of a
// Falcon 9), and through 2015 every one fell into the sea. Landing it back on its tail with a relit engine, grid fins
// and legs (Falcon 9 flight 20, 21 December 2015) lets it fly again for perhaps a tenth of a new one's cost after
// inspection. The first attempts mostly crashed; by the late 2010s nearly every landing worked, and Block 5 boosters
// were rated for ten flights (some have flown more than twenty). The Space Shuttle's solid boosters were recovered
// from the sea from 1981, but refurbishing them cost almost as much as new ones.

/** share of a craft's hardware cost that is the first stage, and what a recovered one costs to make ready again */
export const STAGE_SHARE = 0.6, REFURB = 0.1;
/** a recovered booster's hardware cost multiplier on the next launch */
export const REUSE_COST = 1 - STAGE_SHARE + STAGE_SHARE * REFURB;
/** flights a booster is rated for */
export const BOOSTER_LIFE = 10;
/** chance a landing works, rising as the colony learns: about 55% at first, 97% after many */
export function landingChance(landings: number, attempts: number) {
  return 0.97 - 0.42 * Math.pow(0.82, landings + 0.5 * (attempts - landings));
}
