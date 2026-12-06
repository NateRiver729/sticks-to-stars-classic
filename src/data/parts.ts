import { classicParts } from "./classic";
import type { Amounts } from "./types";

// Spacecraft parts. Masses in tonnes, thrust in tonnes of force.
// Liquid tanks are filled with fuel from your stockpile when you launch (2 fuel per tonne).
export interface Part {
  id: string;
  name: string;
  kind: "core" | "module" | "tank" | "engine" | "booster" | "extra";
  description: string;
  requires?: string;
  mass: number;
  fuel?: number;
  thrust?: number;
  /** better exhaust: added to the craft's efficiency */
  efficiency?: number;
  seats?: number;
  lands?: boolean;
  shield?: boolean;
  power?: boolean;
  cargo?: boolean;
  habitat?: boolean;
  science?: boolean;
  /** solid boosters burn their own propellant and fall away */
  solid?: boolean;
  /** ion engines can't lift off or carry people, but go a very long way */
  ion?: boolean;
  cost: Amounts;
  color: string;
  /** drawing size in units */
  h: number;
  w: number;
}

export const PARTS: Part[] = classicParts([
  { id: "probe_core", name: "Probe core", kind: "core", description: "Computer, radio and batteries for an uncrewed flight.", requires: "rocketry", mass: 0.5, cost: { parts: 1, chips: 6 }, color: "#d9b44a", h: 0.7, w: 0.8 },
  { id: "capsule", name: "Crew capsule", kind: "core", description: "Three seats and a heat shield to get home.", requires: "crewed_spaceflight", mass: 4, seats: 3, shield: true, cost: { parts: 4, steel: 10, chips: 4, phenolic: 3 }, color: "#eef0f5", h: 1.3, w: 1.4 },
  { id: "habitat", name: "Habitat module", kind: "module", description: "Bunks and life support for six people on long trips.", requires: "life_support", mass: 10, seats: 6, habitat: true, cost: { parts: 8, steel: 40, chips: 10 }, color: "#c8ccd4", h: 2, w: 1.8 },
  { id: "lander", name: "Lander", kind: "module", description: "Legs, a descent engine and a ladder. Needed to land anywhere.", requires: "lunar_landing", mass: 6, lands: true, cost: { parts: 6, steel: 20 }, color: "#d9b44a", h: 1.2, w: 1.8 },
  { id: "cargo_pod", name: "Cargo pod", kind: "module", description: "Holds supplies for a base.", requires: "lunar_landing", mass: 3, cargo: true, cost: { parts: 2, steel: 10 }, color: "#a7abb5", h: 1.1, w: 1.4 },
  { id: "science_kit", name: "Science instruments", kind: "extra", description: "Cameras and sensors: +30% knowledge from the mission. Up to 2.", requires: "space_probes", mass: 0.3, science: true, cost: { chips: 8 }, color: "#5ac4b5", h: 0.4, w: 0.9 },
  { id: "solar_panels", name: "Solar panels", kind: "extra", description: "Power for flights beyond Mars.", requires: "space_probes", mass: 0.4, power: true, cost: { chips: 4, plastic: 4 }, color: "#24407a", h: 0.3, w: 2.4 },
  { id: "heat_shield", name: "Heat shield", kind: "extra", description: "Survives entry into a thick atmosphere.", requires: "space_probes", mass: 0.8, shield: true, cost: { steel: 4, phenolic: 6 }, color: "#7a4a2a", h: 0.3, w: 1.4 },
  { id: "small_tank", name: "Small tank", kind: "tank", description: "4 t of fuel.", requires: "rocketry", mass: 0.5, fuel: 4, cost: { parts: 1, steel: 3 }, color: "#e6e8ee", h: 1, w: 1 },
  { id: "big_tank", name: "Big tank", kind: "tank", description: "24 t of fuel.", requires: "crewed_spaceflight", mass: 2, fuel: 24, cost: { parts: 3, steel: 12 }, color: "#e6e8ee", h: 2.4, w: 1.4 },
  { id: "cryo_tank", name: "Cryogenic tank", kind: "tank", description: "34 t of super-cold fuel in a light tank.", requires: "cryogenics", mass: 2, fuel: 34, cost: { parts: 3, steel: 10, plastic: 8 }, color: "#f2e6c9", h: 2.6, w: 1.4 },
  { id: "engine", name: "Rocket engine", kind: "engine", description: "45 t of thrust.", requires: "rocketry", mass: 1.5, thrust: 45, cost: { parts: 3, steel: 6 }, color: "#59606e", h: 0.9, w: 1 },
  { id: "vac_engine", name: "Vacuum engine", kind: "engine", description: "Weak but efficient in space: better mileage.", requires: "space_probes", mass: 0.6, thrust: 8, efficiency: 1.5, cost: { parts: 3, chips: 2 }, color: "#8a93a6", h: 0.9, w: 0.8 },
  { id: "cryo_engine", name: "Cryogenic engine", kind: "engine", description: "50 t of thrust and much better mileage.", requires: "cryogenics", mass: 1.8, thrust: 50, efficiency: 2.5, cost: { parts: 4, steel: 8, chips: 2 }, color: "#4a5262", h: 1, w: 1.1 },
  { id: "ion_engine", name: "Ion engine", kind: "engine", description: "Huge mileage, almost no thrust. Uncrewed probes only.", requires: "ion_drive", mass: 0.5, thrust: 0, efficiency: 5, ion: true, cost: { parts: 4, chips: 30 }, color: "#6aa8ff", h: 0.6, w: 0.8 },
  { id: "booster", name: "Solid booster", kind: "booster", description: "70 t of thrust for liftoff, then it drops away.", requires: "rocketry", mass: 1, fuel: 6, thrust: 70, solid: true, cost: { parts: 2, steel: 4, coal: 10 }, color: "#f2f3f6", h: 2.2, w: 0.6 },
]);

export const PART = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<string, Part>;
