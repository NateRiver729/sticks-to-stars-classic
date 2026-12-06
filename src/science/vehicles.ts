// Vehicle physics: what a vehicle's engine, mass and wheels let it do on each surface.
// Road load F = Crr·m·g + ½·ρ·CdA·v² (level ground); top speed is where P·η_drive = F·v.
// Rolling resistance coefficients (Gillespie, Fundamentals of Vehicle Dynamics, 1992; Hay,
// Railroad Engineering, 1982): steel wheel on steel rail about 0.0015, a pneumatic tyre on asphalt
// or paving 0.012, on gravel 0.02, on firm earth 0.05, soft or muddy ground 0.1–0.3.
// Draught animals: a horse sustains about 750 W (one horsepower, Watt's own figure) at a walk of
// 1.1 m/s, an ox about 500 W at 0.8 m/s (Hunt, The Draught Animal, 1979).
// Speed limits from the law and the track: 12 mph on solid tyres (Motor Car Act 1903, heavy motor
// cars), about 40 km/h on light railways.

export const G = 9.81, RHO_AIR = 1.225;
/** a person's walking pace, m/s (5 km/h) */
export const WALK_MS = 1.39;
/** rolling resistance by surface for a wheel on the ground (road kind key) */
export const CRR: Record<string, number> = { none: 0.06, path: 0.045, gravel: 0.02, paved: 0.012, asphalt: 0.01, concrete: 0.011, trackway: 0.025, bridge_timber: 0.015, bridge_stone: 0.012, bridge_steel: 0.012, rail: 0.0015 };
/** soft mud multiplies rolling resistance by up to this on unmade ground */
export const MUD_CRR = 3;

/** level-ground road load, N */
export function roadLoad(massKg: number, crr: number, v: number, cdA = 4) { return crr * massKg * G + 0.5 * RHO_AIR * cdA * v * v; }
/** top speed, m/s, where the power at the wheels meets the road load (bisection) */
export function topSpeed(kW: number, massKg: number, crr: number, cdA = 4, driveEff = 0.85) {
  const P = kW * 1000 * driveEff;
  let lo = 0, hi = 100;
  for (let i = 0; i < 60; i++) { const v = (lo + hi) / 2; if (roadLoad(massKg, crr, v, cdA) * v > P) hi = v; else lo = v; }
  return lo;
}
/** the heaviest train a locomotive can start: adhesion μ on the driving wheels against rolling resistance */
export function maxTrainKg(adhesiveKg: number, mu: number, crr = CRR.rail) { return (adhesiveKg * mu) / crr; }
/** fuel burned to move this mass this far on this surface, kg */
export function fuelKg(massKg: number, crr: number, metres: number, engineEff: number, mj: number) {
  return (crr * massKg * G * metres) / (engineEff * mj * 1e6);
}
/** metres in a map tile (a building plot) */
export const TILE_M = 10;
