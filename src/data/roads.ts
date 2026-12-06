// Roads and carts. Walking speeds follow Tobler's hiking function (Tobler 1993): travel off a path is
// about 3/5 the speed of travel on one, and mud halves it again. Loads follow pre-industrial
// figures: a person carries about 15–25 kg, a handcart 50–100 kg, an ox cart 500 kg or more at
// about 3 km/h instead of a walker's 5 km/h (Lay, Ways of the World: A History of the World's Roads
// and of the Vehicles that Used Them, 1992).
import type { Amounts } from "./types";

export interface RoadKind {
  id: number;
  key: string;
  name: string;
  description: string;
  /** walking speed compared with open ground */
  speed: number;
  /** how much of the mud slowdown still applies (0 = none: a drained road) */
  mud: number;
  /** cost per tile */
  cost: Amounts;
  requires?: string;
  /** made by feet, not by hand */
  worn?: boolean;
  /** laid over water instead of land */
  bridge?: boolean;
  /** rails: wagons and locomotives run on it */
  rail?: "wood" | "steel" | "canal";
  color: string;
  edge: string;
}

export const ROADS: RoadKind[] = [
  { id: 0, key: "none", name: "Open ground", description: "", speed: 1, mud: 1, cost: {}, color: "", edge: "" },
  { id: 1, key: "path", name: "Footpath", description: "Worn into the ground by feet wherever people walk a lot. A little faster than open ground, but it turns to mud in the rain.", speed: 1.15, mud: 0.8, cost: {}, worn: true, color: "rgba(150,120,80,.55)", edge: "rgba(110,86,56,.35)" },
  { id: 2, key: "gravel", name: "Gravel road", description: "A raised bed of packed stones and gravel with ditches on both sides, so it drains. 35% faster than open ground and never muddy. Crushed slag works as well as stone.", speed: 1.35, mud: 0, cost: { stones: 4 }, requires: "road_building", color: "#9a9384", edge: "#6f6a5e" },
  { id: 4, key: "bridge_timber", name: "Timber bridge", description: "Oak beams on posts driven into the riverbed. Reaches 3 tiles out from a bank. A big flood can carry it away.", speed: 1.2, mud: 0, cost: { wood: 12 }, requires: "timber_bridges", bridge: true, color: "#8a6a42", edge: "#5a4228" },
  { id: 5, key: "bridge_stone", name: "Stone arch bridge", description: "Voussoirs in lime mortar: every stone in compression, the way Roman bridges still stand. Reaches 6 tiles from a bank.", speed: 1.3, mud: 0, cost: { stones: 12, lime: 3 }, requires: "stone_arches", bridge: true, color: "#b8b0a2", edge: "#7a7266" },
  { id: 6, key: "bridge_steel", name: "Steel truss bridge", description: "Riveted steel trusses that can cross any river.", speed: 1.4, mud: 0, cost: { steel: 5 }, requires: "steel_bridges", bridge: true, color: "#7c8794", edge: "#4a535e" },
  { id: 7, key: "wagonway", name: "Wagonway", description: "Oak rails pinned to sleepers, as in the Newcastle coal country from the 1600s. A horse pulls two and a half tonnes on it. About 300 kg of timber for each 10 m.", speed: 1, mud: 0.5, cost: { wood: 300 }, requires: "wagonways", rail: "wood", color: "#7a6448", edge: "#5a4632" },
  { id: 8, key: "rail", name: "Railway", description: "Two lines of 15 kg/m steel rail on timber sleepers and stone ballast. Locomotives need it; horse wagons run on it too. About 300 kg of steel and 100 kg of timber for each 10 m.", speed: 1, mud: 0.5, cost: { steel: 300, wood: 100, stones: 50 }, requires: "railways", rail: "steel", color: "#8a8478", edge: "#5e5a52" },
  { id: 3, key: "paved", name: "Paved road", description: "Fitted stone and brick over a gravel bed, like a Roman road. 50% faster than open ground and never muddy.", speed: 1.5, mud: 0, cost: { stones: 4, bricks: 2 }, requires: "paving", color: "#b3a89a", edge: "#7d7468" },
  // v0.65: the first and the last roads
  { id: 9, key: "asphalt", name: "Asphalt road", description: "Crushed stone bound with bitumen, the heaviest cut of the still, and rolled smooth (tarmac). 60% faster than open ground, never muddy, and the lowest rolling resistance for lorries.", speed: 1.6, mud: 0, cost: { stones: 3, fueloil: 2 }, requires: "asphalt_roads", color: "#4a4c50", edge: "#2e3034" },
  { id: 10, key: "concrete", name: "Concrete road", description: "Slabs of Portland cement concrete poured over a gravel bed, with joints so they can expand in summer. 60% faster than open ground and lasts for decades.", speed: 1.6, mud: 0, cost: { cement: 3, stones: 2 }, requires: "concrete", color: "#c4c2bc", edge: "#8e8c86" },
  { id: 12, key: "canal", name: "Canal", description: "A channel dug to a level, lined with puddled clay and fed from the river, with a towpath beside it: one horse draws a 25-tonne boat (the Bridgewater Canal, 1761). Must join a river, lake or another stretch of canal. Haulers take a narrowboat when a canal runs from a works to a store.", speed: 1, mud: 0, cost: { clay: 30, bricks: 6, stones: 4 }, requires: "canals", rail: "canal", color: "#3f6f96", edge: "#7a6a52" },
  { id: 11, key: "trackway", name: "Timber trackway", description: "Split planks pegged end to end on crossed poles, laid over wet ground (the Sweet Track across the Somerset Levels, 3807 BC by its tree rings). 20% faster than open ground and keeps feet out of most of the mud.", speed: 1.2, mud: 0.25, cost: { wood: 5 }, requires: "timber_trackways", color: "#9a7448", edge: "#6a4c2c" },
];
ROADS.sort((a, b) => a.id - b.id);
export const ROAD_BY_KEY = Object.fromEntries(ROADS.map((r) => [r.key, r])) as Record<string, RoadKind>;

/** footsteps on one tile before it wears into a path */
export const WEAR_TO_PATH = 60;

/** What a hauler can move in one trip, kg, and how fast they go doing it. */
export const CARTS = {
  none: { load: 15, speed: 1, mud: 0, name: "by hand" },
  handcart: { load: 60, speed: 0.95, mud: 0.3, name: "with a handcart" },
  oxcart: { load: 160, speed: 0.6, mud: 0.2, name: "with an ox cart" },
};
