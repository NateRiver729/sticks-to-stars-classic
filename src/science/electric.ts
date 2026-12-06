// Electricity: moving power down wires, and what it costs. Ohm's law (V = IR), Joule heating in
// the wires (P = I²R) and resistance from the metal (R = ρL/A). Resistivity of annealed copper
// 1.68 × 10⁻⁸ Ω·m at 20 °C (IACS; CRC Handbook). A two-wire line loses a share P·R/V² of what it
// carries, so ten times the voltage loses a hundredth as much: why Edison's 110 V direct current
// (Pearl Street, 1882) reached barely a kilometre and Westinghouse's transformers (1886) won.
// Lead-acid cells hold about 30–40 Wh per kg (Linden & Reddy, Handbook of Batteries, 2002) and give
// back 75–85% of what goes in.

export const RHO_COPPER = 1.68e-8, RHO_ALUMINIUM = 2.65e-8;
/** resistance of a two-wire line this long (m one way), Ω */
export function lineResistance(lengthM: number, areaM2: number, rho = RHO_COPPER) { return (2 * rho * lengthM) / areaM2; }
/** share of the power lost as heat in the wires, carrying kW at volts down lengthM of line */
export function lineLoss(kW: number, volts: number, lengthM: number, areaM2: number, rho = RHO_COPPER) {
  if (kW <= 0) return 0;
  const r = lineResistance(lengthM, areaM2, rho), p = kW * 1000;
  // I = P/V, lost = I²R, as a share of P: P·R/V²
  return Math.min(0.95, (p * r) / (volts * volts));
}
/** current in amps carrying kW at volts */
export function amps(kW: number, volts: number) { return (kW * 1000) / volts; }
/** how many kWh a battery of this many kg of lead-acid cells holds */
export function leadAcidKWh(kg: number) { return (kg * 35) / 1000; }

/** what each stage of the electric industry sends power at, and its wires */
export interface Grid { id: string; name: string; tech: string; volts: number; area: number; note: string }
export const GRIDS: Grid[] = [
  { id: "dc", name: "Direct current, 220 V", tech: "electricity", volts: 220, area: 25e-6, note: "Edison's three-wire system: dynamos, copper mains and lamps at a couple of hundred volts. Fine across a street, wasteful across a town." },
  { id: "ac", name: "Alternating current, 2,400 V", tech: "alternating_current", volts: 2400, area: 25e-6, note: "Transformers step the voltage up for the line and down again at the far end (Stanley, 1886; Tesla's motors, 1888)." },
  { id: "hv", name: "High-voltage grid, 33 kV", tech: "power_grid", volts: 33000, area: 50e-6, note: "Pylons, substations and a grid tying every station together (Britain's National Grid, 1933)." },
];
/** the generator and motor at either end of an electric link each keep about this much */
export const MACHINE_EFF = 0.92;
