// Heat and fluids: why engines waste most of their fuel, how hard a pump must work to push water
// down a pipe, how much a heat exchanger can recover, and what pressure a tank or boiler will stand.
// - Carnot (1824): no engine between a hot and a cold reservoir beats η = 1 − Tc/Th.
// - Water's boiling point against pressure: the Antoine equation, constants for 99–374 °C
//   (A 8.14019, B 1810.94, C 244.485, mmHg and °C; NIST / Dean, Lange's Handbook, 15th ed.).
// - Pipe friction: Darcy–Weisbach, hf = f·(L/D)·v²/2g, with f = 64/Re when laminar and the
//   Swamee–Jain (1976) fit to the Colebrook equation when turbulent. Roughness from Moody (1944).
// - Heat exchangers: the effectiveness–NTU method for counterflow (Kays & London, Compact Heat
//   Exchangers, 1984).
// - Thin-walled vessels: hoop stress σ = p·D / 2t (Barlow's formula).

export const G = 9.81, RHO_WATER = 1000, MU_WATER = 1.0e-3, CP_WATER = 4.186, H_FG = 2257, ATM = 1.01325;

/** the best any heat engine can do between these temperatures, kelvin */
export function carnot(thK: number, tcK: number) { return thK <= tcK ? 0 : 1 - tcK / thK; }
/** water's vapour pressure at this temperature, bar */
export function satP(c: number) { return (Math.pow(10, 8.14019 - 1810.94 / (244.485 + c)) * ATM) / 760; }
/** the temperature water boils at under this pressure, °C (so the temperature of the steam in a boiler) */
export function satT(bar: number) { return 1810.94 / (8.14019 - Math.log10((bar * 760) / ATM)) - 244.485; }

export function reynolds(v: number, d: number) { return (RHO_WATER * v * d) / MU_WATER; }
/** Darcy friction factor for a pipe of diameter d and wall roughness eps (both m) */
export function friction(re: number, eps: number, d: number) {
  if (re < 1) return 64;
  if (re < 2300) return 64 / re;
  return 0.25 / Math.pow(Math.log10(eps / (3.7 * d) + 5.74 / Math.pow(re, 0.9)), 2);
}
/** head lost to friction pushing q m³/s along l metres of pipe, metres of water */
export function headLoss(q: number, l: number, d: number, eps: number) {
  const v = q / ((Math.PI * d * d) / 4);
  return friction(reynolds(v, d), eps, d) * (l / d) * ((v * v) / (2 * G));
}
/** power a pump needs to lift q m³/s through this head, kW */
export function pumpKW(q: number, head: number, eff: number) { return (RHO_WATER * G * q * head) / eff / 1000; }
/**
 * How much water a pump of this power gets through a pipe, m³/s: it lifts it the static head plus
 * whatever friction takes, and can't push harder than the pipe stands (maxHead, m).
 */
export function pipeFlow(kW: number, eff: number, staticHead: number, l: number, d: number, eps: number, maxHead = Infinity) {
  if (kW <= 0) return 0;
  let lo = 0, hi = 10;
  for (let i = 0; i < 100; i++) {
    const q = (lo + hi) / 2, h = staticHead + headLoss(q, l, d, eps);
    if (pumpKW(q, h, eff) > kW || h > maxHead) hi = q; else lo = q;
  }
  return lo;
}

/** share of the most heat a counterflow exchanger can pass, from its size (NTU) and the flows' heat-capacity ratio */
export function counterflowEffectiveness(ntu: number, cr: number) {
  if (Math.abs(1 - cr) < 1e-9) return ntu / (1 + ntu);
  const e = Math.exp(-ntu * (1 - cr));
  return (1 - e) / (1 - cr * e);
}
/** hoop stress in a thin cylinder at this gauge pressure, MPa */
export function hoopStress(bar: number, d: number, t: number) { return (bar * 0.1 * d) / (2 * t); }
/** gauge pressure a cylinder bursts at, bar, from the metal's tensile strength (MPa) */
export function burstBar(strengthMPa: number, d: number, t: number) { return (strengthMPa * 2 * t) / d / 0.1; }
/** water a cooling tower evaporates to carry away this much heat, kg an hour */
export function evaporation(kW: number) { return (kW * 3600) / H_FG; }

/** pipe materials: bore, wall roughness and the pressure they stand (metres of water) */
export interface PipeKind { d: number; eps: number; maxHead: number }
