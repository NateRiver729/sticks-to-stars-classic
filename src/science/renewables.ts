// v0.112: wind turbines and solar farms. A modern turbine is a windmill turned into a generator: three slim fibreglass
// blades upwind of the tower on an induction generator tied to the grid (Johannes Juul's Gedser turbine, Denmark,
// 1957; the Danish 600 kW machines of the 1990s, 44 m across on a 45–50 m tower). It starts turning at about 3.5 m/s,
// gives its full rating from about 13 m/s and feathers its blades and stops above 25 m/s. Wind grows with height
// (the one-seventh power law), so a hub at 50 m sees about a quarter more than the 10 m weather mast.
// A solar farm: crystalline silicon panels, 15% efficient in the 1990s, about 40% of the ground covered so the rows
// don't shade each other: some 0.6 MW peak a hectare, falling with the Sun's height and to a quarter under cloud.
// Capacity factors come out like the real ones: wind 20–40% where it blows, solar 10–25% by latitude and cloud
// (IRENA Renewable Power Generation Costs, 2022).

export const TURBINE_WIND = {
  /** rotor diameter, m, and the swept area */
  d: 44, area: Math.PI * 22 * 22,
  /** share of the wind's power the rotor catches (Betz's limit is 59%) */
  cp: 0.42,
  rated: 600, cutIn: 3.5, cutOut: 25,
  /** hub height against the 10 m weather mast, by the one-seventh power law */
  shear: Math.pow(50 / 10, 1 / 7),
};
/** kW a turbine gives in wind v (m/s at the hub), with air density rho */
export function turbineKW(v: number, rho = 1.225) {
  const t = TURBINE_WIND;
  if (v < t.cutIn || v > t.cutOut) return 0;
  return Math.min(t.rated, (0.5 * rho * t.area * v ** 3 * t.cp) / 1000);
}
/** a solar farm's peak output, kW: a hectare at 1,000 W/m², 15% efficient, 40% covered */
export const SOLAR_PEAK = 10000 * 1 * 0.15 * 0.4;
/** share of peak sunlight reaching the panels in this weather */
export const CLOUD: Record<string, number> = { clear: 1, cloudy: 0.3, fog: 0.25, rain: 0.15, storm: 0.1, snow: 0.1 };
/** sine of the Sun's height above the horizon at a latitude, day of the year and time of day (solar time) */
export function sunSine(lat: number, doy: number, timeOfDay: number) {
  const r = Math.PI / 180, dec = -23.44 * r * Math.cos((2 * Math.PI * (doy + 10)) / 365), h = 2 * Math.PI * (timeOfDay - 0.5);
  return Math.sin(lat * r) * Math.sin(dec) + Math.cos(lat * r) * Math.cos(dec) * Math.cos(h);
}
/** share of the 1,000 W/m² test sunlight on panels tilted to the south at this Sun height, in a clear sky: more air to
 *  cross when the Sun is low (Meinel's air-mass formula), and the tilt catching a low Sun better than flat ground would */
export function clearSky(sine: number) {
  if (sine <= 0.01) return 0;
  const am = 1 / sine, direct = 1.353 * Math.pow(0.7, Math.pow(am, 0.678));
  return Math.min(1, direct * (0.55 + 0.45 * Math.sqrt(sine)) / 0.95 + 0.1 * sine);
}
/** the performance ratio: heat, dust, wiring and inverter losses take about a fifth (IEC 61724) */
export const PERF_RATIO = 0.8;
/** kW from a solar farm with the Sun this high (sine of its height) and this weather */
export function solarKW(sine: number, weather: string) { return SOLAR_PEAK * PERF_RATIO * clearSky(sine) * (CLOUD[weather] ?? 0.5); }
