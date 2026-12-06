// Petroleum: what crude oil is made of and what a refinery gets from it.
// Each region's crude is a real benchmark grade, with approximate straight-run yields by boiling
// range: gas and LPG (below 30 °C), naphtha and kerosene, the light fuels (30–250 °C), gas oil
// or diesel (250–350 °C), and the residue (above 350 °C). API gravity and sulfur are from
// published assays, rounded (Speight, The Chemistry and Technology of Petroleum, 5th ed., 2014;
// producers' assay sheets). Specific gravity = 141.5 / (API + 131.5).
// Cracking: thermal (Burton, 1913) turns about a third of gas oil into gasoline; catalytic
// (Houdry, 1937; fluid catalytic cracking, 1942) about half or more (Gary & Handwerk, Petroleum
// Refining, 5th ed., 2007). Lower heating values: methane 50.0, gasoline 43.4, diesel 42.6, heavy
// fuel oil 40.4 MJ/kg (Engineering Toolbox / IEA).

export interface Cuts { gas: number; fuel: number; diesel: number; fueloil: number }
export interface Crude { id: string; name: string; api: number; sulfur: number; cuts: Cuts; note: string }
export const CRUDES: Record<string, Crude> = {
  wti: { id: "wti", name: "West Texas Intermediate", api: 39.6, sulfur: 0.24, cuts: { gas: 0.03, fuel: 0.45, diesel: 0.30, fueloil: 0.22 }, note: "Light and sweet: lots of gasoline, little sulfur." },
  brent: { id: "brent", name: "Brent (North Sea)", api: 38.3, sulfur: 0.37, cuts: { gas: 0.025, fuel: 0.40, diesel: 0.30, fueloil: 0.275 }, note: "The world's price benchmark." },
  arab: { id: "arab", name: "Arab Light", api: 33.4, sulfur: 1.8, cuts: { gas: 0.02, fuel: 0.35, diesel: 0.28, fueloil: 0.35 }, note: "Medium and sour: more residue, and sulfur to take out." },
  suez: { id: "suez", name: "Gulf of Suez blend", api: 30.4, sulfur: 1.6, cuts: { gas: 0.02, fuel: 0.31, diesel: 0.27, fueloil: 0.40 }, note: "Egypt's medium sour crude." },
  urals: { id: "urals", name: "Urals", api: 31.7, sulfur: 1.35, cuts: { gas: 0.02, fuel: 0.32, diesel: 0.28, fueloil: 0.38 }, note: "Medium sour, from western Siberia and the Volga." },
  minas: { id: "minas", name: "Minas (Sumatra)", api: 35.0, sulfur: 0.08, cuts: { gas: 0.01, fuel: 0.24, diesel: 0.30, fueloil: 0.45 }, note: "Waxy and almost sulfur-free: solid at room temperature." },
  albert: { id: "albert", name: "Lake Albert (Uganda)", api: 32.0, sulfur: 0.15, cuts: { gas: 0.01, fuel: 0.22, diesel: 0.29, fueloil: 0.48 }, note: "Very waxy: the pipeline to the coast has to be heated." },
  oriente: { id: "oriente", name: "Oriente (Ecuador)", api: 24.0, sulfur: 1.5, cuts: { gas: 0.01, fuel: 0.24, diesel: 0.24, fueloil: 0.51 }, note: "Heavy and sour, from the Amazon basin." },
  gippsland: { id: "gippsland", name: "Gippsland (Bass Strait)", api: 47.0, sulfur: 0.1, cuts: { gas: 0.05, fuel: 0.55, diesel: 0.27, fueloil: 0.13 }, note: "Very light: most of it is light fuel already." },
};
/** the crude found near each starting place */
export const LOCATION_CRUDE: Record<string, string> = { plains: "wti", thames: "brent", aegean: "arab", nile: "suez", taiga: "urals", kyoto: "minas", rift: "albert", amazon: "oriente", andes: "oriente", outback: "gippsland" };
export const REF_CRUDE = CRUDES.brent;
export function specificGravity(api: number) { return 141.5 / (api + 131.5); }
/** heating values, MJ/kg (lower) */
export const PETRO_MJ = { gas: 50.0, fuel: 43.4, diesel: 42.6, fueloil: 40.4 };
/** associated gas from an oil well: about 500 cubic feet per barrel, kg of gas per kg of oil */
export const GAS_OIL_RATIO = 0.075;

// v0.95: reservoir drive. A new well flows on the pressure of the gas and water in the rock; as oil comes out the
// pressure falls and the flow dies away. Left to flow by itself a field gives up only 5–25% of the oil in place
// ("primary recovery"); beam pumps lifting from the bottom of the hole carry it on, and pumping water into the
// rock to push the oil to the wells ("waterflooding", Bradford field, Pennsylvania, from the 1880s, general by
// the 1930s) takes total recovery to 30–50% (Craft and Hawkins, Applied Petroleum Reservoir Engineering, 1991;
// Ahmed, Reservoir Engineering Handbook, 2010). Each seep's oil counts as what the best methods here could recover.
/** share of each seep's oil that flows, that pumps can lift, and that a waterflood pushes out */
export const RECOVERY = { flowing: 0.4, pumped: 0.7, flooded: 1 };
/** how much of a seep's oil the colony's methods can get out */
export function recoveryLimit(has: (t: string) => boolean) { return has("waterflooding") ? RECOVERY.flooded : has("beam_pumps") ? RECOVERY.pumped : RECOVERY.flowing; }
/** the well's flow against a fresh one: falls with the pressure as the recoverable oil runs down (a pump holds
 *  it up better than the rock's own pressure does) */
export function wellFlow(recovered: number, limit: number, pumped: boolean) {
  if (recovered >= limit) return 0;
  const left = 1 - recovered / limit;
  return pumped ? 0.5 + 0.5 * left : 0.25 + 0.75 * left;
}

// v0.175: how a well is drilled. Drake's well (1859) was punched by a cable-tool rig: a heavy bit lifted and
// dropped by a steam engine, a metre or two a day in hard rock. The rotary rig (Spindletop, 1901) turns a bit at
// the bottom of a pipe and pumps mud down it to carry the cuttings up and hold the pressure back, drilling several
// times faster; Hughes' two-cone rock bit (1909) let it chew through hard rock as well. Either rig needs an engine:
// a steam engine on coal, later a diesel or gas engine on refined fuel. Without its fuel, a rig stands still and
// the crew pump by hand. Blowouts (the Lucas gusher ran nine days) became rare once mud weight held the pressure
// and a ram preventer could close the well (Cameron, 1922).
/** how fast a rig makes hole and brings oil in, against hand pumping */
export const RIG_SPEED = { hand: 1, cable: 1.4, rotary: 2.0 };
/** a rotary rig with mud and with a roller-cone bit */
export const MUD_SPEED = 1.15, CONE_SPEED = 1.2;
/** engine fuel a rig burns a day per driller: coal under a steam boiler, or refined fuel in an engine (kg) */
export const RIG_COAL_DAY = 4, RIG_FUEL_DAY = 1.2;
/** blowout risk with weighted mud, and with a preventer */
export const MUD_BLOWOUT = 0.7, BOP_BLOWOUT = 0.3;
export type Rig = keyof typeof RIG_SPEED;
export function rigKind(has: (t: string) => boolean): Rig { return has("rotary_drilling") ? "rotary" : has("cable_tool_drilling") ? "cable" : "hand"; }
export function rigSpeed(has: (t: string) => boolean, powered: boolean) {
  const k = rigKind(has);
  if (k === "hand" || !powered) return RIG_SPEED.hand;
  return RIG_SPEED[k] * (k === "rotary" && has("drilling_mud") ? MUD_SPEED : 1) * (k === "rotary" && has("tricone_bit") ? CONE_SPEED : 1);
}
export function blowoutRisk(has: (t: string) => boolean) { return (has("drilling_mud") ? MUD_BLOWOUT : 1) * (has("blowout_preventer") ? BOP_BLOWOUT : 1); }
