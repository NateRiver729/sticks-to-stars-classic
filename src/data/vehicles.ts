// Vehicles that haul goods: wagons on wagonways, locomotives on steel rail, and motor lorries built
// from the parts fitted at a garage. Figures:
// - Wagonways (Newcastle, 1600s): one horse pulled a 2.5 t chaldron wagon of coal on oak rails,
//   where on a road it managed under a tonne (Lewis, Early Wooden Railways, 1970).
// - Steam locomotives: a 1900s tank engine of about 40 t, 300 kW, 6–8% efficient on coal;
//   diesel-electric shunters of the 1950s about 40 t, 400 kW and 30% (Hay, Railroad Engineering, 1982).
// - Canal boats: a horse drew 25–30 t on a narrowboat at 3–4 km/h (Hadfield, British Canals, 1950).
// - Lorries: a 1910s petrol lorry of 3 t payload had 30 kW; the Sentinel steam waggon (1906)
//   about 45 kW; 1930s diesel lorries 5–7 t on 60–75 kW (Georgano, World Truck Handbook, 1983).
import type { ResourceId } from "./types";

export interface Vehicle {
  id: string;
  name: string;
  requires: string;
  /** runs only on rails: "any" (wooden or steel) or "steel" */
  rail?: "any" | "steel" | "canal";
  /** engine power, kW (0 for animals) */
  kW: number;
  /** a draught animal: its sustained pull in watts and its walking pace, m/s */
  animal?: { W: number; pace: number };
  /** empty weight, kg */
  mass: number;
  /** load per trip, kg */
  payload: number;
  /** fastest it's allowed or able to go, m/s */
  cap: number;
  fuel?: ResourceId;
  /** engine efficiency, fuel to work */
  eff?: number;
  /** a building that keeps them, and how many each one keeps */
  shed?: { kind: string; per: number };
  note: string;
}

export const VEHICLES: Vehicle[] = [
  { id: "diesel_loco", name: "Diesel locomotive", requires: "diesel_engine", rail: "steel", kW: 400, mass: 40000, payload: 80000, cap: 16.7, fuel: "diesel", eff: 0.3, shed: { kind: "engineshed", per: 2 }, note: "A diesel-electric engine: starts in minutes, no water stops, a third of its fuel turned into work." },
  { id: "steam_loco", name: "Steam locomotive", requires: "railways", rail: "steel", kW: 300, mass: 40000, payload: 40000, cap: 11.1, fuel: "coal", eff: 0.07, shed: { kind: "engineshed", per: 2 }, note: "A tank engine and a rake of wagons. Burns coal at about 7% efficiency, but steel on steel rolls so easily that it still moves goods for a fraction of a cart's effort." },
  { id: "narrowboat", name: "Narrowboat", requires: "canals", rail: "canal", kW: 0, animal: { W: 750, pace: 0.9 }, mass: 7000, payload: 25000, cap: 0.9, note: "A horse on the towpath draws a 22 m boat with 25 tonnes aboard at walking pace: water carries what would take ten road carts." },
  { id: "wagonway", name: "Horse wagonway", requires: "wagonways", rail: "any", kW: 0, animal: { W: 750, pace: 1.1 }, mass: 1000, payload: 2500, cap: 1.1, note: "A horse and a chaldron wagon on rails: two and a half tonnes, several times what it could pull on a road." },
  { id: "lorry", name: "Motor lorry", requires: "motor_vehicles", kW: 30, mass: 3000, payload: 3000, cap: 5.4, fuel: "fuel", eff: 0.18, shed: { kind: "garage", per: 3 }, note: "Built from the engine, body and tyres fitted at the garage." },
];
export const VEHICLE = Object.fromEntries(VEHICLES.map((v) => [v.id, v])) as Record<string, Vehicle>;
