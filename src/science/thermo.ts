// Chemical thermodynamics and kinetics: whether a reaction goes, how far, and how fast.
// Standard enthalpies of formation ΔHf° (kJ/mol) and entropies S° (J/mol·K) at 298 K and 1 bar,
// from the NIST Chemistry WebBook / NIST-JANAF tables and the CRC Handbook of Chemistry and Physics.
// ΔG(T) ≈ ΔH° − T·ΔS° (the Ellingham approximation: heat capacities ignored, good to a few tens of
// kelvin for the reactions here). K = exp(−ΔG/RT). Rates follow Arrhenius: k = A·exp(−Ea/RT).

export const R = 8.314;
export interface Species { h: number; s: number; gas?: boolean; name: string }
/** keyed by the formula as written in equations */
export const THERMO: Record<string, Species> = {
  C: { h: 0, s: 5.74, name: "graphite" },
  O2: { h: 0, s: 205.15, gas: true, name: "oxygen" },
  H2: { h: 0, s: 130.68, gas: true, name: "hydrogen" },
  N2: { h: 0, s: 191.61, gas: true, name: "nitrogen" },
  CO: { h: -110.53, s: 197.66, gas: true, name: "carbon monoxide" },
  CO2: { h: -393.51, s: 213.79, gas: true, name: "carbon dioxide" },
  H2O: { h: -241.83, s: 188.84, gas: true, name: "steam" },
  NH3: { h: -45.94, s: 192.77, gas: true, name: "ammonia" },
  CH4: { h: -74.6, s: 186.3, gas: true, name: "methane" },
  SO2: { h: -296.84, s: 248.21, gas: true, name: "sulfur dioxide" },
  SO3: { h: -395.7, s: 256.8, gas: true, name: "sulfur trioxide" },
  HCl: { h: -92.31, s: 186.9, gas: true, name: "hydrogen chloride" },
  H2SO4: { h: -814.0, s: 156.9, name: "sulfuric acid (liquid)" },
  CaCO3: { h: -1207.6, s: 91.7, name: "calcite" },
  CaO: { h: -634.9, s: 38.1, name: "quicklime" },
  "Ca(OH)2": { h: -985.2, s: 83.4, name: "slaked lime" },
  CaS: { h: -482.4, s: 56.5, name: "calcium sulfide" },
  CaCl2: { h: -795.4, s: 108.4, name: "calcium chloride" },
  CaSiO3: { h: -1634.9, s: 81.9, name: "wollastonite" },
  Ca3SiO5: { h: -2929.2, s: 168.6, name: "alite" },
  Fe: { h: 0, s: 27.28, name: "iron" },
  Fe2O3: { h: -824.2, s: 87.4, name: "hematite" },
  Fe3O4: { h: -1118.4, s: 146.4, name: "magnetite" },
  FeTiO3: { h: -1239.2, s: 105.9, name: "ilmenite" },
  TiO2: { h: -944.0, s: 50.6, name: "rutile" },
  TiCl4: { h: -763.2, s: 354.8, gas: true, name: "titanium tetrachloride" },
  Ti: { h: 0, s: 30.7, name: "titanium" },
  Al: { h: 0, s: 28.3, name: "aluminium" },
  Al2O3: { h: -1675.7, s: 50.9, name: "alumina (corundum)" },
  Mg: { h: 0, s: 32.7, name: "magnesium" },
  SiHCl3: { h: -496.2, s: 313.7, gas: true, name: "trichlorosilane" },
  MgCl2: { h: -641.3, s: 89.6, name: "magnesium chloride" },
  Cu: { h: 0, s: 33.15, name: "copper" },
  "Cu2CO3(OH)2": { h: -1051.4, s: 186.2, name: "malachite" },
  Sn: { h: 0, s: 51.18, name: "tin" },
  SnO2: { h: -577.6, s: 49.04, name: "cassiterite" },
  Pb: { h: 0, s: 64.8, name: "lead" },
  PbO: { h: -219.0, s: 66.5, name: "litharge" },
  PbS: { h: -100.4, s: 91.2, name: "galena" },
  Si: { h: 0, s: 18.8, name: "silicon" },
  SiO2: { h: -910.7, s: 41.5, name: "quartz" },
  NaCl: { h: -411.2, s: 72.1, name: "salt" },
  Na2SO4: { h: -1387.1, s: 149.6, name: "salt cake" },
  Na2CO3: { h: -1130.7, s: 135.0, name: "soda ash" },
  Na2SiO3: { h: -1554.9, s: 113.9, name: "sodium silicate (glass)" },
  NaHCO3: { h: -950.8, s: 101.7, name: "baking soda" },
  NH4Cl: { h: -314.4, s: 94.6, name: "ammonium chloride" },
  K2CO3: { h: -1151.0, s: 155.5, name: "potash" },
  Cl2: { h: 0, s: 223.08, gas: true, name: "chlorine" },
  NaOH: { h: -425.8, s: 64.4, name: "caustic soda" },
  HNO3: { h: -174.1, s: 155.6, name: "nitric acid (liquid)" },
  NH4NO3: { h: -365.6, s: 151.1, name: "ammonium nitrate" },
  "(NH4)2SO4": { h: -1180.9, s: 220.1, name: "ammonium sulfate" },
};

/** ΔH (kJ) and ΔS (J/K) of a reaction, or undefined if a species has no data */
export function reactionData(eq: string): { dh: number; ds: number; dn: number } | undefined {
  const [l, r] = terms(eq);
  let dh = 0, ds = 0, dn = 0;
  for (const [side, sign] of [[l, -1], [r, 1]] as const) for (const [f, n] of side) {
    const sp = THERMO[f];
    if (!sp) return undefined;
    dh += sign * n * sp.h; ds += sign * n * sp.s; if (sp.gas) dn += sign * n;
  }
  return { dh, ds, dn };
}
/** the reaction's terms as [formula, count] on each side */
export function terms(eq: string): [[string, number][], [string, number][]] {
  const parse = (side: string) => side.split(" + ").map((t) => { const m = t.trim().match(/^(\d+(?:\.\d+)?)?\s*(.+)$/)!; return [m[2], m[1] ? Number(m[1]) : 1] as [string, number]; });
  const [a, b] = eq.split(/\s*->\s*/);
  return [parse(a), parse(b)];
}
/** Gibbs energy of reaction at T kelvin, kJ: below zero it goes by itself */
export function dG(eq: string, T: number) { const d = reactionData(eq); return d ? d.dh - (T * d.ds) / 1000 : undefined; }
/** equilibrium constant at T (pressures in bar) */
export function K(eq: string, T: number) { const g = dG(eq, T); return g === undefined ? undefined : Math.exp((-g * 1000) / (R * T)); }
/** where ΔG crosses zero, K: above it an uphill (endothermic, entropy-gaining) reaction goes by itself */
export function onsetT(eq: string) { const d = reactionData(eq); if (!d || d.ds === 0) return undefined; const t = (d.dh * 1000) / d.ds; return t > 0 ? t : undefined; }

/**
 * How far a gas reaction gets at equilibrium, starting from the reactants in proportion: the
 * fraction of the limiting reactant converted (0..1), at T kelvin and P bar total. Solids take no
 * part in the pressure terms. Bisection on Kp = Π (x_i·P)^ν_i.
 */
export function equilibriumConversion(eq: string, T: number, P: number) {
  const k = K(eq, T);
  if (k === undefined) return undefined;
  const [l, r] = terms(eq);
  const gas = (f: string) => THERMO[f]?.gas;
  const q = (x: number) => {
    // moles of each gas at extent x (per one "reaction unit")
    const mol: [number, number][] = [];
    for (const [f, n] of l) if (gas(f)) mol.push([n * (1 - x), -n]);
    for (const [f, n] of r) if (gas(f)) mol.push([n * x, n]);
    const tot = mol.reduce((a, [m]) => a + m, 0);
    let lnQ = 0;
    for (const [m, nu] of mol) lnQ += nu * Math.log(Math.max(1e-300, (m / tot) * P));
    return lnQ;
  };
  const lnK = Math.log(k);
  let lo = 1e-12, hi = 1 - 1e-12;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (q(mid) < lnK) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
/** mole fraction of one product at that equilibrium */
export function equilibriumFraction(eq: string, T: number, P: number, product: string) {
  const x = equilibriumConversion(eq, T, P);
  if (x === undefined) return undefined;
  const [l, r] = terms(eq);
  let tot = 0, mine = 0;
  for (const [f, n] of l) if (THERMO[f]?.gas) tot += n * (1 - x);
  for (const [f, n] of r) if (THERMO[f]?.gas) { tot += n * x; if (f === product) mine = n * x; }
  return mine / tot;
}

/** How much faster a reaction goes at T than at Tref, from its activation energy (kJ/mol). */
export function arrhenius(eaKJ: number, T: number, Tref: number) { return Math.exp(((-eaKJ * 1000) / R) * (1 / T - 1 / Tref)); }
/** How much a catalyst that lowers the activation energy by this much speeds things up at T. */
export function catalystGain(dropKJ: number, T: number) { return Math.exp((dropKJ * 1000) / (R * T)); }
