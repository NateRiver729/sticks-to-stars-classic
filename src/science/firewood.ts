// v0.98: seasoning firewood. A living tree is about half water by weight, and every kilo of water in a log has to be
// boiled off (2.44 MJ) before the wood itself burns, so green wood gives only about two-thirds the heat of the same
// log dried for a summer, and smoulders and smokes while it does. Split and stacked in the wind, wood dries toward
// the moisture of the air around it: about 12% in a desert, 15–18% in temperate places, 20% and more in the wet
// tropics. Fallen dead sticks have already dried on the ground. Figures: net calorific value against moisture
// (wet basis) from the Biomass Energy Centre's fuel tables (Forest Research, 2011); drying times from Kofman,
// "Drying and storing of wood fuel" (COFORD, 2010): six months to a year for split logs stacked outside, much less
// under a roof that keeps the rain off.

/** water in freshly felled wood, share of its weight (wet basis) */
export const GREEN_M = 0.45;
/** water in fallen dead sticks */
export const STICK_M = 0.18;
/** heat to evaporate a kilo of water, MJ */
export const LATENT_MJ = 2.44;
/** net heat from a kilo of wood holding share m of water, given its dry heating value */
export function netMJ(dryMJ: number, m: number) { return Math.max(0, dryMJ * (1 - m) - LATENT_MJ * m); }
/** heat of a kilo of wood at moisture m against air-dried wood at 20% (what the fuel tables quote) */
export function heatFactor(m: number, dryMJ = 19.3) { return netMJ(dryMJ, m) / netMJ(dryMJ, 0.2); }
/** where stacked wood ends up drying to, from how many days a month it rains here */
export function airDryM(wetDaysPerYear: number) { return Math.max(0.11, Math.min(0.22, 0.1 + wetDaysPerYear / 1500)); }
/** days for stacked split wood to lose about two-thirds of the water it has left to lose, in warm dry weather */
export const DRY_DAYS = 70;
/** a woodshed: keeps the rain off and lets the wind through, so wood dries this much faster and never wets again */
export const SHED_SPEED = 1.6;
/** below this the wood counts as seasoned */
export const SEASONED_M = 0.25;
export const moistureWord = (m: number) => (m >= 0.38 ? "green" : m >= SEASONED_M ? "part-seasoned" : m >= 0.17 ? "seasoned" : "bone dry");
/** v0.132: charcoal from seasoned wood. A kilo of green wood is nearly half water, which only boils off in the clamp;
 *  the charcoal comes from the dry wood alone, so seasoned logs give more charcoal per kilo (a quarter of the dry
 *  mass in an earth clamp: FAO, Simple technologies for charcoal making, 1987). Yield against green wood. */
export const charcoalDry = (m: number) => (1 - Math.min(GREEN_M, Math.max(0.1, m))) / (1 - GREEN_M);
