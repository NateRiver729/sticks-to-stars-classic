// Machines you design: each big machine is built from parts, one per slot, and you choose which.
// Parts wear out as the machine works and must be replaced (from spare parts if you have them).
// Dates and effects follow the history of each machine:
// - Furnace linings: clay lasts a few campaigns; firebrick of fireclay (30–45% alumina) stands
//   1,600 °C and lasts years. Taller shafts (Siegerland, 1400s) ran longer and used less fuel per
//   tonne but broke out more often. Blowing tubs (wooden cylinders, 1760s) gave a steadier blast.
// - Kilns: the updraught clamp and Scotch kiln; the downdraught kiln reuses heat; Hoffmann's ring
//   kiln (1858) fires continuously on about a third of the fuel.
// - Boilers: haystack (1700s), wagon (Watt, 1770s), Cornish fire-tube (Trevithick, 1812). Safety
//   valves: the weighted lever (Papin, 1679) could be tied down by a stoker; Hackworth's spring valve
//   (1820s); Ramsbottom's tamper-proof valve (1856). Boiler inspection after the explosions of the
//   1800s cut deaths by about nine tenths (Manchester Steam Users' Association, 1854).
// - Windmills: common cloth sails reefed by hand; Meikle's spring sails (1772); Cubitt's patent
//   sails (1807) reefed from the ground. Lee's fantail (1745) keeps the sails square to the wind.
// - Water wheels: wooden wheels; Smeaton's cast-iron axles and wheels (1769–) wasted less water.
// - Mine winding: hand windlass; horse whim; steam winding engine (1780s).
import type { Amounts, ResourceId } from "./types";
import type { PipeKind } from "../science/heat";

export interface PartOption {
  id: string;
  name: string;
  requires?: string;
  /** what it takes to put in (and roughly what a replacement needs if there are no spare parts) */
  cost: Amounts;
  /** how many days of work it lasts before it must be replaced */
  life: number;
  /** spare parts a replacement uses */
  spares: number;
  /** work multiplier for the crew */
  speed?: number;
  /** fuel multiplier */
  fuel?: number;
  /** extra heat, °C */
  heat?: number;
  /** multiplier on accident and blow-up risk */
  risk?: number;
  /** multiplier on a prime mover's power */
  out?: number;
  /** multiplier on an engine's efficiency */
  eff?: number;
  /** a water main: its bore, roughness and the pressure it stands */
  pipe?: PipeKind;
  /** windmill: sails furled above this, m/s */
  furl?: number;
  /** multiplier on mine timber */
  timber?: number;
  /** a lorry part: engine power, efficiency and fuel; weight; payload; tyre rolling resistance and speed limit */
  veh?: { kW?: number; eff?: number; fuel?: ResourceId; mass?: number; payload?: number; crr?: number; cap?: number };
  note: string;
}
export interface Slot { id: string; name: string; options: PartOption[] }

export const DESIGNS: Record<string, Slot[]> = {
  // Water mains: bored elm trunks (London, 1600s–1800s) leaked and burst above a few atmospheres;
  // cast-iron mains (from about 1810) and later steel. Roughness from Moody (1944). Pumps: the
  // beam engine's bucket pump, then Appold's centrifugal pump (1851).
  waterworks: [
    { id: "main", name: "Main", options: [
      { id: "elm", name: "Elm pipes", cost: { wood: 60 }, life: 300, spares: 2, pipe: { d: 0.15, eps: 0.001, maxHead: 30 }, note: "Hollowed elm trunks, 15 cm bore. Rough inside, and they burst above about 3 bar." },
      { id: "castiron", name: "Cast-iron main", requires: "blast_furnace", cost: { pigiron: 80 }, life: 9999, spares: 0, pipe: { d: 0.3, eps: 0.00026, maxHead: 100 }, note: "Spigot-and-socket iron pipes, 30 cm bore, good for 10 bar." },
      { id: "steel", name: "Steel main", requires: "bessemer", cost: { steel: 80 }, life: 9999, spares: 0, pipe: { d: 0.45, eps: 0.000045, maxHead: 400 }, note: "Welded steel, 45 cm bore, smooth and strong." },
    ] },
    { id: "pump", name: "Pump", options: [
      { id: "bucket", name: "Bucket pump", cost: {}, life: 200, spares: 1, note: "A piston in a barrel worked from the engine beam, about 50% efficient." },
      { id: "centrifugal", name: "Centrifugal pump", requires: "high_pressure_steam", cost: { metal: 40, copper: 10 }, life: 400, spares: 2, eff: 1.4, note: "Appold's curved-vane impeller (1851): about 70%." },
    ] },
  ],
  // Lorries: the 1910s petrol lorry (30 kW, 3 t), the Sentinel steam waggon (1906; heavy, coal-fired),
  // the 1930s diesel (75 kW, a third of its fuel turned to work). Solid rubber tyres were limited to
  // 12 mph (Motor Car Act 1903); pneumatic tyres roll easier and allowed 30 mph.
  garage: [
    { id: "engine", name: "Engine", options: [
      { id: "petrol", name: "Petrol engine", cost: { steel: 40, copper: 10 }, life: 200, spares: 2, veh: { kW: 30, eff: 0.18, fuel: "fuel", mass: 600 }, note: "Four cylinders, 40 horsepower, spark ignition. Burns light fuel." },
      { id: "steam", name: "Steam waggon", requires: "high_pressure_steam", cost: { steel: 80, copper: 20 }, life: 300, spares: 2, veh: { kW: 45, eff: 0.08, fuel: "coal", mass: 2500 }, note: "A vertical boiler and a two-cylinder engine under the cab (Sentinel, 1906). Strong and runs on coal, but heavy and wasteful." },
      { id: "diesel", name: "Diesel engine", requires: "diesel_engine", cost: { steel: 60, copper: 10 }, life: 400, spares: 2, veh: { kW: 75, eff: 0.3, fuel: "diesel", mass: 900 }, note: "Compression ignition: twice the petrol engine's efficiency on cheaper fuel." },
    ] },
    { id: "body", name: "Body", options: [
      { id: "timber", name: "Timber body", cost: { wood: 80 }, life: 9999, spares: 0, veh: { mass: 2400, payload: 3000 }, note: "An ash frame and planked bed on a riveted chassis: three tonnes." },
      { id: "steel", name: "Steel body", requires: "bessemer", cost: { steel: 80 }, life: 9999, spares: 0, veh: { mass: 2600, payload: 5000 }, note: "Pressed-steel frame and tipping bed: five tonnes for not much more weight." },
      { id: "aluminium", name: "Aluminium body", requires: "aluminium_alloys", cost: { aluminium: 50 }, life: 9999, spares: 0, veh: { mass: 1500, payload: 5000 }, note: "A riveted duralumin frame and bed: the same five tonnes for about 40% less weight, and it never rusts." },
    ] },
    { id: "tyres", name: "Tyres", options: [
      { id: "solid", name: "Solid rubber tyres", cost: {}, life: 120, spares: 1, veh: { crr: 1.3, cap: 5.4 }, note: "Hard-wearing, but they shake the load and the road, so the law kept them to 12 mph." },
      { id: "pneumatic", name: "Pneumatic tyres", requires: "pneumatic_tyres", cost: { copper: 5 }, life: 80, spares: 1, veh: { crr: 1, cap: 13.4 }, note: "Air-filled tyres (Dunlop, 1888; for lorries from the 1920s): roll easier and allowed 30 mph." },
    ] },
  ],
  // Blast furnaces: cold blast; Neilson's hot blast (1828) cut coal per tonne of iron by about a
  // third; Cowper's regenerative stoves (1857) heat the blast to 800 °C+. Carbon hearth blocks
  // (1900s) outlast firebrick. Skip hoists replaced barrow-men on the charging bridge.
  blastfurnace: [
    { id: "blast", name: "Blast", options: [
      { id: "cold", name: "Cold blast", cost: {}, life: 9999, spares: 0, note: "Air blown in as it comes." },
      { id: "hot", name: "Hot-blast stoves", requires: "hot_blast", cost: { bricks: 60, metal: 30 }, life: 300, spares: 3, heat: 100, fuel: 0.65, note: "Neilson's iron pipes over a fire heat the blast to about 150 °C: hotter, and a third less fuel." },
      { id: "cowper", name: "Cowper stoves", requires: "open_hearth", cost: { bricks: 120, metal: 40 }, life: 600, spares: 4, heat: 200, fuel: 0.55, note: "Tall towers of firebrick checkerwork, heated by the furnace's own gas and then blown through: the blast goes in at 800 °C." },
    ] },
    { id: "hearth", name: "Hearth", options: [
      { id: "firebrick", name: "Firebrick hearth", cost: { bricks: 30 }, life: 200, spares: 3, note: "Fireclay brick under the molten iron. Slowly eaten away." },
      { id: "carbon", name: "Carbon blocks", requires: "byproduct_ovens", cost: { coke: 40, bricks: 20 }, life: 800, spares: 4, heat: 30, note: "Baked carbon doesn't dissolve in slag: a hearth that lasts a whole campaign." },
    ] },
    { id: "charging", name: "Charging", options: [
      { id: "barrows", name: "Barrows", cost: {}, life: 9999, spares: 0, note: "Fillers wheel ore, fuel and flux across the bridge to the top." },
      { id: "skip", name: "Skip hoist", requires: "steam_power", cost: { metal: 40, wood: 20 }, life: 300, spares: 2, speed: 1.3, note: "Cars run up an incline to tip the charge in." },
    ] },
  ],
  furnace: [
    { id: "lining", name: "Lining", options: [
      { id: "clay", name: "Clay lining", cost: { clay: 15 }, life: 40, spares: 1, note: "Clay daubed inside the shaft. Burns away and has to be relined every few weeks of work." },
      { id: "firebrick", name: "Firebrick lining", requires: "refractories", cost: { bricks: 25, clay: 20 }, life: 160, spares: 3, heat: 60, note: "Bricks of fireclay, rich in alumina: they stand 1,600 °C and last years." },
      { id: "alumina", name: "Alumina brick lining", requires: "alumina_ceramics", cost: { alumina: 30, bricks: 10 }, life: 400, spares: 3, heat: 90, note: "90% alumina brick fired at 1,700 °C: stands 1,800 °C and resists slag, so it lasts more than twice as long as fireclay." },
    ] },
    { id: "blast", name: "Blast", options: [
      { id: "draught", name: "Natural draught", cost: {}, life: 9999, spares: 0, note: "Air drawn in through the tuyères by the fire itself." },
      { id: "bellows", name: "Twin bellows", requires: "bellows", cost: { fiber: 20, wood: 20 }, life: 60, spares: 1, speed: 1.15, note: "Two leather bellows worked in turn, so the blast never stops." },
      { id: "tubs", name: "Blowing tubs", requires: "millwrighting", cost: { wood: 50, metal: 20 }, life: 150, spares: 2, speed: 1.3, heat: 40, note: "Wooden pistons in cylinders driven from a wheel: a steady, strong blast." },
    ] },
    { id: "stack", name: "Shaft", options: [
      { id: "low", name: "Low shaft", cost: {}, life: 9999, spares: 0, note: "About man-high. Easy to work, wasteful of fuel." },
      { id: "tall", name: "Tall shaft", requires: "engineering", cost: { bricks: 40, stones: 40 }, life: 400, spares: 2, speed: 1.2, fuel: 0.85, risk: 1.3, note: "Twice as tall: the ore is heated longer on the way down and less fuel is wasted, but hot metal can break out." },
    ] },
  ],
  kiln: [
    { id: "type", name: "Kiln", options: [
      { id: "updraught", name: "Updraught kiln", cost: {}, life: 9999, spares: 0, note: "Fire below, bricks above, heat out of the top." },
      { id: "downdraught", name: "Downdraught kiln", requires: "engineering", cost: { bricks: 40 }, life: 300, spares: 2, speed: 1.1, fuel: 0.75, note: "A domed roof turns the hot gases back down through the bricks: more even, less fuel." },
      { id: "hoffmann", name: "Hoffmann ring kiln", requires: "steam_power", cost: { bricks: 120, metal: 20 }, life: 600, spares: 3, speed: 1.8, fuel: 0.4, note: "A ring of chambers fired in turn, the fire moving round day and night. About a third of the fuel." },
    ] },
    { id: "prep", name: "Clay preparation", options: [
      { id: "feet", name: "Trodden by foot", cost: {}, life: 9999, spares: 0, note: "Clay and water mixed by treading." },
      { id: "pugmill", name: "Pug mill", requires: "the_wheel", cost: { wood: 30, metal: 5 }, life: 120, spares: 1, speed: 1.15, note: "Blades on a turning shaft knead the clay. Horse- or wheel-driven." },
    ] },
  ],
  steamengine: [
    { id: "boiler", name: "Boiler", options: [
      { id: "haystack", name: "Haystack boiler", cost: {}, life: 90, spares: 2, note: "A copper dome over the fire. Weak seams." },
      { id: "wagon", name: "Wagon boiler", requires: "watt_engine", cost: { metal: 40 }, life: 140, spares: 3, eff: 1.1, risk: 0.7, note: "A long riveted iron box with the fire under it." },
      { id: "cornish", name: "Cornish boiler", requires: "high_pressure_steam", cost: { steel: 40 }, life: 220, spares: 3, eff: 1.3, risk: 0.5, note: "A cylinder with the fire in a tube running through the water: more heat gets into the steam." },
    ] },
    { id: "valve", name: "Safety valve", options: [
      { id: "lever", name: "Weighted lever valve", cost: {}, life: 9999, spares: 0, note: "A weight on a lever holds the valve shut. Stokers sometimes hung more weight on it, or tied it down." },
      { id: "spring", name: "Spring-balance valve", requires: "watt_engine", cost: { metal: 5, copper: 5 }, life: 200, spares: 1, risk: 0.6, note: "A spring instead of a weight: it can't be jammed by a shaken engine." },
      { id: "lockup", name: "Lock-up safety valve", requires: "high_pressure_steam", cost: { steel: 10, copper: 5 }, life: 400, spares: 1, risk: 0.35, note: "Ramsbottom's valve (1856), sealed so nobody can tamper with it." },
    ] },
    // Green's economiser (1845): banks of iron tubes in the flue warm the feedwater with heat that
    // would go up the chimney; with a counterflow effectiveness near 0.5 it saved 5–10% of the coal.
    { id: "feed", name: "Feedwater", options: [
      { id: "cold", name: "Cold feed", cost: {}, life: 9999, spares: 0, note: "Water pumped straight from the cistern into the boiler." },
      { id: "economiser", name: "Economiser", requires: "feedwater_heating", cost: { metal: 50, bricks: 20 }, life: 250, spares: 2, eff: 1.07, note: "Iron tubes in the flue: the hot gases warm the feedwater on its way in, about 7% less fuel." },
    ] },
  ],
  windmill: [
    { id: "sails", name: "Sails", options: [
      { id: "common", name: "Common sails", cost: {}, life: 120, spares: 1, note: "Cloth spread on lattice frames, reefed by hand. The miller stops the mill in a gale." },
      { id: "spring", name: "Spring sails", requires: "millwrighting", cost: { wood: 20, metal: 10 }, life: 200, spares: 2, out: 1.05, furl: 20, note: "Meikle's shutters (1772) held by springs: they open in gusts by themselves." },
      { id: "patent", name: "Patent sails", requires: "watt_engine", cost: { metal: 30 }, life: 300, spares: 2, out: 1.1, furl: 25, note: "Cubitt's shutters (1807), all linked to a rod through the windshaft and set from the ground while the mill turns." },
    ] },
    { id: "winding", name: "Winding", options: [
      { id: "tailpole", name: "Tailpole", cost: {}, life: 9999, spares: 0, out: 0.85, note: "The miller pushes the whole cap round into the wind by hand. Often a little off." },
      { id: "fantail", name: "Fantail", requires: "millwrighting", cost: { wood: 20, metal: 10 }, life: 200, spares: 1, note: "Lee's small rear windmill (1745) turns the cap by itself whenever the wind shifts." },
    ] },
  ],
  waterwheel: [
    { id: "wheel", name: "Wheel", options: [
      { id: "wood", name: "Wooden wheel", cost: {}, life: 300, spares: 2, note: "Oak spokes and elm paddles. Rots where it stays wet." },
      { id: "iron", name: "Iron wheel", requires: "millwrighting", cost: { metal: 60 }, life: 900, spares: 3, out: 1.15, note: "Smeaton's cast-iron wheels (from 1769): true-running, tight buckets, less water wasted." },
    ] },
    { id: "gearing", name: "Gearing", options: [
      { id: "cogs", name: "Wooden cogs", cost: {}, life: 150, spares: 1, note: "Applewood teeth on a pit wheel. They wear and are replaced one by one." },
      { id: "irongear", name: "Iron gearing", requires: "engineering", cost: { metal: 20 }, life: 600, spares: 1, out: 1.08, note: "Cast-iron gears lose less to friction." },
    ] },
  ],
  // Computers: the switching element sets speed, power and how often it fails (see science/electronics.ts);
  // the memory sets how much of the time goes on useful work. Tubes that fail are replaced from stock.
  computer: [
    { id: "switching", name: "Switching", options: [
      { id: "relay", name: "Relays", cost: {}, life: 400, spares: 2, note: "3,500 telephone relays clicking open and shut (Harvard Mark I, 1944): three additions a second on about 5 kW. Contacts wear and pit." },
      { id: "tube", name: "Vacuum tubes", requires: "vacuum_tubes", cost: { tubes: 524, copper: 60 }, life: 9999, spares: 0, note: "17,468 tubes (ENIAC, 1946): 5,000 additions a second, but 150 kW of heaters and a tube burning out every two days. Each is found and swapped from the stock of tubes." },
      { id: "transistor", name: "Transistors", requires: "transistors", cost: { chips: 25, copper: 20 }, life: 9999, spares: 0, note: "About 50,000 germanium transistors on plug-in cards (IBM 7090, 1959): an addition in 4.4 microseconds on a fifth of ENIAC's power, and they rarely fail." },
      { id: "ic", name: "Integrated circuits", requires: "computers", cost: { chips: 12 }, life: 9999, spares: 0, note: "A few hundred chips, each holding dozens of transistors (1970s minicomputer): a million additions a second on 2 kW, in a cabinet." },
    ] },
    { id: "memory", name: "Program", options: [
      { id: "tape", name: "Punched paper tape", cost: {}, life: 200, spares: 1, note: "Instructions read from a loop of tape, about twenty a second at best: plenty for relays, but a fast machine waits on the reader. The reader wears." },
      { id: "plugboard", name: "Plugboards", requires: "vacuum_tubes", cost: { copper: 30 }, life: 9999, spares: 0, note: "The program is wired in with patch cords and switches (ENIAC): runs at full speed, but each new problem takes days of rewiring. Useful work only 40% of the time." },
      { id: "delayline", name: "Mercury delay lines", requires: "stored_program", cost: { tubes: 30, steel: 30 }, life: 300, spares: 2, note: "Words circulate as sound pulses in tanks of mercury kept at 40 °C (EDSAC, 1949). The program sits in memory; tanks need re-tuning now and then." },
      { id: "core", name: "Magnetic cores", requires: "core_memory", cost: { copper: 40, steel: 10 }, life: 9999, spares: 0, note: "Thousands of ferrite rings on a grid of wires (Whirlwind, 1953): fast, reliable, and it keeps the program with the power off." },
    ] },
  ],
  mineshaft: [
    { id: "winding", name: "Winding", options: [
      { id: "windlass", name: "Hand windlass", cost: {}, life: 9999, spares: 0, note: "Two men on a crank haul the kibble up." },
      { id: "whim", name: "Horse whim", requires: "horse_gin", cost: { wood: 40 }, life: 200, spares: 1, speed: 1.25, note: "A horse walking a circle winds the rope on a drum." },
      { id: "winder", name: "Steam winding engine", requires: "steam_power", cost: { metal: 40, bricks: 20 }, life: 300, spares: 2, speed: 1.6, note: "A small engine at the shaft head: fast and tireless." },
    ] },
    { id: "lining", name: "Shaft lining", options: [
      { id: "timber", name: "Square-set timbering", cost: {}, life: 9999, spares: 0, note: "Timber frames set as the shaft goes down. Rots in a few decades." },
      { id: "walled", name: "Stone-walled shaft", requires: "lime_mortar", cost: { stones: 80, lime: 10 }, life: 9999, spares: 0, risk: 0.6, timber: 0.5, note: "Masonry in lime mortar: half the timber, and far fewer falls of rock." },
    ] },
  ],
};

/** what a part's default (first) option is in each slot */
export function defaultParts(kind: string) {
  return Object.fromEntries((DESIGNS[kind] ?? []).map((s) => [s.id, s.options[0].id]));
}
export function partOf(kind: string, slot: string, id: string) {
  return DESIGNS[kind]?.find((s) => s.id === slot)?.options.find((o) => o.id === id);
}
/** minutes of work to fit a part */
export const FIT_WORK = 240;
/** a worn part (under this condition) slows its machine */
export const WORN = 0.2;

/** Accidents and what inquiries found. Each finding cuts that kind of accident by a quarter (up to four). */
export interface Lesson { cause: string; name: string; findings: string[] }
export const LESSONS: Lesson[] = [
  { cause: "felling", name: "Felling trees", findings: ["Shout a warning and clear the fall zone twice the tree's height.", "Cut a notch on the side it should fall to, then a back cut.", "Never work under a hung-up tree.", "Keep axes sharp: a blunt axe glances off."] },
  { cause: "mining", name: "Mining", findings: ["Bar down loose rock from the roof before working under it.", "Set props close behind the face.", "Keep the ladders and ropes in good order and check them each shift.", "No one works alone underground."] },
  { cause: "firedamp", name: "Firedamp", findings: ["Test for gas before the shift with a flame, from a safe distance.", "Keep air doors shut so the draught sweeps every working.", "Ban open flames where gas has been found.", "Water the coal dust so a small blast can't spread."] },
  { cause: "furnace", name: "Furnaces and kilns", findings: ["Keep water away from molten metal: it turns to steam and throws metal out.", "Dry new linings slowly before the first heat.", "Leather aprons and boots at the tap hole.", "Check the hearth wall for hot spots each day."] },
  { cause: "boiler", name: "Boilers", findings: ["The safety valve had been tied down. Inspect valves every week.", "Scale inside the boiler let the plates overheat. Blow down the boiler daily.", "Corroded seams: test new and old boilers with water at one and a half times working pressure.", "Low water uncovered the crown of the firebox. Fit a water gauge and fusible plug."] },
  { cause: "collapse", name: "Building collapses", findings: ["Mend roofs before the timbers below rot.", "Check walls for cracks after floods.", "Don't build heavy on soft wet ground without footings.", "Keep people out of buildings near the end of their life."] },
  { cause: "chemicals", name: "Acids and fumes", findings: ["Pour acid into water, never water into acid.", "Goggles, rubber gloves and an apron for anyone carrying acid.", "Vent the roasting furnaces and keep people upwind of the chambers.", "Keep a tank of clean water by every vat to wash off splashes."] },
  { cause: "work", name: "Workshops and other work", findings: ["Guard moving shafts and belts.", "Keep the floors clear and swept.", "Teach newcomers the job before they work alone.", "Rest the tired: most accidents happen late in a long shift."] },
];
export const LESSON = Object.fromEntries(LESSONS.map((l) => [l.cause, l])) as Record<string, Lesson>;
/** which kind of accident each job has */
export const JOB_CAUSE: Record<string, string> = {
  woodcutter: "felling", miner: "mining", shaftminer: "mining", coalminer: "mining", quarrier: "mining", moonminer: "mining",
  smelter: "furnace", furnaceman: "furnace", coker: "furnace", brickmaker: "furnace", glassmaker: "furnace", chemist: "chemicals", limeburner: "furnace", collier: "furnace", steelworker: "furnace", engineman: "boiler",
};
/** knowledge an inquiry costs, by how many have been held into that cause before */
export const INQUIRY_COST = [40, 80, 160, 320];
