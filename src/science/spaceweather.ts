// v0.114: solar storms. The Sun throws off flares and clouds of magnetised plasma (coronal mass ejections); when one
// hits the Earth's magnetic field a day or two later it rings it like a bell. NOAA's scale: a severe storm (G4) comes
// about 100 days in an 11-year cycle, an extreme one (G5) about 4, nearly all near solar maximum. The aurora spreads
// toward the equator: down to about 45° of latitude in a G4, 35° or lower in a G5 (the Carrington event of 1859 was
// seen in Cuba). Long wires pick up induced currents: telegraph lines sparked in 1859, and on 13 March 1989 a G5
// tripped Hydro-Québec's grid in 92 seconds, leaving six million people dark for nine hours. Satellites are hit by
// charged particles (Telstar 1 died of radiation in 1963; Anik E1 and E2 failed in a 1994 storm), and astronauts
// shelter in the most shielded part of the station during a solar particle event. Space weather forecasting from
// spacecraft upstream (SOHO, 1995; ACE, 1997) gives 30 to 60 minutes' warning: grids shed load, satellites go to safe mode.

/** severe (G4 or worse) storms a day on average over a solar cycle, and the share of them that are extreme */
export const STORM_RATE = 100 / (11 * 365), EXTREME_SHARE = 0.04;
/** how active the Sun is at this point in its 11-year cycle, against the cycle's average */
export function activity(year: number) { return Math.max(0.1, 1 + 0.9 * Math.sin((2 * Math.PI * year) / 11)); }
/** the storm today from two dice, 0 none, 4 severe, 5 extreme */
export function stormLevel(roll: number, kind: number, year: number) {
  if (roll >= STORM_RATE * activity(year)) return 0;
  return kind < EXTREME_SHARE ? 5 : 4;
}
/** lowest latitude the aurora is seen at in a storm this strong */
export const auroraLat = (g: number) => (g >= 5 ? 33 : g >= 4 ? 45 : 60);
/** chance that a storm trips a long-distance grid at this latitude, and with forecasting to shed load in time */
export function gridTrip(g: number, lat: number, forecast: boolean) {
  const a = Math.abs(lat);
  const p = g >= 5 ? (a >= 40 ? 0.5 : 0.15) : g >= 4 && a >= 50 ? 0.15 : 0;
  return p * (forecast ? 0.2 : 1);
}
/** chance each satellite is lost, without and with warning to put it in safe mode */
export const satLoss = (g: number, forecast: boolean) => (g >= 5 ? 0.06 : 0.01) * (forecast ? 0.4 : 1);
/** hours a station crew spends in the shelter, doing no science */
export const SHELTER_H = 8;
/** how long a grid takes to bring back after a storm trips it, minutes (Québec 1989: nine hours) */
export const STORM_BLACKOUT = 9 * 60;
