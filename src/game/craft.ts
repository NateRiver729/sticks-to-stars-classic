import { CLASSIC } from "../core/mode";
// Spacecraft design: a list of part ids, top to bottom. No DOM, so tests can fly them.
import { PART } from "../data/parts";
import type { Amounts, MissionDef } from "../data/types";

export const FUEL_PER_TONNE = 4;
const BASE_EFFICIENCY = 6;
const MIN_TWR = 1.2;

export interface CraftStats {
  mass: number;
  dry: number;
  fuel: number;
  thrust: number;
  twr: number;
  dv: number;
  seats: number;
  lands: boolean;
  shield: boolean;
  power: boolean;
  cargo: boolean;
  habitat: boolean;
  science: number;
  ion: boolean;
}

export function stats(design: string[]): CraftStats {
  const ps = design.map((id) => PART[id]).filter(Boolean);
  let mass = 0, dry = 0, fuel = 0, thrust = 0, seats = 0, science = 0;
  const eff = new Set<string>();
  let launchMass = 0;
  for (const p of ps) {
    launchMass += p.mass + (p.fuel ?? 0);
    thrust += p.thrust ?? 0;
    // boosters only help at liftoff: they drop away before the real trip
    if (p.solid) continue;
    mass += p.mass + (p.fuel ?? 0);
    dry += p.mass;
    fuel += p.fuel ?? 0;
    seats += p.seats ?? 0;
    if (p.science) science++;
    if (p.efficiency) eff.add(p.id);
  }
  const k = BASE_EFFICIENCY + [...eff].reduce((a, id) => a + PART[id].efficiency!, 0);
  return {
    mass: launchMass, dry, fuel, thrust, twr: launchMass ? thrust / launchMass : 0,
    dv: dry ? k * Math.log(mass / dry) : 0,
    seats, science: Math.min(2, science),
    lands: ps.some((p) => p.lands), shield: ps.some((p) => p.shield), power: ps.some((p) => p.power),
    cargo: ps.some((p) => p.cargo), habitat: ps.some((p) => p.habitat), ion: ps.some((p) => p.ion),
  };
}

/** What the craft is missing for this mission, or an empty list if it can fly. */
export function problems(design: string[], m: MissionDef): string[] {
  const s = stats(design), n = m.needs, out: string[] = [];
  const crew = m.crew ?? 0;
  if (!design.some((id) => PART[id]?.kind === "core")) out.push("Needs a probe core or a crew capsule");
  if (s.twr < MIN_TWR) out.push(`Too heavy to lift off: thrust ${s.twr.toFixed(2)}× weight, needs ${MIN_TWR}×`);
  if (s.dv < n.dv) out.push(`Not enough fuel: ${s.dv.toFixed(1)} of ${n.dv} km/s`);
  if (s.seats < crew) out.push(`Needs ${crew} seats, has ${s.seats}`);
  if (crew && s.ion) out.push("Ion engines can't carry people");
  if (n.lands && !s.lands) out.push("Needs a lander");
  if ((n.shield || m.returns) && !s.shield) out.push("Needs a heat shield");
  if (n.power && !s.power) out.push("Needs solar panels");
  if (n.cargo && !s.cargo) out.push("Needs a cargo pod");
  if (n.habitat && !s.habitat) out.push("Needs a habitat module");
  return out;
}

/** share of a liquid tank's propellant that is fuel; the rest is liquid oxygen (mixture ratios O/F 2.56 and 6) */
export const OX_SHARE = { kerolox: 1 / 3.56, hydrolox: 1 / 7 };
export function craftCost(design: string[]): Amounts {
  const c: Amounts = {};
  for (const id of design) {
    const p = PART[id];
    if (!p) continue;
    for (const [k, v] of Object.entries(p.cost)) c[k as "parts"] = (c[k as "parts"] ?? 0) + v!;
    // v0.228: a liquid tank holds fuel AND oxidiser. Kerosene burns with 2.56 kg of liquid oxygen per kg (RP-1/LOX);
    // a cryogenic tank holds liquid hydrogen at 6 kg of oxygen per kg. Oxygen comes from the air separation plant.
    if (p.fuel && !p.solid) { const fuelShare = CLASSIC ? 1 : p.id === "cryo_tank" ? OX_SHARE.hydrolox : OX_SHARE.kerolox, prop = p.fuel * FUEL_PER_TONNE; c.fuel = (c.fuel ?? 0) + prop * fuelShare; c.oxygen = (c.oxygen ?? 0) + prop * (1 - fuelShare); }
  }
  for (const k of ["fuel", "oxygen"] as const) if (c[k]) c[k] = Math.ceil(c[k]!);
  return c;
}

export function addCost(a: Amounts, b: Amounts): Amounts {
  const c: Amounts = { ...a };
  for (const [k, v] of Object.entries(b)) c[k as "parts"] = (c[k as "parts"] ?? 0) + v!;
  return c;
}

/** Flight time shrinks when the craft has fuel to spare (down to 60%). */
export function flightTime(design: string[], m: MissionDef) {
  const s = stats(design);
  if (!s.dv) return m.duration;
  return Math.round(m.duration * Math.max(0.6, Math.min(1, Math.pow(m.needs.dv / s.dv, 0.7))));
}

const WEIGHT: Record<string, number> = { parts: 10, chips: 3, steel: 1, fuel: 1, plastic: 1, coal: 0.5 };
const price = (c: Amounts) => Object.entries(c).reduce((a, [k, v]) => a + v! * (WEIGHT[k] ?? 1), 0);

/** The cheapest sensible craft for a mission using the parts you have unlocked. */
export function autoDesign(m: MissionDef, has: (tech?: string) => boolean): string[] {
  const ok = (id: string) => !!PART[id] && has(PART[id].requires); // v0.329: Classic has fewer parts
  const crew = m.crew ?? 0;
  const top: string[] = [];
  if (m.needs.habitat && ok("habitat")) top.push("habitat");
  if (crew || m.returns) top.push(ok("capsule") ? "capsule" : "probe_core");
  else top.push("probe_core");
  if (m.needs.cargo && ok("cargo_pod")) top.push("cargo_pod");
  if (m.needs.power && ok("solar_panels")) top.push("solar_panels");
  if ((m.needs.shield || m.returns) && !top.includes("capsule") && ok("heat_shield")) top.push("heat_shield");
  if (m.needs.lands && ok("lander")) top.push("lander");
  const tank = ok("cryo_tank") ? "cryo_tank" : ok("big_tank") ? "big_tank" : "small_tank";
  const engine = ok("cryo_engine") ? "cryo_engine" : "engine";
  const vacs = ok("vac_engine") ? [[], ["vac_engine"]] : [[]];
  const ion = !crew && ok("ion_engine") ? [[], ["ion_engine"]] : [[]];
  let best: string[] | null = null, bp = Infinity;
  for (const v of vacs) for (const io of ion) for (let t = 0; t <= 12; t++) for (let st = 0; st <= (tank === "small_tank" ? 10 : 2); st++) for (let e = 1; e <= 8; e++) for (let b = 0; b <= 8; b += 2) {
    const d = [...top, ...io, ...v, ...Array(t).fill(tank), ...Array(st).fill("small_tank"), ...Array(e).fill(engine), ...Array(b).fill("booster")];
    if (problems(d, m).length) continue;
    const p = price(craftCost(d));
    if (p < bp) { bp = p; best = d; }
  }
  return best ?? [...top, tank, engine];
}
