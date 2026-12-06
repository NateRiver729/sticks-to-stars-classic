// v0.102: orbital decay. The thin top of the atmosphere still drags on a satellite in low orbit, and it slowly spirals
// down until it burns up. How long it lasts depends steeply on height: weeks at 300 km, a year or two at 400 (the
// space station has to be boosted every few months), decades at 600, a century or more at 800. The Sun's 11-year
// cycle heats and puffs up the upper atmosphere: at solar maximum the air at 500 km is several times denser than
// at minimum, and satellites come down far faster (Skylab fell early in 1979 because solar maximum came early).
// Lifetimes for a typical small satellite (ballistic coefficient about 100 kg/m²) from the ESA/NASA re-entry
// prediction tables (King-Hele, Satellite Orbits in an Atmosphere, 1987); density swing from the NRLMSISE-00 model.

/** years a typical satellite stays up from height h km, averaged over a solar cycle */
export function orbitLife(h: number) {
  return Math.pow(10, -1 + (h - 300) * 0.01 - Math.max(0, h - 400) * 0.0045);
}
/** years in a solar cycle */
export const SOLAR_CYCLE = 11;
/** how much faster than average the upper air drags at this point of the solar cycle (about 3× at maximum, 1/3 at minimum) */
export function solarDrag(year: number) { return Math.exp(1.1 * Math.sin((2 * Math.PI * year) / SOLAR_CYCLE)); }
export const solarPhase = (year: number) => { const s = Math.sin((2 * Math.PI * year) / SOLAR_CYCLE); return s > 0.6 ? "solar maximum" : s < -0.6 ? "solar minimum" : s > 0 ? "a rising Sun" : "a quiet Sun"; };
/** the height the colony's rockets can put a satellite at, km */
export function launchAlt(has: (t: string) => boolean) {
  return has("turbopumps") && has("inertial_guidance") ? 900 : has("staging") ? 700 : 500;
}
/** station keeping: small thrusters raise the orbit again as it sags, until the propellant runs out */
export const KEEPING = 4;
/** v0.262: kg of hydrazine a satellite carries for its thrusters (station keeping needs it) */
export const HYDRAZINE_PER_SAT = 40;
/** height a satellite is at now, km, from the life it has left (the inverse of orbitLife, near enough) */
export function altOf(lifeYears: number) {
  let lo = 150, hi = 1200;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (orbitLife(m) < lifeYears) lo = m; else hi = m; }
  return Math.round((lo + hi) / 2);
}
