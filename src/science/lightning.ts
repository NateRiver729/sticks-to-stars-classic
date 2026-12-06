// v0.96: lightning. How often a building is struck is the ground flash density of the place (flashes per km² per
// year) times the ground the building "collects" strikes from: a tall thing draws lightning from a circle three
// times its own height around it (IEC 62305-2, the international standard for lightning risk). Flash densities
// are rounded from the NASA LIS/OTD satellite climatology (Cecil, Buechler and Blakeslee, Atmospheric Research,
// 2014) with about a quarter of all flashes reaching the ground; the Amazon, the Kenyan highlands and the Great
// Plains are among the stormiest places on Earth, the Nile valley and the Siberian north almost never hear thunder.
// Franklin's pointed iron rod (Philadelphia, 1752) gives the bolt an easy path to earth through a thick
// conductor, so the roof is spared; before it, church steeples and powder magazines burned every few years.

/** cloud-to-ground flashes per km² per year at each starting place */
export const FLASH_DENSITY: Record<string, number> = {
  amazon: 8, plains: 6, rift: 5, andes: 3, kyoto: 2, aegean: 1.5, outback: 1.5, thames: 0.6, taiga: 0.4, nile: 0.1,
};
/** thunderstorm days a year: IEC 62305 gives Ng ≈ 0.1 Td */
export const thunderDays = (ng: number) => Math.max(2, ng * 10);
/** hours of thunder in a thunderstorm day */
export const THUNDER_HOURS = 2;
/** IEC 62305-2 collection area of an isolated building L × W × H metres, m²: the footprint plus a band three
 *  heights wide all round */
export function collectionArea(L: number, W: number, H: number) {
  return L * W + 6 * H * (L + W) + Math.PI * 9 * H * H;
}
/** expected strikes a year on a building with collection area A m² where the flash density is ng */
export const strikesPerYear = (ng: number, area: number) => ng * area * 1e-6;
/** typical roof height of each kind of structure, m; chimneys and towers use their own height */
export const ROOF_H: Record<string, number> = { timber: 5, stone: 7, brick: 9, steel: 15 };
/** damage a strike does to an unprotected building, as a share of its life: a thatched or timber roof catches
 *  fire, masonry cracks where the current jumps through damp mortar, a steel frame carries it to earth unharmed */
export const STRIKE_HARM: Record<string, number> = { timber: 0.55, stone: 0.12, brick: 0.15, steel: 0 };
