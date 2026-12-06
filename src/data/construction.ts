// What buildings are made of, how strong that is, what the ground under them can carry, and how
// fast they wear out.
// Strengths: compressive and tensile strength of structural materials (Gordon, Structures, or Why
// Things Don't Fall Down, 1978; Wood Handbook FPL-GTR-190, 2010, for oak parallel to grain; Lourenço,
// masonry; Lea's Chemistry of Cement and Concrete, 4th ed., 1998; EN 10025 for S235 structural steel).
// Ground: presumed allowable bearing values, BS 8004:1986 Table 1 (igneous rock 10,000 kPa, hard
// limestone and sandstone 4,000, slates 3,000, hard shales 2,000, loose sand and gravel under 200),
// halved where the water table is high (Terzaghi, Peck & Mesri, Soil Mechanics in Engineering Practice, 1996).
// Lifetimes: typical service lives without upkeep (timber on the ground a few decades, dry stone
// and brick centuries; lime-mortared masonry lasts longest).
import type { Amounts } from "./types";

export interface BuildMaterial {
  id: string;
  name: string;
  /** compressive strength, MPa */
  compress: number;
  /** tensile strength, MPa */
  tension: number;
  /** kg/m³ */
  density: number;
  facts: string;
}
export const BUILD_MATERIALS: BuildMaterial[] = [
  { id: "timber", name: "Oak timber", compress: 50, tension: 90, density: 700, facts: "Strong along the grain both ways, which is why beams and bridges were wooden for millennia. Rots where it stays damp: ground contact is its enemy." },
  { id: "drystone", name: "Dry-laid stone", compress: 5, tension: 0, density: 2200, facts: "Stones stacked with mud or nothing between them. The stone itself is far stronger; the wall is only as good as its joints." },
  { id: "brick", name: "Fired brick in mud mortar", compress: 8, tension: 0.1, density: 1900, facts: "Bricks fired at about 1,000 °C reach 20–40 MPa, but mud mortar washes out of the joints." },
  { id: "lime", name: "Masonry in lime mortar", compress: 12, tension: 0.3, density: 2000, facts: "Lime putty hardens over months by taking CO2 back from the air, turning into limestone again between the stones. Roman walls still stand on it." },
  { id: "concrete", name: "Portland cement concrete", compress: 30, tension: 3, density: 2400, facts: "Cement made by burning limestone and clay at 1,450 °C sets by reacting with water, even under water. Strong in compression, weak in tension until steel bars are cast into it." },
  { id: "steel", name: "Structural steel", compress: 235, tension: 360, density: 7850, facts: "Yields at about 235 MPa and breaks at about 360. A frame of steel can carry ten storeys on a footprint stone could barely hold three on." },
];
export const BUILD_MATERIAL = Object.fromEntries(BUILD_MATERIALS.map((m) => [m.id, m])) as Record<string, BuildMaterial>;

/** How each kind of building stands: what holds it up, how hard it presses on the ground (kPa), and its life in years with no upkeep. */
export interface Structure { kind: "timber" | "stone" | "brick" | "steel"; load: number; life: number }
export const STRUCTURE: Record<string, Structure> = {
  leanto: { kind: "timber", load: 1, life: 3 },
  hut: { kind: "timber", load: 3, life: 20 },
  naturalist: { kind: "timber", load: 3, life: 20 },
  rootcellar: { kind: "stone", load: 25, life: 150 },
  apiary: { kind: "timber", load: 2, life: 8 },
  fissionplant: { kind: "steel", load: 150, life: 60 },
  reprocessingplant: { kind: "steel", load: 120, life: 50 },
  enrichmentplant: { kind: "steel", load: 80, life: 40 },
  uraniummill: { kind: "steel", load: 60, life: 40 },
  balloonfield: { kind: "timber", load: 3, life: 25 },
  well: { kind: "stone", load: 20, life: 200 },
  aqueduct: { kind: "stone", load: 40, life: 300 },
  mineshaft: { kind: "timber", load: 10, life: 25 },
  granary: { kind: "timber", load: 15, life: 40 },
  waterwheel: { kind: "timber", load: 12, life: 30 },
  windmill: { kind: "timber", load: 20, life: 40 },
  steamengine: { kind: "brick", load: 60, life: 50 },
  workshop: { kind: "timber", load: 15, life: 40 },
  saltern: { kind: "stone", load: 20, life: 60 },
  cokeoven: { kind: "brick", load: 50, life: 40 },
  waterworks: { kind: "brick", load: 50, life: 80 },
  powerstation: { kind: "brick", load: 120, life: 60 },
  batteries: { kind: "brick", load: 90, life: 40 },
  airsep: { kind: "brick", load: 80, life: 40 },
  trackingdish: { kind: "steel", load: 60, life: 50 },
  cellhouse: { kind: "brick", load: 80, life: 50 },
  garage: { kind: "brick", load: 60, life: 50 },
  clinic: { kind: "timber", load: 5, life: 25 },
  valveworks: { kind: "brick", load: 30, life: 50 },
  computer: { kind: "brick", load: 40, life: 50 },
  bauxitepit: { kind: "timber", load: 5, life: 25 },
  aluminaworks: { kind: "brick", load: 90, life: 40 },
  potline: { kind: "brick", load: 110, life: 40 },
  krollplant: { kind: "steel", load: 100, life: 40 },
  arcfurnace: { kind: "brick", load: 90, life: 40 },
  stones: { kind: "stone", load: 5, life: 500 },
  henge: { kind: "stone", load: 8, life: 1000 },
  siemensreactor: { kind: "steel", load: 80, life: 40 },
  pharmacy: { kind: "brick", load: 40, life: 50 },
  engineshed: { kind: "brick", load: 90, life: 60 },
  ammoniaplant: { kind: "steel", load: 110, life: 40 },
  tank: { kind: "brick", load: 120, life: 60 },
  coolingtower: { kind: "timber", load: 25, life: 30 },
  blastfurnace: { kind: "stone", load: 140, life: 60 },
  ashery: { kind: "timber", load: 10, life: 30 },
  glassworks: { kind: "brick", load: 45, life: 50 },
  chemworks: { kind: "brick", load: 60, life: 60 },
  kiln: { kind: "stone", load: 40, life: 60 },
  house: { kind: "brick", load: 30, life: 100 },
  library: { kind: "brick", load: 50, life: 120 },
  clamp: { kind: "timber", load: 10, life: 10 },
  knapfloor: { kind: "timber", load: 4, life: 40 },
  fibreshelter: { kind: "timber", load: 3, life: 8 },
  huntbench: { kind: "timber", load: 3, life: 12 },
  threshfloor: { kind: "timber", load: 4, life: 30 },
  hiderack: { kind: "timber", load: 4, life: 15 },
  smokerack: { kind: "timber", load: 4, life: 12 },
  dairy: { kind: "timber", load: 8, life: 30 },
  flaxyard: { kind: "timber", load: 5, life: 20 },
  furnace: { kind: "stone", load: 60, life: 40 },
  warehouse: { kind: "brick", load: 40, life: 100 },
  limekiln: { kind: "stone", load: 70, life: 60 },
  steelmill: { kind: "steel", load: 150, life: 80 },
  apartment: { kind: "steel", load: 120, life: 80 },
  refinery: { kind: "steel", load: 130, life: 60 },
  chipfab: { kind: "steel", load: 90, life: 60 },
  lab: { kind: "steel", load: 70, life: 80 },
  launchpad: { kind: "steel", load: 300, life: 60 },
};
export const STRUCTURE_NAME: Record<Structure["kind"], string> = { timber: "Timber frame", stone: "Stone", brick: "Brick", steel: "Steel frame" };

/** Allowable bearing pressure of the ground over each rock, kPa (BS 8004). */
export const BEARING: Record<string, number> = {
  alluvium: 150, shale: 800, slate: 3000, sandstone: 4000, limestone: 4000, marble: 4000, basalt: 10000, granite: 10000, gneiss: 10000,
};
/** within this many tiles of a river or lake the ground is waterlogged and carries half */
export const WET_GROUND = 2;

/** Lime for mortar per unit of stone or brick in a building (about 1 part lime to 5 of masonry by mass). */
export const MORTAR_LIME = 0.2;

/** Bridges are kinds of road laid over water. Longest unsupported span in tiles from the bank. */
export const BRIDGE_SPAN: Record<string, number> = { bridge_timber: 3, bridge_stone: 6, bridge_steel: 40 };
/** chance a flood carries each bridge tile away */
export const BRIDGE_WASHOUT: Record<string, number> = { bridge_timber: 0.3, bridge_stone: 0.03, bridge_steel: 0 };
export const BRIDGE_COST: Record<string, Amounts> = { bridge_timber: { wood: 12 }, bridge_stone: { stones: 12, lime: 3 }, bridge_steel: { steel: 5 } };
