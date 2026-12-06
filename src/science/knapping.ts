// v0.125: stone edges wear out. A flint edge dulls with use and has to be retouched or replaced, so a stone-tool
// people spend part of every day knapping, and use up stone doing it. How much edge a kilogram of flint gives
// depends on the method. Leroi-Gourhan (Le Geste et la Parole, 1964) put it at 10 cm for a pebble tool, 40 cm for
// a hand axe, 2 m for Levallois flakes and 6 to 20 m for blades. Experiments since (Dogandžić et al., PLoS ONE
// 2015; Muller and Clarkson, PLoS ONE 2016) found the later gains far smaller than that: blades give more edge
// per kilogram than flakes, but by tens of percent, not tenfold. We use the measured, modest steps. Iron holds an
// edge and is sharpened on a whetstone in minutes: knapping stops.

/** metres of working edge a person wears out in a day */
export const EDGE_M_DAY = 0.05;
/** minutes to knap a kilogram of stone into tools, cores and retouch */
export const KNAP_MIN_KG = 30;
/** metres of edge per kilogram of stone, by the best method known */
export function edgePerKg(has: (t: string) => boolean) {
  return has("blades") ? 2.5 : has("prepared_cores") ? 1.8 : has("hand_axes") ? 0.4 : 0.1;
}
/** v0.126: the toolstone matters too. Fine flint or obsidian (q = 1) holds its edge; coarse quartzite or basalt
 *  (q near 0.3) dulls about twice as fast, so it wears through twice the stone */
export const stoneWear = (q = 0.5) => 1 / (0.5 + 0.5 * Math.max(0, Math.min(1, q)));
/** kilograms of stone each person knaps away in a day (0 once iron tools take over) */
export function stonePerDay(has: (t: string) => boolean, q?: number) {
  if (!has("stone_tools") || has("metal_tools")) return 0;
  return (EDGE_M_DAY / edgePerKg(has)) * stoneWear(q);
}
/** v0.146: metres of working edge in a kilogram of finished, retouched tools from the knapping floor (Levallois flakes) */
export const TOOL_EDGE_M_KG = 2;
/** v0.155: the method sets the edge in a finished kilogram too: a chopper is mostly mass behind a short edge, a blade
 *  knife is nearly all edge. Same measured, modest steps as edgePerKg, since retouch evens them out a little. */
export function toolEdge(has: (t: string) => boolean) {
  return has("blades") ? 2.5 : has("prepared_cores") ? TOOL_EDGE_M_KG : has("hand_axes") ? 1.4 : 0.8;
}
/** v0.155: how good the edges coming off the floor are, 0 (choppers) to 3 (blades): sharper, lighter tools cut fibre,
 *  sticks and wood faster, but only for people who are supplied with them rather than making do */
export const methodLevel = (has: (t: string) => boolean) => (has("blades") ? 3 : has("prepared_cores") ? 2 : has("hand_axes") ? 1 : 0);
/** v0.155: each step of method, a tenth more work from a supplied gatherer or a woodcutter with a hafted axe */
export const EDGE_STEP = 0.1;
/** kg of finished stone tools each person wears out in a day (0 once iron tools take over) */
export function toolWearPerDay(has: (t: string) => boolean, q?: number) {
  if (!has("stone_tools") || has("metal_tools")) return 0;
  return (EDGE_M_DAY / toolEdge(has)) * stoneWear(q);
}
/** v0.156: what cord, baskets, snares and nets wear out, in kg per worker-day, and what they are worth while there are some */
export const CORD_TIE_KG_DAY = 0.004, BASKET_KG_DAY = 0.012, SNARE_KG_DAY = 0.01, NET_KG_DAY = 0.03;
export const TIED_LOAD = 1.25, BASKET_LOAD = 1.25, SNARE_HUNT = 1.15, SNARE_FORAGE = 1.1, NET_FISH = 1.5;
/** v0.157: hunting weapons worn out, lost or broken per hunter-day (kg), and what each lets a hunter bring in, against a spear */
export const SPEAR_KG_DAY = 0.03, DART_KG_DAY = 0.05, BOW_KG_DAY = 0.004, ARROW_KG_DAY = 0.06;
export const DART_HUNT = 1.3, BOW_HUNT = 1.8;
/** v0.158: fire-hardened digging sticks a forager wears through (kg of sticks a day), and what they add */
export const DIGSTICK_KG_DAY = 0.05, DIGSTICK_FORAGE = 1.1;
/** v0.160: a scout's kit worn out a day (kg) */
export const WATERSKIN_KG_DAY = 0.004, FIREKIT_KG_DAY = 0.005;
/** v0.163: fishing tackle lost per fisher-day: line (cord) and bone hooks */
export const LINE_KG_DAY = 0.005, HOOK_KG_DAY = 0.001, TACKLE_FISH = 1.1;
/** v0.163: poison on a shot weapon; a drive needs at least this many hunters */
/** v0.164: sickle blades a farmer wears out a day (kg); how much less reaping takes with one */
export const SICKLE_KG_DAY = 0.01, SICKLE_REAP = 0.6;
/** v0.164: share of a herd's dung that can be gathered from the pens (the rest falls on the grass), kg of dung per kg of live weight a day,
 *  and the most dug into one field at sowing */
export const DUNG_GATHERED = 0.3, DUNG_PER_LIVE_KG = 0.05, MANURE_FIELD_KG = 10000;
/** v0.165: sailcloth worn out per scout or fisher a day (kg), and what a sail is worth */
export const SAIL_KG_DAY = 0.003, SAIL_FISH = 1.1, SAIL_TILES = 2;
/** v0.165: herds without the breeding of the goats-and-sheep tech: wild-caught animals breed slower in pens */
export const WILD_BIRTHS = 0.75;
/** v0.167: metal tools a worker wears out a day (kg), the jobs that need them, and what they are worth */
export const METALTOOL_KG_DAY = 0.01, METAL_PICK = 1.25, PLOUGHSHARE_TILL = 0.7, TONGS = 1.15;
export const METAL_JOBS = new Set(["woodcutter", "miner", "gatherer", "digger", "quarrier", "farmer", "shaftminer"]);
/** v0.167: how much slower metal tools wear with each smithing craft */
export function metalWear(has: (t: string) => boolean) {
  return (has("annealing") && !has("metal_tools") ? 0.85 : 1) * (has("carburizing") ? 0.85 : 1) * (has("quenching") ? 0.8 : 1) * (has("tempering") ? 0.85 : 1) * (has("pattern_welding") ? 0.9 : 1) * (has("heat_treatment") ? 0.85 : 1);
}
/** v0.168: metal recovered in the furnace (output per ore) with each smelting craft */
export function recovery(has: (t: string) => boolean, k: string) {
  if (k === "copper" || k === "bronze") return (has("chemistry") ? 1.1 : 1) * (k === "copper" ? (has("arsenical_copper") ? 1.05 : 1) : 1) * (has("crucibles") ? 1.1 : 1) * (has("casting_moulds") ? 1.1 : 1) * (has("fire_assay") ? 1.1 : 1) * (k === "copper" && has("electrolytic_refining") ? 1.1 : 1);
  if (k === "metal") return (has("bloomery_craft") ? 1.15 : 1) * (has("fire_assay") ? 1.1 : 1) * (has("chemistry") ? 1.1 : 1);
  if (k === "steel") return (has("crucible_steel") ? 1.05 : 1) * (has("rolling_mill") ? 1.1 : 1) * (has("chemistry") ? 1.1 : 1);
  return 1;
}
/** v0.168: what draught animals' tack does for a cart's load */
export const cartTack = (has: (t: string) => boolean) => (has("saddlery") ? 1.1 : 1) * (has("horse_harness") ? 1.3 : 1) * (has("horseshoes") ? 1.1 : 1);
export const LOST_WAX = 1.08, ROLLER_KG_DAY = 0.1, ROLLERS = 1.15, CAULDRON_FUEL = 0.85;
/** v0.169: leather buckets per shaft miner, native copper picked up per prospector, paper pulp per scribe (kg a day) */
export const BUCKET_KG_DAY = 0.005, NUGGET_KG_DAY = 0.05, PAPER_FIBRE_DAY = 0.3;
export const BUCKETS = 1.1, CURRIED = 1.15, SAWS = 1.3, MOULDS = 1.2, TIN_GRAVELS = 1.2, PAPER = 1.3;
/** v0.170: hardened tools, the spinning jenny, chlorine bleach, the printing press */
export const HARDENED = 1.15, JENNY = 2, BLEACH_KG_DAY = 0.05, BLEACHED = 1.2, PRESS = 3;
export const HARDENED_JOBS = new Set(["miner", "coalminer", "quarrier", "woodcutter"]);
export const POISON_HUNT = 1.2, DRIVE_HUNT = 1.15, DRIVE_HANDS = 3;
/** v0.156: the first few made while learning: the fibre spent on the research went into them */
export const STARTER_KIT: Record<string, Partial<Record<string, number>>> = { cordage: { cord: 3 }, baskets: { baskets: 2 }, snares: { snares: 1 }, nets: { nets: 2 }, spears: { spears: 2 }, spear_thrower: { darts: 1 }, bow: { bows: 1, arrows: 1 }, water_skins: { waterskins: 1 }, strike_a_light: { firekits: 0.5 }, birch_tar: { birchtar: 1 }, fire_drill: { firedrills: 0.5 }, rafts: { rafts: 1 }, bedding: { bedding: 1 }, rain_capes: { raincapes: 0.5 }, arrow_poison: { poison: 0.05 }, ochre: { ochre: 0.3 }, sickles: { sickles: 1 }, chlor_alkali: { anodes: 2 }, bronze_working: { metaltools: 0.5 }, metal_tools: { metaltools: 1 } };
/** v0.167: kits handed out per worker rather than once */
export const KIT_PER_WORKER = new Set(["baskets", "metaltools"]);
/** v0.147: kg of hafted axe a woodcutter wears out or breaks in a day of felling */
export const AXE_KG_DAY = 0.05;
/** v0.237: a ground and polished axe has no flake scars to start a break, and its blunter, convex edge crushes less:
 * felling experiments (Mathieu and Meyer, J. Field Archaeol. 1997; Olausson 1983) find it lasts about three times as long */
export const GROUND_KG_DAY = 0.017;
/** v0.237: and with a thinner, smoother bit it sinks deeper per stroke: about a fifth more timber a day than a flaked axe */
export const GROUND_AXE = 1.2;
/** v0.155: birch tar holds a haft and a point in place: fewer work loose and are lost (Campitello and Königsaue tar) */
export const TAR_KEEP = 0.7;
/** v0.162: ochre ground into the glue makes a tougher compound adhesive (Wadley et al., PNAS 2009, Sibudu): fewer hafts fail again */
export const OCHRE_KEEP = 0.85;
/** v0.189: birch tar is made, not known: a knapper cooks it from bark (a kilo gives some tens of grams), and every
 *  hafted worker uses a few grams a day re-setting heads that work loose. Without tar in store, hafts fail as before. */
export const TAR_KG_DAY = 0.002;
/** v0.190: ochre is dug and roasted, not known: a little is ground into each day's tar */
export const OCHRE_KG_DAY = 0.0006;
/** v0.191: a fat-soaked torch, or a bundle of sticks burned instead, for each worker out after dark */
export const TORCH_FAT_DAY = 0.01, TORCH_STICKS_DAY = 0.15;
/** v0.192: a scout camping out burns through hearth boards and spindles */
export const FIREDRILL_KG_DAY = 0.01;
/** v0.192: earth-oven stones crack after a few heatings (the great mounds of fire-cracked rock): kg a person a day */
export const OVEN_STONE_DAY = 0.05;
/** v0.193: kg a day each: a scout's raft, a sleeper's bedding (burned and relaid), a worker's rain cape, a hunter's poison */
/** v0.194: stone put back on the drive lines each day they are used */
export const DRIVE_STONE_DAY = 1.5;
/** v0.204: tally sticks a thinker notches and loses or burns each day, and the clay a reckoner wets and scores into
 *  working tablets (most were wiped and reused; the kept ones are the YBC and Plimpton tablets). And what each is worth. */
/** v0.209: lamp oil a scholar burns reading after dark (about a third of a litre a night), and what the light is worth */
export const LAMP_FUEL_DAY = 0.05, LAMPLIGHT = 1.1;
/** v0.238: telescope objectives and hand lenses scratched, dropped and replaced; what a lens is worth to each trade */
export const LENS_KG_DAY = 0.001, TELESCOPE = 1.5, HAND_LENS = 1.1;
/** v0.239: glass plates exposed (and broken) by each stargazer a night, and what a blink comparator finds on them */
export const PLATE_KG_DAY = 0.01, PLATES = 1.3, ARMILLARY_KG_DAY = 0.01, ARMILLARY = 1.5, AIRPUMP_KG_DAY = 0.01, AIRPUMPED = 1.2, OBJECTIVE_KG_DAY = 0.005, REFRACTED = 1.4, SPECULUM_KG_DAY = 0.02, SPECULUM = 1.4;
/** v0.241: lunar dust cut through Apollo suits' outer layers in three EVAs; what a good suit is worth to a miner */
/** v0.242: pemmican a scout eats on the trail in a day, and the tiles it buys */
export const PEMMICAN_KG_DAY = 0.3, PEMMICAN_TILES = 2;
/** v0.244: gaskets and drive belts an engine crew goes through a day, and the power they save from leaks and slip */
export const BELT_KG_DAY = 0.02, BELTED = 1.1;
/** v0.245: boxes dented, rusted and lost per vehicle a day, and how much more a boxed load carries */
export const CONTAINER_KG_DAY = 0.5, BOXED = 1.25;
/** v0.246: reactants a lunar base's fuel cells take in a day of night (2 H2 + O2 -> 2 H2O, 1:8 by mass), and the water they give */
export const FC_H2_DAY = 4, FC_O2_DAY = 32, FC_WATER_DAY = 36;
/** v0.247: a henge's sightlines against a ring of standing stones */
export const HENGE = 1.1;
/** v0.248: type battered and melted down, and ink used, by each scribe at a press a day */
export const TYPE_KG_DAY = 0.05, INK_KG_DAY = 0.02;
/** v0.249: X-ray plates a clinic doctor exposes a day, and how much sooner a set break heals */
export const XRAY_PLATE_DAY = 0.05, XRAY_HEAL = 1.4;
/** v0.251: cells an array goes through a day as radiation and dust wear its panels, and what fresh crystalline cells give by day */
export const PV_KG_DAY = 0.05, ARRAY_BASE = 0.2, ARRAY_PV = 0.3;
/** v0.252: fat a crafter's lamp burns a night, and what the extra evening hours give */
export const LAMP_FAT_DAY = 0.03, LAMPLIT = 1.15, BILLET_KG_DAY = 0.02, BILLETED = 1.15;
/** v0.253: soap a person washes with a day, and how much less often they catch dirty-water sickness (handwashing trials: about 40%) */
export const SOAP_KG_DAY = 0.005, SOAPED = 0.6;
/** v0.254: bulbs a scholar burns out a day (a 30 g bulb lasts about 1,000 hours), and the extra hours of reading */
export const BULB_KG_DAY = 0.01, BULBLIT = 1.1;
/** v0.255: tool bits a smith at the NC machines blunts or chips a day, and what the machines add */
export const LEAF_PER_WOOD = 0.2, HARPOON_KG_DAY = 0.005, HARPOONED = 1.15, SCRAPER_KG_DAY = 0.01, SCRAPED = 1.2, CANOE_KG_DAY = 0.05, CANOED = 1.15, WHET_KG_DAY = 0.003, HONED = 0.7, HAMMER_COAL_DAY = 0.5, STEAM_HAMMERED = 1.25, TABLET_KG_DAY = 0.002, TABLET_THINK = 1.2, TABLET_SCHOLAR = 1.15, REGULATOR_KG_DAY = 0.005, REGULATED = 1.2, CHRONO_KG_DAY = 0.003, CHRONOED = 1.1, SNOWSHOE_KG_DAY = 0.015, SNOWSHOD = 0.5, GLASSWARE_KG_DAY = 0.01, GLASSWARED = 1.2, RADIO_KG_DAY = 0.005, RADIOED = 1.2, TRAP_KG_DAY = 0.2, TRAPPED = 1.2, CELL_KG_DAY = 0.02, CELLED = 1.1, MAGNETRON_KG_DAY = 0.01, RADARED = 1.1;
export const CARD_KG_DAY = 0.5, CARDED = 1.2, FIBRE_KG_DAY = 0.005, FIBRED = 1.15;
export const CALAMINE_PER_ORE = 0.3, INSTR_KG_DAY = 0.004, INSTRUMENTED = 1.25;
export const TOOLBIT_KG_DAY = 0.05, NC_SMITH = 1.2;
/** v0.256: lunar science with a tracking dish at home to downlink to */
export const DISH_LINK = 1.1;
/** v0.257: cool burns: the ring round camp, how long the green pick draws game, and what it adds */
export const BURN_R0 = 9, BURN_R1 = 16, GREEN_PICK_DAYS = 90, GREEN_PICK = 1.1;
export const SUIT_KG_DAY = 0.3, SUITED = 1.1;
export const TALLY_STICKS_DAY = 0.05, RECKON_CLAY_DAY = 0.03, TALLY = 1.1, RECKON = 1.25;
export const RAFT_KG_DAY = 0.05, BEDDING_KG_DAY = 0.02, CAPE_KG_DAY = 0.004, POISON_KG_DAY = 0.001;
/** v0.162: dogs. A working dog eats about 0.6 kg of meat and bone a day (60 food units); gnawed bone first. A pack
 *  grows by about a pup a dog a year when fed, up to two dogs a hunter and a couple about camp; one at each hunter's
 *  heel finds and holds the game. */
export const DOG_FOOD_DAY = 60, DOG_BONE_DAY = 0.3, DOG_BIRTHS = 1, DOG_HUNT = 1.25, FIRST_DOGS = 2;
/** v0.147: a woodcutter with only a hand-held edge (before hafting, or out of axes): no leverage */
export const NO_AXE = 0.8;
/** v0.147: a hunter with darts or arrows but nothing to tip them with: fire-hardened wood only */
export const NO_POINTS = 0.65;
/** v0.146: how many blanks a core gives against middling stone: fine flint breaks true, coarse stone shatters */
export const blankYield = (q = 0.5) => (0.6 + 0.4 * Math.max(0, Math.min(1, q))) / 0.8;
/** share of the working day spent knapping; worn edges (no stone to hand) take longer to work with */
export function knapShare(has: (t: string) => boolean, awakeH: number, short = false, q?: number) {
  const kg = stonePerDay(has, q);
  return Math.min(0.1, (kg * KNAP_MIN_KG) / (awakeH * 60) * (short ? 3 : 1));
}
