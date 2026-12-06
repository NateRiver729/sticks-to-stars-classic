// v0.105: uranium and fission. Pitchblende (uraninite, UO2) is mined, crushed and leached with sulfuric acid into
// yellowcake (U3O8, 85% uranium). Natural uranium is only 0.711% fissile U-235; a power reactor's fuel needs 3–5%,
// so the rest is sorted out by mass, a few parts in a thousand at each of thousands of stages. The work is measured in
// separative work units: SWU = P·V(xp) + T·V(xt) − F·V(xf), with V(x) = (2x − 1)·ln(x / (1 − x)). Gaseous diffusion
// (Oak Ridge K-25, 1945) spent about 2,400 kWh a SWU; centrifuges spend about 50. A kilo of 4% fuel takes about 8 kg
// of natural uranium and 6 SWU. In the reactor it gives about 45 thermal megawatt-days before it is spent (burnup
// 45 GWd/t), a third of it as electricity: some 360,000 kWh, what 120 tonnes of coal would give. The spent fuel comes
// out as hot and radioactive as it went in cold: kept under water for years, then in casks for millennia.
// BORAX-III, a 2,000 kW boiling-water reactor, lit the town of Arco, Idaho, on 17 July 1955.
// Figures: World Nuclear Association, "Uranium Enrichment" and "Nuclear Fuel Cycle" (2023); Benedict, Pigford and
// Levi, Nuclear Chemical Engineering (1981).

export const U235_NATURAL = 0.00711;
export const TAILS = 0.0025;
export const PRODUCT = 0.04;
/** share of uranium in yellowcake (U3O8) by mass */
export const U_IN_U3O8 = 0.848;
/** value function of separative work */
export const V = (x: number) => (2 * x - 1) * Math.log(x / (1 - x));
/** kg of natural uranium feed for a kg of product at xp, tails at xt */
export const feedPerKg = (xp = PRODUCT, xf = U235_NATURAL, xt = TAILS) => (xp - xt) / (xf - xt);
/** separative work units for a kg of product */
export function swuPerKg(xp = PRODUCT, xf = U235_NATURAL, xt = TAILS) {
  const F = feedPerKg(xp, xf, xt), T = F - 1;
  return V(xp) + T * V(xt) - F * V(xf);
}
/** kWh a SWU: gaseous diffusion and centrifuges */
export const SWU_KWH = { diffusion: 2400, centrifuge: 50 };
/** electricity from a kg of fuel: 45 GWd(th)/t at a third efficiency, kWh */
export const KWH_PER_KG = (45e9 * 24) / 1000 / 1000 * 0.33;
/** the reactor's output, kW (BORAX-III) */
export const PLANT_KW = 2000;
/** ore as mined: about half a percent U3O8 (pitchblende veins richer, sandstone ores poorer) */
export const ORE_U3O8 = 0.005;
