// v0.74: how often the ground shakes hard enough to damage buildings (Modified Mercalli intensity VII or more)
// at each starting place, per year. Rounded from the GEM Global Seismic Hazard Map (2019) and USGS
// hazard models: Kyoto and Cusco sit on some of the most active plate boundaries on Earth, the Aegean
// on the Hellenic arc, Nairobi on the edge of the East African Rift; London, Kansas City and Manaus barely shake.
export const QUAKE_PER_YEAR: Record<string, number> = {
  kyoto: 0.03, andes: 0.035, aegean: 0.025, rift: 0.01, nile: 0.003, taiga: 0.002, outback: 0.002, plains: 0.001, amazon: 0.0005, thames: 0.0005,
};
/** how badly each kind of structure suffers in strong shaking: unreinforced masonry worst, timber and steel frames flex */
export const QUAKE_FRAGILITY: Record<string, number> = { stone: 0.6, brick: 0.45, timber: 0.12, steel: 0.05 };

/** v0.75: wildfires big enough to see from camp, per year, in the dry season. Fire-adapted grass and
 *  scrub (Outback, Plains, Mediterranean, savanna, summer taiga) burn often; rainforest, the desert
 *  river strip and wet Atlantic and Japanese woods rarely (Giglio et al., MODIS burned area, 2018). */
export const FIRE_PER_YEAR: Record<string, number> = {
  outback: 2, plains: 1.2, aegean: 1, rift: 1, taiga: 0.8, andes: 0.3, kyoto: 0.1, thames: 0.1, amazon: 0.05, nile: 0.05,
};
