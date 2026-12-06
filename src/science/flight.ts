// v0.104: flight, first steps. A balloon floats because the air inside it is lighter than the air it pushes aside:
// lift per cubic metre is the difference in density. Air at 15 °C weighs 1.225 kg/m³; heated to 100 °C it weighs
// 0.946, so each cubic metre of hot air lifts 0.28 kg, and the Montgolfiers' 2,200 m³ balloon (Paris, 21 November
// 1783) lifted its own linen, paper and wicker and two men. Hydrogen weighs 0.085 kg/m³ and lifts 1.1 kg a cubic
// metre: Charles and Robert flew a smaller silk balloon of it the same fortnight, rose to 550 m and stayed up two
// hours. From aloft the whole country lies open like a map. Aircraft (the Wrights, 1903) carried cameras from the
// 1910s, and by the 1920s geologists traced outcrops, faults and old workings on aerial photographs.

/** density of air at temperature t °C and sea-level pressure, kg/m³ (ideal gas) */
export const airDensity = (tC: number) => 101325 / (287.05 * (tC + 273.15));
/** density of hydrogen at t °C, kg/m³ */
export const h2Density = (tC: number) => 101325 / (4124 * (tC + 273.15));
/** kilos a balloon of V m³ lifts (gross, before its own weight) */
export function liftKg(V: number, airC: number, gas: "hot" | "hydrogen", innerC = 100) {
  return V * (airDensity(airC) - (gas === "hot" ? airDensity(innerC) : h2Density(airC)));
}
/** a balloon's envelope, m³, and what the envelope, basket and rigging weigh, kg */
export const BALLOON = { hot: { V: 2200, kg: 420, heightM: 120 }, hydrogen: { V: 380, kg: 160, heightM: 400 } };
/** tiles seen from aloft on a clear day: more the higher it goes (tethered ascents, not free flight) */
export const SIGHT_TILES = { hot: 55, hydrogen: 95 };
/** worker-minutes to fill, ascend, look and draw the map, and come down */
export const ASCENT_MIN = 240;
/** survey squares an aerial photography flight maps for outcrops */
export const PHOTO_CELLS = 5;
