// v0.123: wind and rain. What chills a body outdoors is not the air temperature alone. Wind strips away the thin
// layer of warm air next to the skin: the wind chill index (Environment Canada and the US National Weather Service,
// 2001, from Osczevski and Bluestein's model of a face walking into the wind) turns 0 °C in a 50 km/h gale into
// what still air at −8 °C feels like. Wet clothing is worse: water conducts heat about 25 times better than air, so
// soaked furs, skins or cloth keep only a fraction of their warmth (wool keeps the most). Hunter-gatherers dried out
// by the fire, and wore rain capes: Ötzi, the man found in the Alps ice (about 3300 BC), had a cape of woven grass.

/** felt air temperature, °C, for air at t °C in a wind of v m/s at 10 m (the 2001 wind chill index) */
export function windChill(t: number, v: number) {
  const k = v * 3.6;
  if (t > 10 || k < 4.8) return t;
  const p = Math.pow(k, 0.16);
  return Math.min(t, 13.12 + 0.6215 * t - 11.37 * p + 0.3965 * t * p);
}
/** hours outdoors to be soaked through in each kind of weather (0: it doesn't wet you) */
export const SOAK_H: Record<string, number> = { rain: 1, storm: 0.5, snow: 2.5 };
/** hours to dry by a fire, under a roof, and out in dry air */
export const DRY_FIRE_H = 1, DRY_ROOF_H = 3, DRY_OPEN_H = 5;
/** share of the clothes' warmth lost when soaked through */
export const WET_LOSS = 0.6;
/** how much a grass or bark rain cape slows the soaking */
export const CAPE = 0.35;
/** how wet someone gets over dt minutes (0 dry … 1 soaked), from how wet they are now */
export function wetten(wet: number, dt: number, weather: string, outdoors: boolean, byFire: boolean, roof: boolean, cape: boolean) {
  const soak = outdoors && !roof ? SOAK_H[weather] : 0;
  if (soak) return Math.min(1, wet + (dt / 60 / soak) * (cape ? CAPE : 1));
  const dry = byFire ? DRY_FIRE_H : roof ? DRY_ROOF_H : DRY_OPEN_H;
  return Math.max(0, wet - dt / 60 / dry);
}
