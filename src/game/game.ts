import { xpToNext } from "../world/gather";
import { CLASSIC, EMPTY } from "../core/mode";
// The economy: stockpile, levels, techs, time and Earth's health.
// Production happens in the world (people walking and working); this file has no DOM.
import { hideRot } from "../science/hides";
import { clayOf, kilnC, potLife } from "../science/ceramics";
import { GREEN_M } from "../science/firewood";
import { mediumOf } from "../data/writing";
import { BUILDINGS } from "../data/buildings";
import { ERAS, RESOURCES } from "../data/resources";
import { KNOWLEDGE_SCALE, TECHS } from "../data/techs";
import { INQUIRY_COST, LESSON } from "../data/machines";
import type { Amounts, ResourceId } from "../data/types";
import { DAY, YEAR_DAYS, type Moment } from "../core/calendar";
import { orbitLife, solarDrag, solarPhase } from "../science/orbit";
import { DEFAULT_LOCATION } from "../data/locations";
import { MATERIAL } from "../science/materials";
import { MINERAL, MINERALS } from "../science/minerals";
import { PLANT, PLANTS, PLANT_SAMPLE } from "../data/plants";
import { ELEMENTS } from "../science/elements";
import { parseFormula } from "../science/chem";
import { REF_GRADE } from "../science/rocks";
import { EDIBLE } from "../data/crops";
import { CHILL_C } from "../science/ice";

/** Everything people eat, in eating order: what spoils fastest goes first. */
/** v0.62: food one sealed storage jar keeps */
export const POT_HOLDS = 20;
/** v0.273: food units (10 g) a 1 kg can holds; the cold store's temperature, °C; kg of ammonia it loses a day; share of the cans opened a day */
export const CAN_HOLDS = 100, FRIDGE_C = 2, FRIDGE_NH3_DAY = 0.5, CANS_OPENED_DAY = 0.03;
/** v0.63: kg of cloth each person wears out in a year */
export const CLOTH_PER_PERSON_YEAR = 3;
/** v0.69: town gas the lamps burn, per person per day */
export const GAS_PER_PERSON_DAY = 0.4;
const POT_LIFE_DAYS = 300;
export const EAT_ORDER: ResourceId[] = ["milk", "food", "cheese", "drymeat", "pulses", "grain", "nuts", "honey", "sugar"];
/** food-resource units (10 g of mixed food, 11.5 kcal) in one unit of each edible */
export const FOOD_UNITS = Object.fromEntries(Object.entries(EDIBLE).map(([k, v]) => [k, v!.kcal / EDIBLE.food!.kcal])) as Record<string, number>;
/** days the body can go without fresh food before scurvy (vitamin C stores last one to three months) */
export const VITC_DAYS = 60;

export const FOOD_PER_PERSON = 0.12;
/** v0.158: cooked food gives up more of its energy: starch gelatinises, protein denatures, less is spent digesting
 *  (Carmody and Wrangham, J. Human Evolution 2009: cooked tubers and meat yield 10 to 30% more energy). Slow
 *  steaming in an earth oven gets a little more out of tough roots. */
export const COOKED = 0.87, OVEN_COOKED = 0.95;
/** v0.158: dry sticks burned per person per day to cook, and how much less an earth oven's hot stones need */
export const COOK_FUEL_DAY = 3, OVEN_FUEL = 0.6;
export const EARTH_RECOVERY = 0.02;
export const POLLUTION_DAMAGE = 0.025;
/** oxygen and water each Moon worker uses per second */
export const MOON_AIR = 0.015;
/** v0.303: share of Moon water still lost once it is recycled */
export const RECYCLE_LOSS = 1 / 6;

export type LogKind = "" | "hi" | "good" | "bad";
export interface LogEntry { m: string; c: LogKind }

export interface ActiveMission {
  uid: number;
  id: string;
  /** seconds since launch */
  t: number;
  /** names of the crew on board */
  crew: string[];
  /** starting angle for the drawing of the flight */
  seed: number;
  /** the spacecraft, part ids top to bottom */
  craft?: string[];
  /** real seconds this flight takes */
  duration?: number;
}

export interface GameState {
  r: Record<ResourceId, number>;
  /** building id -> how many exist */
  builds: Record<string, number>;
  /** tech id -> year discovered */
  techs: Record<string, number>;
  xp: number;
  level: number;
  year: number;
  health: number;
  /** seconds played (simulated) */
  t: number;
  log: LogEntry[];
  won: boolean;
  seen: Record<string, number>;
  missions: ActiveMission[];
  /** mission id -> times completed */
  flown: Record<string, number>;
  /** v0.60: launches that failed on the way up */
  failed?: number;
  /** v0.74: earthquakes felt */
  quakes?: number;
  /** v0.75: wildfires seen */
  fires?: number;
  /** v0.257: game day of the last cool burn round camp */
  lastBurn?: number;
  /** v0.263: regolith heaped over the Moon habitats so far */
  berm?: number;
  /** v0.273: the cold store has ammonia today */
  fridged?: boolean;
  /** v0.303: the Moon base's water is recycled through filter beds */
  recycled?: boolean;
  /** v0.102: satellites in orbit: years of life left at average solar activity, and the station-keeping factor */
  sats?: { life: number; keep: number; n: number }[];
  /** v0.107: the space station in low orbit, if one is up */
  station?: import("../science/station").Station;
  /** v0.116: recovered boosters waiting at the pad, by flights flown; landings tried and made */
  boosters?: number[];
  landingTries?: number;
  landings?: number;
  /** v0.115: each person's career radiation dose in space, mSv */
  dose?: Record<string, number>;
  /** v0.114: severe solar storms felt */
  storms?: number;
  /** v0.113: geothermal reservoir pressure against untapped, 0..1 */
  geoP?: number;
  /** v0.109: kg of ice packed in the ice houses */
  iceKg?: number;
  /** v0.107: stations that have come down */
  stationsLost?: number;
  /** v0.102: satellites that have burned up re-entering */
  reentries?: number;
  /** v0.96: lightning strikes on buildings */
  strikes?: number;
  nextMission: number;
  /** where on Earth the colony began (data/locations.ts) */
  loc: string;
  /** people who have died */
  dead: number;
  /** the last few deaths, newest first, for the memorial */
  deaths: { name: string; cause: string; t: number }[];
  /** the colony is gone: everyone died */
  over: { cause: string; t: number; year: number } | null;
  /** v0.329: played with the Classic content set */
  classic?: boolean;
  /** samples waiting to be studied: mineral id -> count */
  samples: Record<string, number>;
  /** identified encyclopedia entries ("min:quartz", "el:Fe") -> game time */
  known: Record<string, number>;
  /** v0.153: head in the herd on the pastures, and how well fed they are (1 = fully) */
  herd?: number;
  herdFed?: number;
  /** pastures the herd has been stocked for */
  herdPens?: number;
  /** v0.162: the camp dogs */
  dogs?: number;
  /** v0.149: the first sets of clothes, sewn from the hides spent learning to sew, have been handed out */
  firstClothes?: boolean;
  /** v0.156: starter kits already handed out, by tech */
  kits?: Record<string, 1>;
  /** the best toolstone anyone has brought home, 0..1 (see KNAP) */
  toolstone?: number;
  /** what that stone was */
  toolstoneName?: string;
  /** how fast work goes against the old pace: 1 = original, 0.1 = ten times slower (food and air excepted) */
  pace?: number;
  /** everything ever produced, by resource, for the quest book */
  made?: Partial<Record<string, number>>;
  /** quests finished, by id, with when */
  quests?: Record<string, number>;
  /** 2026-12-09 restart #8–#12: things people have done, counted for ideas and quests (see world/ideas.ts) */
  feats?: Record<string, number>;
  /** amounts made by each recipe, for the quest book */
  byRecipe?: Record<string, number>;
  /** the most of each resource made in one day, and the running count for today */
  bestDay?: Partial<Record<string, number>>;
  today?: { day: number; made: Partial<Record<string, number>> };
  /** a naturalist's progress on the current sample, game minutes of work */
  study: number;
  /** average grade (mass fraction of metal) of each ore in storage */
  grade: Record<string, number>;
  /** days of vitamin C the colony has stored up from fresh food */
  vitC: number;
  /** share of food energy from each edible over the last week or so */
  diet: Record<string, number>;
  /** accidents waiting for an inquiry */
  inquiries?: Inquiry[];
  /** cause -> how many inquiries have found something */
  safety?: Record<string, number>;
  /** 0..1 how much of the bacteria antibiotics no longer kill */
  resistance?: number;
}
export interface Inquiry { id: number; cause: string; what: string; t: number; count: number }

export function freshState(): GameState {
  const r = Object.fromEntries(RESOURCES.map((x) => [x.id, 0])) as Record<ResourceId, number>;
  if (!EMPTY) r.food = 30;
  return { r, builds: { camp: 1 }, techs: {}, xp: 0, level: 1, year: 0, health: 100, t: 0, log: [], won: false, seen: {}, missions: [], flown: {}, nextMission: 1, loc: DEFAULT_LOCATION, dead: 0, deaths: [], over: null, samples: {}, known: {}, classic: CLASSIC || undefined, study: 0, grade: {}, vitC: VITC_DAYS, diet: { food: 1 } };
}

/** How much metal a smelter gets from ore of the grade in store, relative to the recipe's normal ore. */
export function gradeFactor(s: GameState, ore: string) {
  return Math.max(0.2, Math.min(2.5, (s.grade[ore] ?? REF_GRADE[ore] ?? 1) / (REF_GRADE[ore] ?? 1)));
}

export function migrate(saved: Partial<GameState>): GameState {
  const s = Object.assign(freshState(), saved);
  for (const res of RESOURCES) if (s.r[res.id] == null) s.r[res.id] = 0;
  return s;
}

export const xpNeed = (level: number) => Math.round(20 * Math.pow(level, 1.75));

const DISASTERS = [
  "An asteroid strikes the ocean.",
  "A supervolcano erupts.",
  "A solar storm scorches the grid.",
  "Crops fail across a continent.",
];

/** v0.205: techs whose bonus to all work comes through the wires, so it is only as big as the share of demand the power supply meets */
/** v0.209: techs whose bonus to one trade comes through the wires */
export const GRID_JOB_TECHS = new Set(["telephone", "incandescent_lamp", "electric_trams"]);
const GRID_TECHS = new Set(["electricity", "power_grid", "robotics", "nuclear_power", "fusion"]);
/** v0.208: an empty library gives this share of its knowledge bonus; a full shelf (texts per library) gives all of it */
export const LIB_EMPTY = 0.4, LIB_SHELF = 80;
export class Game {
  s: GameState;
  onStructureChange: () => void = () => {};
  onLog: () => void = () => {};
  onLevel: () => void = () => {};

  constructor(state?: GameState, public random: () => number = Math.random) {
    this.s = state ?? freshState();
    if (!this.s.log.length) this.log(EMPTY ? "One person, alone on Earth with nothing. Click fallen branches or loose stones to send them for a load." : "One person, alone on Earth with nothing. Click a branch, rock, tuft of grass or berry bush and they will go and gather it.", "hi");
  }

  has = (id?: string) => !id || id in this.s.techs;
  /** one person joins per level, wherever they are; the dead don't come back */
  get workers() { return Math.max(0, this.s.level - this.s.dead); }
  get population() { return Math.max(0, this.s.level - this.s.dead); }
  get housing() { return 1 + BUILDINGS.reduce((a, b) => a + (b.housing ?? 0) * (this.s.builds[b.id] ?? 0), 0); }
  get era() { return TECHS.reduce((m, t) => (this.has(t.id) ? Math.max(m, t.era) : m), 0); }
  get handMultiplier() {
    const m = TECHS.reduce((m, t) => (this.has(t.id) && t.handMultiplier ? Math.max(m, t.handMultiplier) : m), 1);
    // stone tools are only as good as the stone: the best toolstone found sets how much they help
    // (metal tools don't care)
    if (m <= 1.5 && this.s.toolstone != null) return 1 + (m - 1) * (0.5 + 0.5 * this.s.toolstone);
    return m;
  }
  get workMultiplier() {
    let m = 1;
    for (const t of TECHS) if (this.has(t.id) && t.workBoost) m += t.workBoost * (GRID_TECHS.has(t.id) ? this.gridShare : 1);
    // v0.208: the campfire's warmth and light only help while it burns
    for (const b of BUILDINGS) if (b.workBoost && (b.id !== "campfire" || this.fireLit)) m += b.workBoost * (this.s.builds[b.id] ?? 0);
    return m;
  }
  /** v0.208: the camp fire has fuel today (set by the colony) */
  fireLit = true;
  /** v0.205: the share of the machines' demand the power supply meets on Earth (eased), 0..1 */
  gridShare = 0;
  /** v0.207: the bonus to all work that comes through the wires: all of it at full power, and what you get now */
  get gridBonus() { let max = 0; for (const t of TECHS) if (GRID_TECHS.has(t.id) && t.workBoost && this.has(t.id)) max += t.workBoost; return { max, got: max * this.gridShare }; }
  /** Extra speed for one job from techs like Irrigation (farmers). */
  private boosts: { n: number; m: Record<string, number>; mg: Record<string, number> } = { n: -1, m: {}, mg: {} };
  /** goes up whenever a tech is learned, so cached bonuses know to refresh */
  techVersion = 0;
  jobMultiplier(jobId: string) {
    const n = this.techVersion;
    if (this.boosts.n !== n) {
      const m: Record<string, number> = {}, mg: Record<string, number> = {};
      // v0.209: wires, lamps and radio sets only help while there is current
      for (const t of TECHS) if (t.jobBoost && this.has(t.id)) for (const [j, v] of Object.entries(t.jobBoost)) { if (GRID_JOB_TECHS.has(t.id)) mg[j] = (mg[j] ?? 0) + v; else m[j] = (m[j] ?? 1) + v; }
      for (const mn of MINERALS) if (mn.bonus?.job && this.s.known[`min:${mn.id}`] != null) m[mn.bonus.job] = (m[mn.bonus.job] ?? 1) + mn.bonus.boost;
      this.boosts = { n, m, mg };
    }
    return (this.boosts.m[jobId] ?? 1) + (this.boosts.mg[jobId] ?? 0) * this.gridShare;
  }
  get knowledgeMultiplier() {
    let m = 1;
    // v0.208: a library is a quiet room at first; its full worth is in the texts on its shelves
    for (const b of BUILDINGS) if (b.knowledgeBoost) { const n = this.s.builds[b.id] ?? 0; m += b.knowledgeBoost * n * (b.id === "library" && n ? LIB_EMPTY + (1 - LIB_EMPTY) * Math.min(1, (this.s.r.texts ?? 0) / (LIB_SHELF * n)) : 1); }
    return m;
  }
  /** Hunger and crowding slow everyone down. */
  get efficiency() {
    const p = this.population, h = this.housing;
    return (p > h ? h / p : 1) * (this.hasFood ? 1 : 0.6);
  }
  /** On the Moon you also need air and water. */
  get moonEfficiency() {
    return this.efficiency * (this.s.r.oxygen > 0 && this.s.r.water > 0 ? 1 : 0.5);
  }
  /** All food in store, in days for one person. */
  get foodDays() { let u = 0; for (const k of EAT_ORDER) u += Math.max(0, this.s.r[k]) * FOOD_UNITS[k]; return u / (FOOD_PER_PERSON * DAY); }
  get hasFood() { return EAT_ORDER.some((k) => this.s.r[k] > 0.001); }
  /** fresh food (berries, fish, milk) as a share of what people ate lately */
  get freshShare() { let f = 0; for (const [k, v] of Object.entries(this.s.diet)) if (EDIBLE[k as ResourceId]?.fresh) f += v; return f; }
  get scurvy() { return this.s.vitC <= 0; }
  get foodFactor() { return 0.5 + 0.5 * (this.s.health / 100); }

  /** accidents of this kind happen this much as often as at first: each finding cuts them by a quarter */
  safetyMult(cause: string) { return 0.75 ** Math.min(4, this.s.safety?.[cause] ?? 0); }
  /** An accident: open an inquiry into it, or add to the one already open for that cause. */
  openInquiry(cause: string, what: string) {
    if ((this.s.safety?.[cause] ?? 0) >= INQUIRY_COST.length) return;
    const list = (this.s.inquiries ??= []);
    const open = list.find((q) => q.cause === cause);
    if (open) { open.count++; open.what = what; open.t = this.s.t; return; }
    list.push({ id: Math.max(0, ...list.map((q) => q.id)) + 1, cause, what, t: this.s.t, count: 1 });
  }
  inquiryCost(cause: string) { return INQUIRY_COST[Math.min(INQUIRY_COST.length - 1, this.s.safety?.[cause] ?? 0)] * KNOWLEDGE_SCALE; }
  /** Hold an inquiry: pay its knowledge, learn what went wrong, and that kind of accident gets rarer. Returns the finding. */
  holdInquiry(id: number) {
    const list = this.s.inquiries ?? [], q = list.find((x) => x.id === id);
    if (!q) return undefined;
    const cost = this.inquiryCost(q.cause);
    if (this.s.r.knowledge < cost) return undefined;
    this.s.r.knowledge -= cost;
    const n = this.s.safety?.[q.cause] ?? 0;
    (this.s.safety ??= {})[q.cause] = n + 1;
    this.s.inquiries = list.filter((x) => x !== q);
    const finding = LESSON[q.cause]?.findings[n] ?? "Take more care.";
    this.log(`Inquiry into ${(LESSON[q.cause]?.name ?? q.cause).toLowerCase()}: ${finding} Such accidents are now a quarter rarer.`, "good");
    return finding;
  }

  canAfford(cost: Amounts) { return Object.entries(cost).every(([k, v]) => this.s.r[k as ResourceId] >= v!); }
  pay(cost: Amounts) { for (const [k, v] of Object.entries(cost)) this.s.r[k as ResourceId] -= v!; }
  /** Most this colony can hold of a resource (knowledge is never limited). */
  cap(res: ResourceId) { return storageCapFor(res, this.s.builds); }
  /** Add to the stockpile, up to what storage holds. Returns what was actually stored. */
  add(res: ResourceId, amount: number, raw = false, grade?: number) {
    if (!raw && res === "knowledge") amount *= this.knowledgeMultiplier;
    if (!raw && (res === "food" || res === "milk")) amount *= this.foodFactor;
    const room = Math.max(0, this.cap(res) - this.s.r[res]);
    if (amount > room) { amount = room; this.full[res] = this.s.t; }
    if (grade != null && amount > 0) {
      // mix this load's grade into what's already in store, by mass
      const have = Math.max(0, this.s.r[res]), old = this.s.grade[res] ?? grade;
      this.s.grade[res] = (old * have + grade * amount) / (have + amount);
    }
    // v0.98: all timber comes into store green; it seasons in the stack
    if (res === "wood" && amount > 0) { const have = Math.max(0, this.s.r.wood); this.s.grade.woodM = ((this.s.grade.woodM ?? GREEN_M) * have + GREEN_M * amount) / (have + amount); }
    this.s.r[res] += amount;
    return amount;
  }
  /** resource -> game time it last overflowed storage (for warnings) */
  full: Partial<Record<ResourceId, number>> = {};
  techAvailable(id: string) {
    const t = TECHS.find((x) => x.id === id);
    return !!t && !this.has(id) && (t.requires ?? []).every(this.has);
  }

  log(m: string, c: LogKind = "") {
    this.s.log.unshift({ m: `Y${Math.max(1, Math.floor(this.s.year)).toLocaleString("en-US")}  ${m}`, c });
    this.s.log.length = Math.min(this.s.log.length, 80);
    this.onLog();
  }

  /** experience the next level takes: at a slow pace the curve also climbs more steeply, so each newcomer
   *  takes a little longer than the one before, all the way up */
  xpFor(level: number) { if (EMPTY) return xpToNext(level); return this.pace < 1 ? Math.round(xpNeed(level) * Math.pow(level, 0.35)) : xpNeed(level); }
  /** work speed against the original pace (1 in tests and old saves) */
  get pace() { return this.s.pace ?? 1; }
  gainXP(n: number) {
    // a slower pace slows levelling twice: less is made, and each thing made counts for less
    this.s.xp += n * (EMPTY ? 1 : Math.sqrt(this.pace)); // restart: the XP table is tuned on real game time already
    while (this.s.xp >= this.xpFor(this.s.level)) {
      this.s.xp -= this.xpFor(this.s.level);
      this.s.level++;
      this.log(EMPTY ? `Level ${this.s.level}. Someone new is walking in from the wild: ${this.workers} people now.` : `Level ${this.s.level}. Someone new walks into camp. ${this.workers} worker${this.workers > 1 ? "s" : ""} now.`, "hi");
      this.onLevel();
    }
  }

  research(id: string) {
    const t = TECHS.find((x) => x.id === id);
    if (!t || !this.techAvailable(id) || !this.canAfford(t.cost)) return false;
    this.pay(t.cost);
    this.s.techs[id] = this.s.year;
    this.techVersion++;
    this.gainXP(10 + t.era * 15);
    this.log(`Discovered ${t.name}. ${t.description}`, "good");
    if (t.era > (this.s.seen.era ?? 0)) {
      this.s.seen.era = t.era;
      this.log(`A new era: ${ERAS[t.era].name}.`, "hi");
    }
    this.onStructureChange();
    return true;
  }

  /** How hot a furnace gets on this fuel, °C. Wood about 850, charcoal 1,150, bellows +150. */
  furnaceTemp(fuel: "wood" | "charcoal" | "coke" = "charcoal") {
    return (fuel === "coke" ? 1250 : fuel === "charcoal" ? 1150 : 850) + (this.has("bellows") ? 150 : 0);
  }

  /** How fast stored food rots right now, as a fraction per game minute. */
  spoilRate(env?: Pick<Moment, "kelvin">, res: ResourceId = "food") {
    if (CLASSIC) return 0; // v0.329: nothing spoils in Classic
    const half = (MATERIAL[res]?.halfLifeDays ?? 2) * DAY * (this.s.builds.granary && (res === "grain" || res === "pulses") ? 3 : 1) * (this.has("cats") && (res === "grain" || res === "pulses") ? 1.25 : 1);
    let c = env ? env.kelvin - 273.15 : 15;
    if (this.s.builds.rootcellar) c = 10 + (c - 10) * 0.35; // a cellar stays near 10 °C
    if ((this.s.iceKg ?? 0) > 1 && (res === "food" || res === "milk")) c = Math.min(c, CHILL_C); // v0.109: the larder kept on ice
    if (this.has("refrigeration") && this.s.fridged) c = Math.min(c, FRIDGE_C); // v0.273: ammonia machines hold the stores at 2 °C
    // roughly twice as fast per 10 °C warmer (Q10 = 2); nearly stops when frozen
    let k = (Math.LN2 / half) * Math.pow(2, (Math.min(c, 40) - 20) / 10);
    if (c < 0) k *= 0.05;
    if (this.has("preserving")) k *= 0.75; // v0.151: a little dried at home; the real keeping is the smoke rack's dried meat
    if (this.has("storage_pits")) k *= 0.9; // v0.42
    // v0.273: a cold store only while there is ammonia for the machines; tins hold food that all but stops spoiling
    if (this.has("canning")) { const cans = this.s.r.cans ?? 0; if (cans > 0) { let stock = 0; for (const f of EAT_ORDER) stock += Math.max(0, this.s.r[f]); k *= 1 - 0.9 * Math.min(1, (cans * CAN_HOLDS) / Math.max(1, stock)); } }
    if (this.s.known["min:halite"]) k *= 0.85;
    // v0.62: food in sealed jars rots half as fast; each jar holds 20 food
    const pots = this.s.r.pots ?? 0;
    if (pots > 0) { let stock = 0; for (const f of EAT_ORDER) stock += Math.max(0, this.s.r[f]); k *= 1 - 0.5 * Math.min(1, (pots * POT_HOLDS) / Math.max(1, stock)); }
    return k;
  }
  /** v0.102: drag pulls every satellite lower, fastest at solar maximum, until it burns up */
  decayOrbits(dt: number) {
    const s = this.s, count = s.builds.satellite ?? 0;
    if (!count && !s.sats?.length) return;
    s.sats ??= [];
    // satellites from before v0.102 went up to 600 km
    while (s.sats.length < count) s.sats.push({ life: orbitLife(600), keep: 1, n: s.sats.length + 1 });
    const drag = solarDrag(s.year) * dt / (DAY * YEAR_DAYS);
    for (let i = s.sats.length - 1; i >= 0; i--) {
      const sat = s.sats[i];
      sat.life -= drag;
      if (sat.life > 0) continue;
      s.sats.splice(i, 1);
      s.builds.satellite = Math.max(0, (s.builds.satellite ?? 1) - 1);
      s.reentries = (s.reentries ?? 0) + 1;
      this.log(`Satellite ${sat.n} has sunk into the upper air and burned up on re-entry, a streak of fire across the night. ${solarPhase(s.year) === "solar maximum" ? "Solar maximum swells the atmosphere and brings them down early. " : ""}Higher orbits last longer.`, "bad");
    }
  }
  /** People eat what spoils first, then peas and grain together. Tracks the diet and vitamin C. */
  eat(units: number, dt: number) {
    const s = this.s, ate: Record<string, number> = {};
    let left = units;
    for (const k of ["milk", "food", "cheese", "drymeat"] as ResourceId[]) {
      const take = Math.min(left, Math.max(0, s.r[k]) * FOOD_UNITS[k]);
      s.r[k] -= take / FOOD_UNITS[k]; left -= take; ate[k] = take;
    }
    // stored seeds: about one part peas to three of grain when there are both
    const pu = Math.max(0, s.r.pulses) * FOOD_UNITS.pulses, gr = Math.max(0, s.r.grain) * FOOD_UNITS.grain;
    if (left > 0 && pu + gr > 0) {
      let tp = Math.min(pu, left * (gr > 0 ? 0.25 : 1));
      let tg = Math.min(gr, left - tp);
      if (tp + tg < left) tp = Math.min(pu, left - tg);
      s.r.pulses -= tp / FOOD_UNITS.pulses; s.r.grain -= tg / FOOD_UNITS.grain; left -= tp + tg;
      ate.pulses = tp; ate.grain = tg;
    }
    // v0.122: the winter's nuts, after the grain
    if (left > 0 && s.r.nuts > 0) { const take = Math.min(left, s.r.nuts * FOOD_UNITS.nuts); s.r.nuts -= take / FOOD_UNITS.nuts; left -= take; ate.nuts = take; }
    // v0.97: honey never spoils, so it is the last thing eaten
    if (left > 0 && s.r.honey > 0) { const take = Math.min(left, s.r.honey * FOOD_UNITS.honey); s.r.honey -= take / FOOD_UNITS.honey; left -= take; ate.honey = take; }
    // v0.110: and sugar, which keeps for ever too
    if (left > 0 && s.r.sugar > 0) { const take = Math.min(left, s.r.sugar * FOOD_UNITS.sugar); s.r.sugar -= take / FOOD_UNITS.sugar; left -= take; ate.sugar = take; }
    for (const k of EAT_ORDER) if (s.r[k] < 1e-9) s.r[k] = 0;
    this.lastAte = {};
    for (const k of EAT_ORDER) if (ate[k]) this.lastAte[k] = ate[k] / FOOD_UNITS[k];
    const eaten = units - left;
    if (eaten > 0) {
      // about a week's memory
      const a = Math.min(1, dt / (7 * DAY));
      for (const k of EAT_ORDER) s.diet[k] = (s.diet[k] ?? 0) * (1 - a) + ((ate[k] ?? 0) / eaten) * a;
    }
    const fresh = eaten > 0 ? ((ate.food ?? 0) + (ate.milk ?? 0)) / eaten : 0;
    s.vitC = Math.max(0, Math.min(VITC_DAYS, s.vitC + (fresh >= 0.08 ? 2 : -1) * dt / DAY));
  }
  /** what was eaten in the last tick, in each resource's own units */
  lastAte: Partial<Record<ResourceId, number>> = {};
  /** Net change of all food, in food units a minute, from a world's measured rates (eating included) less rot. */
  foodNet(rates: Partial<Record<ResourceId, number>>) {
    let n = 0;
    for (const k of EAT_ORDER) n += (rates[k] ?? 0) * FOOD_UNITS[k];
    return n - this.spoiling;
  }
  /** v0.51: how much of a full ration people need: food slow-cooked in earth ovens gives more of itself up */
  get appetite() { return this.cooked ? (this.has("cooking") ? COOKED : 1) * (this.has("earth_ovens") && this.ovenStones ? OVEN_COOKED : 1) : 1; }
  /** v0.192: fresh stones for the earth ovens today */
  ovenStones = true;
  /** v0.158: whether today's cooking fire had the fuel it needed (set by the colony's hearth) */
  cooked = true;
  /** all food in store, in food units */
  get foodUnits() { let u = 0; for (const k of EAT_ORDER) u += Math.max(0, this.s.r[k]) * FOOD_UNITS[k]; return u; }
  /** food lost to rot in the last tick, per second, for the UI */
  spoiling = 0;

  /** Eating, the clock, and Earth. Pollution comes from the world's workers. */
  tick(dt: number, pollution: number, moonPeople = 0, env?: Moment) {
    const s = this.s;
    if (s.won || s.over) return;
    this.eat(this.population * FOOD_PER_PERSON * this.appetite * dt, dt);
    let rot = 0;
    for (const k of EAT_ORDER) {
      const lost = s.r[k] * this.spoilRate(env, k) * dt;
      s.r[k] -= lost;
      rot += lost * FOOD_UNITS[k];
    }
    this.spoiling = dt > 0 ? rot / dt : 0;
    // v0.110: cut cane and lifted beets lose their sugar in days unless they go to the mill
    if (s.r.cane > 0) s.r.cane -= s.r.cane * this.spoilRate(env, "cane") * dt;
    // v0.126: green hides rot in days unless they are scraped, dried and smoked
    if (s.r.hides > 0) s.r.hides -= s.r.hides * hideRot(env ? env.kelvin - 273.15 : 15, this.has("hide_curing")) * dt;
    // v0.63: clothes wear out. Once people dress in woven cloth, about 3 kg a person a year goes to mending and replacing it
    if (this.has("looms") && s.r.cloth > 0) s.r.cloth = Math.max(0, s.r.cloth - (this.population * CLOTH_PER_PERSON_YEAR * dt) / (365 * DAY));
    // v0.69: gas lamps burn town gas until electric light replaces them
    if (this.has("gas_lighting") && !this.has("incandescent_lamp") && s.r.gas > 0) s.r.gas = Math.max(0, s.r.gas - (this.population * GAS_PER_PERSON_DAY * dt) / DAY);
    // jars crack and get dropped: about one in 300 a day, half that once glazed
    if (s.r.texts > 0) s.r.texts -= s.r.texts * dt / (DAY * mediumOf(s.loc, this.has("paper")).life);
    if (s.r.pots > 0) s.r.pots -= s.r.pots * (this.has("glazes") ? 0.5 : 1) * dt / (DAY * POT_LIFE_DAYS * potLife(clayOf(s.loc), kilnC(this.has))); // v0.100: by the clay and the kiln's heat
    if (moonPeople) {
      s.r.oxygen = Math.max(0, s.r.oxygen - moonPeople * MOON_AIR * dt);
      s.r.water = Math.max(0, s.r.water - moonPeople * MOON_AIR * dt * (this.has("closed_loop_water") && s.recycled ? RECYCLE_LOSS : 1));
    }
    // s.t is the calendar: one simulated second is one game minute
    s.t += dt;
    if (env) s.year = env.year + 1 + env.yearFrac;
    s.health = Math.max(0, Math.min(100, s.health + (EARTH_RECOVERY - pollution * POLLUTION_DAMAGE) * dt));

    this.decayOrbits(dt);
    const sats = s.builds.satellite ?? 0;
    if (this.era >= 3 && this.random() < (0.0006 * dt) / (1 + sats)) {
      const hit = 4 + this.random() * 10;
      s.health = Math.max(0, s.health - hit);
      this.log(`${DISASTERS[Math.floor(this.random() * DISASTERS.length)]} Earth health -${hit.toFixed(0)}%.`, "bad");
    }
    if (s.health < 50 && !s.seen.h50) { s.seen.h50 = 1; this.log("Earth is getting harder to live on. Crops are failing.", "bad"); }
    if (s.health < 20 && !s.seen.h20) { s.seen.h20 = 1; this.log("Earth is dying. Look to the sky.", "bad"); }
    this.learnByEra();
  }

  // ---------- discovery ----------
  knows(key: string) { return key in this.s.known; }
  /** Mark an encyclopedia entry as identified. Returns true if it was new. */
  learn(key: string) {
    if (key in this.s.known) return false;
    this.s.known[key] = this.s.t;
    this.onLearn(key);
    return true;
  }
  onLearn: (key: string) => void = () => {};
  /** A worker picked up a sample. */
  addSample(id: string) { this.s.samples[id] = (this.s.samples[id] ?? 0) + 1; }
  get samplesWaiting() { return Object.values(this.s.samples).reduce((a, b) => a + b, 0); }
  /** Naturalists work through samples: one takes this many game minutes. */
  static STUDY_TIME = 90;
  /** A naturalist's work. Identifies a sample when enough is done. Returns the mineral identified, if any. */
  studyWork(minutes: number): string | null {
    const s = this.s;
    const waiting = Object.keys(s.samples).filter((k) => s.samples[k] > 0);
    if (!waiting.length) return null;
    s.study += minutes;
    if (s.study < Game.STUDY_TIME) return null;
    s.study = 0;
    // study the unknown ones first, then the rest just confirm what you know
    const key = (k: string) => (k.startsWith(PLANT_SAMPLE) ? `plant:${k.slice(PLANT_SAMPLE.length)}` : `min:${k}`);
    const id = waiting.find((k) => !this.knows(key(k))) ?? waiting[0];
    s.samples[id]--;
    if (s.samples[id] <= 0) delete s.samples[id];
    if (!this.learn(key(id))) return null;
    // v0.161: a wild food plant
    if (id.startsWith(PLANT_SAMPLE)) {
      const p = PLANT[id.slice(PLANT_SAMPLE.length)];
      this.techVersion++;
      this.log(`Identified ${p.name} (${p.latin}). ${p.facts}${p.needs && !this.has(p.needs) ? ` Not food until you learn ${p.needs.replace(/_/g, " ")}.` : ""}`, "good");
      this.gainXP(4);
      return id;
    }
    const m = MINERAL[id];
    for (const el of Object.keys(parseFormula(m.formula))) this.learn(`el:${el}`);
    this.techVersion++; // bonuses may have changed
    this.log(`Identified ${m.name} (${m.formula}).${m.bonus ? ` ${m.bonus.text}.` : ""}`, "good");
    this.gainXP(4);
    return id;
  }
  /** v0.161: a wild plant the colony knows: taught by the elders, or identified from a sample */
  knowsPlant(id: string) { return (PLANT[id]?.lore && this.has("foraging_lore")) || this.knows(`plant:${id}`); }
  /** v0.161: how much more foragers find for the plants they know and can prepare */
  get plantFactor() { let f = 1; for (const p of PLANTS) if (this.knowsPlant(p.id) && (!p.needs || this.has(p.needs))) f += p.share; return f; }
  /** Bonus from identified minerals for a job (e.g. flint for gatherers). */
  discoveryBoost(jobId: string) {
    let b = 0;
    for (const m of MINERALS) if (m.bonus?.job === jobId && this.s.known[`min:${m.id}`] != null) b += m.bonus.boost;
    return b;
  }
  /** Elements become common knowledge once your era reaches the year they were found. */
  private eraSeen = -1;
  learnByEra() {
    const era = this.era;
    if (era === this.eraSeen) return;
    this.eraSeen = era;
    const year = ERA_YEAR[era];
    for (const e of ELEMENTS) if (e.discovered <= year && (e.discovered > 0 || era >= 2)) this.s.known[`el:${e.symbol}`] ??= this.s.t;
  }
}

/** Roughly what year each era stands for, to decide which elements people know about. */
export const ERA_YEAR = [-10000, -3000, 0, 1800, 1870, 1900, 1960, 1990, 2010];

/** Resources that are ideas or flows rather than things you stack. */
// 2026-12-07 restart #4: sticks and stones lie in a heap on open ground: no store to fill yet
export const UNCAPPED = new Set<string>(EMPTY ? ["knowledge", "sticks", "stones", "leaves"] : ["knowledge"]);
/** what tanks hold */
export const LIQUIDS = new Set<string>(["water", "acid", "tar", "oil", "fuel"]);
/** Storage space for one resource given how many of each building you have. */
export function storageCapFor(res: string, builds: Record<string, number>) {
  if (UNCAPPED.has(res)) return Infinity;
  let cap = 0;
  for (const b of BUILDINGS) if (b.store) cap += b.store * (builds[b.id] ?? 0);
  if (LIQUIDS.has(res)) for (const b of BUILDINGS) if (b.tank) cap += b.tank * (builds[b.id] ?? 0);
  // v0.153: hay and straw stand in stacks and ricks out in the open, not in the stores: a winter's worth a pasture
  if (res === "hay") cap += 9000 * (builds.pasture ?? 0);
  if (res === "manure") cap += 20000 * (builds.pasture ?? 0); // v0.164: the muck heap by the pens
  if (res === "straw") cap += 4000 * (builds.threshfloor ?? 0);
  return Math.max(cap, 300);
}
