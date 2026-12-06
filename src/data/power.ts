// Power before electricity: water wheels, windmills and steam engines, and the machines they drive.
// Water: P = ρ·g·Q·h·η. Undershot wheels turn on the current alone (η about 0.2–0.3); breastshot
// wheels take the water at axle height (η 0.45); overshot wheels need a fall of a few metres and
// reach 60–75% (Reynolds, Stronger than a Hundred Men: A History of the Vertical Water Wheel, 1983).
// Wind: P = ½·ρ·A·v³·Cp. A traditional four-sailed mill of about 20 m span sweeps some 314 m² and
// turns 10–15% of the wind's power into work (Hills, Power from Wind, 1994). The Betz limit is 59%.
// Steam: Newcomen's atmospheric engine (1712) turned under 1% of its coal into work, about 25 lb of
// coal per horsepower-hour; Watt's separate condenser (1769) about 3%; Trevithick's high-pressure
// engines (1800s) 6–10% (von Tunzelmann, Steam Power and British Industrialization, 1978).
// Coal gives about 29 MJ/kg when burned, air-dried wood about 15.
export const RHO_WATER = 1000;
export const G = 9.81;
/** air density at sea level, kg/m³ (falls about 12% per 1,000 m of height) */
export const RHO_AIR = 1.225;

export interface WheelKind { id: string; name: string; flow: number; head: number; eff: number; note: string }
export const WHEELS: Record<string, WheelKind> = {
  undershot: { id: "undershot", name: "Undershot wheel", flow: 0.6, head: 1, eff: 0.3, note: "Paddles dipped in the current. Simple, weak, works on any bank." },
  breastshot: { id: "breastshot", name: "Breastshot wheel", flow: 0.5, head: 2, eff: 0.45, note: "A weir lifts the water to the axle and it falls onto the buckets." },
  overshot: { id: "overshot", name: "Overshot wheel", flow: 0.18, head: 6, eff: 0.72, note: "Water led along a leat from higher ground pours onto the top: the weight of the water turns it." },
};

export const WIND = {
  /** swept area of the sails, m² (20 m span) */
  area: 314,
  /** power coefficient of cloth sails */
  cp: 0.12,
  /** below this the sails don't turn, m/s */
  cutIn: 3,
  /** the miller furls the sails above this, m/s */
  furl: 15,
  /** the mill's gearing can't take more than this, kW */
  rated: 15,
  /** wind at the sails (about 15 m up) against at 10 m, by the 1/7 power law */
  hub: 1.06,
  /** on a hilltop the wind is this much faster */
  hill: 1.25,
};

/** bar: boiler pressure, absolute. Every engine here condenses its steam: the condenser sits near 40 °C with cold water, or near 60 °C on warm tank water. */
export interface EngineKind { id: string; name: string; tech: string; kW: number; eff: number; boilerRisk: number; bar: number; note: string }
export const CONDENSER_K = { cold: 313, warm: 333 };
/** Parsons-type turbo-generator station, about 1900: 300 kW at 16% of the coal's heat; it needs two engine men */
export const TURBINE = { kW: 300, eff: 0.16, bar: 14, steamC: 300 };
/** a lead-acid battery house: about 3 t of cells */
export const BATTERY = { kWh: 100, kW: 25, eff: 0.8 };
/** minutes the grid stays down after it trips */
export const BLACKOUT_MIN = 30;
/** pumping stations: the standpipe the mains feed, m, and metres of pipe per tile */
export const MAINS = { head: 20, tileM: 10, pumpEff: 0.5 };
/** best engine you know wins */
export const ENGINES: EngineKind[] = [
  { id: "newcomen", name: "Newcomen engine", tech: "steam_power", kW: 4, eff: 0.008, boilerRisk: 0.00005, bar: 1.05, note: "Steam condensed under a piston lets the air push it down. Barely above atmospheric pressure, so the boiler hardly ever bursts, but it eats coal." },
  { id: "watt", name: "Watt engine", tech: "watt_engine", kW: 10, eff: 0.03, boilerRisk: 0.0002, bar: 1.4, note: "The steam is condensed in a separate cold vessel, so the cylinder stays hot. Four times less coal for the work." },
  { id: "highpressure", name: "High-pressure engine", tech: "high_pressure_steam", kW: 25, eff: 0.08, boilerRisk: 0.001, bar: 4.5, note: "Steam at several atmospheres pushes the piston itself. Small, strong and thrifty, and boilers can burst." },
];
/** MJ per kg of fuel */
export const FUEL_MJ: Record<string, number> = { coal: 29, charcoal: 29, wood: 15, gas: 50.0, fueloil: 40.4, diesel: 42.6 };
/** what engines burn first: gas and fuel oil once they can, then solid fuel */
export const FUEL_ORDER = ["gas", "fueloil", "coal", "charcoal", "wood"] as const;
/** the tech that lets an engine burn each fuel */
export const FUEL_TECH: Partial<Record<string, string>> = { gas: "natural_gas", fueloil: "diesel_engine" };

/** Machines in buildings that take power: how many kW they need and which job they speed up when they have it. */
export interface PowerUse { kW: number; job: string; boost: number; what: string; /** works only as fast as the power it gets */ needs?: boolean }
export const POWER_USE: Record<string, PowerUse> = {
  enrichmentplant: { kW: 840, job: "enricher", boost: 0, what: "Compressors driving uranium hexafluoride through the diffusion cascade", needs: true },
  textilemill: { kW: 12, job: "weaver", boost: 2, what: "Mules and power looms on the line shaft", needs: true },
  tannery: { kW: 1.5, job: "tanner", boost: 0.2, what: "A bark mill grinding oak bark for the pits" },
  furnace: { kW: 3, job: "smelter", boost: 0.35, what: "Water-driven bellows and trip hammers" },
  kiln: { kW: 1.5, job: "brickmaker", boost: 0.2, what: "A pug mill to mix the clay" },
  limekiln: { kW: 1, job: "limeburner", boost: 0.15, what: "Stone crushers" },
  mineshaft: { kW: 3, job: "shaftminer", boost: 0.4, what: "Winding gear, and pumps below the water table" },
  blastfurnace: { kW: 8, job: "furnaceman", boost: 0.2, what: "Blowing engines: a harder, hotter blast" },
  waterworks: { kW: 15, job: "waterman", boost: 0, what: "Pumps lifting river water into the mains" },
  steelmill: { kW: 15, job: "steelworker", boost: 0.3, what: "Rolling mills and blowing engines" },
  refinery: { kW: 10, job: "refiner", boost: 0.2, what: "Pumps and stills" },
  airsep: { kW: 15, job: "airman", boost: 0, what: "Air compressors and expansion turbines", needs: true },
  cellhouse: { kW: 40, job: "cellman", boost: 0, what: "Direct current through the cells", needs: true },
  ammoniaplant: { kW: 30, job: "synthesist", boost: 0, what: "Compressors squeezing the gas to 200 bar", needs: true },
  valveworks: { kW: 8, job: "tubemaker", boost: 0, what: "Exhaust pumps, glass lathes and spot welders", needs: true },
  computer: { kW: 5, job: "operator", boost: 0, what: "The machine itself: its power depends on what it is built from", needs: true },
  aluminaworks: { kW: 5, job: "bayerman", boost: 0.2, what: "Slurry pumps and the calciner's fans" },
  potline: { kW: 60, job: "potman", boost: 0, what: "Direct current through the pots", needs: true },
  krollplant: { kW: 40, job: "krollman", boost: 0, what: "Magnesium electrolysis and the chlorinators", needs: true },
  arcfurnace: { kW: 36, job: "siliconsmelter", boost: 0, what: "The arc between the electrodes", needs: true },
  siemensreactor: { kW: 60, job: "polyman", boost: 0, what: "Current through the hot rods", needs: true },
  chipfab: { kW: 10, job: "engineer", boost: 0.2, what: "Clean-room fans and furnaces" },
  launchpad: { kW: 20, job: "rocketeer", boost: 0.15, what: "Cranes and machine tools" },
};
/** How far mechanical power reaches, in tiles: line shafts and belts; flat rods to mines; anywhere once there's an electric grid. */
export const REACH = { shaft: 3, rods: 15 };
/** a pump turns this much of its power into lifting water */
export const PUMP_EFF = 0.5;
