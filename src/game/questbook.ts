import { CLASSIC, EMPTY } from "../core/mode";
import { CLASSIC_RES } from "../data/classic";
// The quest book: every step from one person with nothing to a working space program, generated from
// the game's own contents so it grows with every update. Each resource, building, technology, job,
// mineral, element, mission and milestone gets a ladder of quests, and each rung needs the one below.
// A quest, once done, stays done.
import { NODE_KIND } from "../data/nodes";
import { BUILDINGS } from "../data/buildings";
import { DESIGNS } from "../data/machines";
import { JOBS } from "../data/jobs";
import { MISSIONS } from "../data/missions";
import { ERAS, RESOURCES, RESOURCE_NAME } from "../data/resources";
import { TECHS } from "../data/techs";
import type { ResourceId } from "../data/types";
import { MATERIAL } from "../science/materials";
import { MINERALS } from "../science/minerals";
import { ELEMENTS } from "../science/elements";
import { DAY } from "../core/calendar";
import type { Game } from "./game";
import { CHAPTERS, MILESTONES, QUEST_NAMES } from "../data/questnames";
import { MAIN_TECHS } from "./mainline";
import { bodiesKnown } from "./sky";
import { FIRST_HOUR } from "./firsthour";

/** what quests measure against, worked out once per check */
export interface QuestCtx { /** restart #9: roofs to sleep under */ roofs?: number; g: Game; jobs: Record<string, number>; kW: number; /** "kind:slot:option" for every part fitted somewhere */ parts: Set<string>; /** share of Earth seen, 0..1 */ explored?: number }
export interface QuestDef {
  id: string;
  /** era, 0 = Survival */
  chapter: number;
  /** a heading within the chapter: "Research", "Copper", "Buildings", ... */
  group: string;
  title: string;
  /** what it asks, plainly ("Learn Pottery"), when the title is a name */
  task?: string;
  desc: string;
  /** quests that must be done first */
  req: string[];
  goal: number;
  measure: (c: QuestCtx) => number;
  /** given when the quest is done */
  reward?: Partial<Record<ResourceId, number>>;
  /** drawn as lines in the book but not required (hand-made pages show the way through) */
  links?: string[];
  /** 2026-12-09 restart #9: XP given when done (the restart's only reward), why it matters, a side quest, and
   *  what clicking it in What now does ("node:deadwood", "build:leanto", "fire", "far", "level") */
  xp?: number;
  icon?: string;
  why?: string;
  side?: boolean;
  act?: string;
}

const fmt = (n: number) => n.toLocaleString("en-US");
const TECH_ERA = Object.fromEntries(TECHS.map((t) => [t.id, t.era])) as Record<string, number>;
const eraOf = (tech?: string) => (tech ? TECH_ERA[tech] ?? 0 : 0);
const TECH_REQ = Object.fromEntries(TECHS.map((t) => [t.id, t.requires ?? []])) as Record<string, string[]>;
const depthMemo: Record<string, number> = {};
const depthOfTech = (id: string): number => depthMemo[id] ?? (depthMemo[id] = (TECH_REQ[id] ?? []).length ? 1 + Math.max(...TECH_REQ[id].map(depthOfTech)) : 0);
const lastEra = ERAS.length - 1;
/** amounts ever made: 1, 5, 10, 25, 50, 100, 250, ... up to a million */
export const MAKE_STEPS = [1, 1e3, 1e5];
/** amounts held at once */
export const HOLD_STEPS = [1e4];
/** v0.312: the working stock a stock quest asks for, in kg */
export const STOCK_KG = 2;
export const BUILD_STEPS = [1, 25];
export const STAFF_STEPS = [1, 25];
/** the most made in one day */
export const DAY_STEPS = [1e3];
/** Index of the largest make rung at or below n. */
const rungIdx = (n: number) => { let k = 0; MAKE_STEPS.forEach((m, i) => { if (m <= n) k = i; }); return k; };
export const RECIPE_STEPS = [1, 1e4];

/** the technologies big enough to have a gathering quest before them: the main line, and the dearest fifth
 *  of each era */
export const BIG_TECHS = new Set<string>(MAIN_TECHS);
for (let e = 0; e <= lastEra; e++) {
  const ts = TECHS.filter((t) => t.era === e).sort((a, b) => (b.cost.knowledge ?? 0) - (a.cost.knowledge ?? 0));
  ts.slice(0, Math.max(1, Math.round(ts.length / 5))).forEach((t) => BIG_TECHS.add(t.id));
}

function build(): QuestDef[] {
  const q: QuestDef[] = [];
  // ---- research ----
  for (const t of TECHS) q.push({ id: `tech:${t.id}`, chapter: t.era, group: "Research", title: `Learn ${t.name}`, desc: t.description, req: (t.requires ?? []).map((r) => `tech:${r}`), goal: 1, measure: (c) => (c.g.has(t.id) ? 1 : 0) });
  // one gathering quest, only before the big technologies (the main line and the dearest fifth of each
  // era): get everything it costs into store at once
  const handMade = new Set(["fire", "stone_tools", "language", "shelter"]);
  for (const t of TECHS) {
    const parts = Object.entries(t.cost).filter(([, v]) => v! > 0);
    if (handMade.has(t.id) || !parts.length || !BIG_TECHS.has(t.id)) continue;
    const list = parts.map(([k, v]) => `${fmt(v!)} ${(RESOURCE_NAME[k as ResourceId] ?? k).toLowerCase()}`).join(", ");
    q.push({ id: `prep:${t.id}`, chapter: t.era, group: "Research", title: `Gather for ${t.name}`, desc: `Have it all in store at once: ${list}.`, req: (t.requires ?? []).map((r) => `tech:${r}`), goal: parts.length, measure: (c) => (c.g.has(t.id) ? parts.length : parts.filter(([k, v]) => (c.g.s.r[k as ResourceId] ?? 0) >= v!).length) });
  }
  for (let e = 0; e <= lastEra; e++) {
    const all = TECHS.filter((t) => t.era === e);
    if (all.length) q.push({ id: `era:${e}`, chapter: e, group: "Research", title: `Learn every ${ERAS[e].name} technology`, desc: `All ${all.length} of them: ${all.map((t) => t.name).join(", ")}.`, req: [`start:${e}`], goal: all.length, measure: (c) => all.filter((t) => c.g.has(t.id)).length });
    // the way into each main line: open as soon as the line before it is finished
    const ch = CHAPTERS[e];
    if (ch) q.push({ id: `start:${e}`, chapter: e, group: "Research", title: ch.start, task: `Begin ${ch.name}`, desc: ch.startWhy, req: [e === 0 ? "fs:camp" : `era:${e - 1}`], goal: 1, measure: () => 1 });
  }
  // goals on each main line that aren't technologies: going out, growing, surviving, looking up
  for (const m of MILESTONES) {
    const measure = m.kind === "explore" ? (c: QuestCtx) => c.explored ?? 0 : m.kind === "people" ? (c: QuestCtx) => c.g.population : m.kind === "days" ? (c: QuestCtx) => c.g.s.t / DAY : m.kind === "toolstone" ? (c: QuestCtx) => c.g.s.toolstone ?? 0 : (c: QuestCtx) => bodiesKnown(c.g);
    q.push({ id: m.id, chapter: m.era, group: "Milestones", title: m.name, task: m.task, desc: m.why, req: [`start:${m.era}`], goal: m.goal, measure });
  }
  // ---- making things ----
  for (const r of RESOURCES) {
    const makers = JOBS.filter((j) => j.outputs[r.id] || j.recipes?.some((x) => x.outputs[r.id]));
    // v0.135: a job that gathers from the land needs whatever the node it gathers from needs (honey from wild nests needs honey hunting)
    // v0.195: a station job that makes it only by a recipe needs that recipe's technology (birch tar needs Birch tar, not just stone tools)
    const need = (j: (typeof JOBS)[number]) => {
      const recs = j.recipes?.filter((x) => x.outputs[r.id]);
      if (recs?.length) return recs.map((x) => x.requires ?? j.requires).filter(Boolean).sort((a, b) => eraOf(a) - eraOf(b) || depthOfTech(a!) - depthOfTech(b!))[0] ?? j.requires;
      return j.requires ?? (j.nodes ?? []).map((k) => NODE_KIND[k]).find((nk) => nk?.gives === r.id && nk.requires)?.requires;
    };
    const first = makers.map(need).filter(Boolean).sort((a, b) => eraOf(a) - eraOf(b))[0];
    const ch = makers.length ? Math.min(...makers.map((j) => eraOf(need(j)))) : 0;
    const name = RESOURCE_NAME[r.id].toLowerCase(), facts = MATERIAL[r.id as ResourceId]?.facts ?? "";
    MAKE_STEPS.forEach((n, i) => {
      const prev = i ? `make:${r.id}:${MAKE_STEPS[i - 1]}` : first ? `tech:${first}` : undefined;
      q.push({ id: `make:${r.id}:${n}`, chapter: Math.min(lastEra, ch + i), group: RESOURCE_NAME[r.id], title: n === 1 ? `Make your first ${name}` : `Make ${fmt(n)} ${name} in all`, desc: facts, req: prev ? [prev] : [], goal: n, measure: (c) => c.g.s.made?.[r.id] ?? 0 });
    });
    DAY_STEPS.forEach((n) => q.push({ id: `day:${r.id}:${n}`, chapter: Math.min(lastEra, ch + rungIdx(n)), group: RESOURCE_NAME[r.id], title: `Make ${fmt(n)} ${name} in a single day`, desc: `A steady supply, not a lucky week: it takes enough people, tools and materials all working at once.`, req: [`make:${r.id}:${MAKE_STEPS[rungIdx(n)]}`], goal: n, measure: (c) => c.g.s.bestDay?.[r.id] ?? 0 }));
    // v0.312: things made a few grams at a time to be worn out at work (harpoons, laser rods, separation bolts) get a road quest:
    // keep a small stock, so the people who use them never run dry
    const recs = makers.flatMap((j) => j.recipes?.filter((x) => x.outputs[r.id]) ?? []);
    if (recs.length && !makers.some((j) => j.outputs[r.id]) && recs.every((x) => (x.outputs[r.id] ?? 1) <= 0.05)) {
      const nm = RESOURCE_NAME[r.id];
      q.push({ id: `stock:${r.id}`, chapter: ch, group: nm, title: `A Stock of ${nm}`, task: `Hold ${STOCK_KG} kg of ${name} at once`, desc: `${nm} wear out in use and have to be replaced: keep a few on the shelf so the people who need them never run dry. ${facts}`.trim(), req: [`make:${r.id}:1`], goal: STOCK_KG, measure: (c) => c.g.s.r[r.id] ?? 0 });
    }
    HOLD_STEPS.forEach((n) => q.push({ id: `hold:${r.id}:${n}`, chapter: Math.min(lastEra, ch + rungIdx(n)), group: RESOURCE_NAME[r.id], title: `Hold ${fmt(n)} ${name} at once`, desc: `Stock on hand, not just made: it takes storage and a surplus.`, req: [`make:${r.id}:${MAKE_STEPS[rungIdx(n)]}`], goal: n, measure: (c) => c.g.s.r[r.id] ?? 0 }));
  }
  // ---- every recipe ----
  for (const j of JOBS) for (const r of j.recipes ?? []) {
    const out = Object.keys(r.outputs)[0];
    RECIPE_STEPS.forEach((n, i) => q.push({ id: `recipe:${j.id}:${r.id}:${n}`, chapter: Math.min(lastEra, eraOf(r.requires ?? j.requires) + i), group: "Recipes", title: n === 1 ? `Make ${r.name.toLowerCase()} (${j.name.toLowerCase()})` : `Make ${fmt(n)} of ${r.name.toLowerCase()}`, desc: `${Object.keys(r.inputs).map((k) => RESOURCE_NAME[k as ResourceId]?.toLowerCase() ?? k).join(", ")} into ${RESOURCE_NAME[out as ResourceId]?.toLowerCase() ?? out}.${r.minTemp ? ` Needs ${r.minTemp} °C.` : ""}`, req: [i ? `recipe:${j.id}:${r.id}:${RECIPE_STEPS[i - 1]}` : r.requires ? `tech:${r.requires}` : j.requires ? `tech:${j.requires}` : ""].filter(Boolean), goal: n, measure: (c) => c.g.s.byRecipe?.[r.id] ?? 0 }));
  }
  // ---- machine parts ----
  for (const [kind, slots] of Object.entries(DESIGNS)) {
    const b = BUILDINGS.find((x) => x.id === kind);
    if (!b) continue;
    for (const sl of slots) sl.options.forEach((o, i) => { if (!i) return; q.push({ id: `part:${kind}:${sl.id}:${o.id}`, chapter: Math.min(lastEra, Math.max(eraOf(o.requires), eraOf(b.requires))), group: "Machine parts", title: `Fit ${o.name.toLowerCase()} to a ${b.name.toLowerCase()}`, desc: o.note, req: [`build:${kind}:1`, ...(o.requires ? [`tech:${o.requires}`] : [])], goal: 1, measure: (c) => (c.parts.has(`${kind}:${sl.id}:${o.id}`) ? 1 : 0) }); });
  }
  // ---- buildings ----
  for (const b of BUILDINGS) {
    if (b.max === 0) continue;
    const steps = BUILD_STEPS.filter((n) => !b.max || n <= b.max);
    const where = b.surface === "moon" ? " on the Moon" : "";
    steps.forEach((n, i) => q.push({ id: `build:${b.id}:${n}`, chapter: Math.min(lastEra, eraOf(b.requires) + (n >= 10 ? 1 : 0)), group: "Buildings", title: n === 1 ? `Build a ${b.name.toLowerCase()}${where}` : `Have ${n} of the ${b.name.toLowerCase()}${where}`, desc: b.description, req: [i ? `build:${b.id}:${steps[i - 1]}` : b.requires ? `tech:${b.requires}` : ""].filter(Boolean), goal: n, measure: (c) => c.g.s.builds[b.id] ?? 0 }));
  }
  // ---- people at work ----
  for (const j of JOBS) STAFF_STEPS.forEach((n, i) => q.push({ id: `staff:${j.id}:${n}`, chapter: Math.min(lastEra, eraOf(j.requires) + (n >= 10 ? 1 : 0)), group: "People at work", title: `${n} ${j.name.toLowerCase()}${n === 1 ? "" : "s"} at work${j.surface === "moon" ? " on the Moon" : ""}`, desc: `${j.verb}.`, req: [i ? `staff:${j.id}:${STAFF_STEPS[i - 1]}` : j.requires ? `tech:${j.requires}` : ""].filter(Boolean), goal: n, measure: (c) => c.jobs[j.id] ?? 0 }));
  // ---- discovery: minerals and elements ----
  // a hub each, so the tree folds a hundred minerals and elements under one branch until you open it
  const minerals = (c: QuestCtx) => Object.keys(c.g.s.known).filter((k) => k.startsWith("min:")).length;
  const elements = (c: QuestCtx) => Object.keys(c.g.s.known).filter((k) => k.startsWith("el:")).length;
  q.push({ id: "hub:minerals", chapter: 0, group: "Minerals", title: "Identify your first mineral", desc: `Naturalists study the rock samples workers bring back. There are ${MINERALS.length} to find.`, req: ["tech:natural_history"], goal: 1, measure: minerals });
  q.push({ id: "hub:elements", chapter: 2, group: "Elements", title: "Know your first element", desc: `Copper, tin, gold, lead and the rest: ${ELEMENTS.length} in all, each known once your era reaches the year it was found.`, req: ["tech:mining"], goal: 1, measure: elements });
  for (const m of MINERALS) q.push({ id: `mineral:${m.id}`, chapter: m.oreOf ? 1 : 0, group: "Minerals", title: `Identify ${m.name}`, desc: `${m.formula}. ${m.facts}`, req: ["hub:minerals"], goal: 1, measure: (c) => (c.g.s.known[`min:${m.id}`] != null ? 1 : 0) });
  for (const e of ELEMENTS) {
    const ch = e.discovered <= 0 ? 2 : e.discovered < 1700 ? 2 : e.discovered < 1800 ? 3 : e.discovered < 1880 ? 4 : e.discovered < 1940 ? 5 : 6;
    q.push({ id: `element:${e.symbol}`, chapter: ch, group: "Elements", title: `Know ${e.name} (${e.symbol})`, desc: `Element ${e.z}, ${e.mass.toFixed(2)} g/mol. ${e.discovered > 0 ? `First isolated in ${e.discovered}.` : "Known since ancient times."}`, req: ["hub:elements"], goal: 1, measure: (c) => (c.g.s.known[`el:${e.symbol}`] != null ? 1 : 0) });
  }
  // ---- missions ----
  for (const m of MISSIONS) [1, 3, 10].forEach((n, i) => { if (m.once && n > 1) return; q.push({ id: `mission:${m.id}:${n}`, chapter: Math.max(7, eraOf(m.requires)), group: "Space", title: n === 1 ? `Fly ${m.name}` : `Fly ${m.name} ${n} times`, desc: m.description, req: [i ? `mission:${m.id}:${[1, 3, 10][i - 1]}` : m.requires ? `tech:${m.requires}` : ""].filter(Boolean), goal: n, measure: (c) => c.g.s.flown[m.id] ?? 0 }); });
  // ---- milestones ----
  // big round milestones only (v0.34 cut the ladders down: one rung per real step up)
  const levels = [2, 3, 4, 10, 25, 50, 100, 200];
  levels.forEach((l, i) => q.push({ id: `level:${l}`, chapter: Math.min(lastEra, Math.floor(Math.log2(l))), group: "Milestones", title: `Reach level ${l}`, desc: `${l} people in the colony, each one a pair of hands and a mouth to feed.`, req: i ? [`level:${levels[i - 1]}`] : [], goal: l, measure: (c) => c.g.s.level }));
  const days = [7, 365, 3652, 36525];
  days.forEach((d, i) => q.push({ id: `days:${d}`, chapter: Math.min(lastEra, Math.floor(Math.log10(d) * 2)), group: "Milestones", title: d < 365 ? `Last ${d} day${d > 1 ? "s" : ""}` : `Last ${Math.round(d / 365.25)} year${d >= 730 ? "s" : ""}`, desc: "Keep the colony alive through every season.", req: i ? [`days:${days[i - 1]}`] : [], goal: d, measure: (c) => c.g.s.t / DAY }));
  [1, 10, 100, 1e3, 1e4].forEach((kW, i) => q.push({ id: `power:${kW}`, chapter: Math.min(lastEra, 2 + i), group: "Milestones", title: `Have ${fmt(kW)} kW of power on hand`, desc: "Water wheels, windmills, engines and power stations, all at once.", req: i ? [`power:${[1, 10, 100, 1e3, 1e4][i - 1]}`] : ["tech:water_wheel"], goal: kW, measure: (c) => c.kW }));
  [10, 25, 50, 100, 250, 500].forEach((n, i) => q.push({ id: `known:${n}`, chapter: Math.min(lastEra, i), group: "Milestones", title: `Fill ${n} pages of the encyclopedia`, desc: "Minerals identified, elements known and things studied.", req: i ? [`known:${[10, 25, 50, 100, 250, 500][i - 1]}`] : [], goal: n, measure: (c) => Object.keys(c.g.s.known).length }));
  return q;
}

/** v0.329: Classic keeps only quests its content can finish: no minerals, elements, machine parts or sky,
 *  only the original resources, and nothing whose prerequisite was cut */
function classicQuests(q: QuestDef[]): QuestDef[] {
  const resOk = (id: string) => { const m = id.match(/^(make|day|hold|stock):([a-z0-9]+)/); return !m || CLASSIC_RES.has(m[2]); };
  const drop = /^(hub|mineral|element|part|recipe|power|known):|^ms:(toolstone|bodies):/;
  let kept = q.filter((d) => !drop.test(d.id) && resOk(d.id));
  for (let changed = true; changed;) {
    const ids = new Set(kept.map((d) => d.id));
    const next = kept.filter((d) => d.req.every((r) => ids.has(r)));
    changed = next.length !== kept.length; kept = next;
  }
  for (const d of kept) if (d.links) { const ids = new Set(kept.map((x) => x.id)); d.links = d.links.filter((l) => ids.has(l)); }
  return kept;
}
/** a quest on an era's road: technologies, their gathering steps, milestones and each first make/build/staff */
export const roadOf = (q: QuestDef) => q.id.startsWith("tech:") || q.id.startsWith("prep:") || q.id.startsWith("part:") || q.id.startsWith("era:") || q.id.startsWith("start:") || q.id.startsWith("ms:") || q.id.startsWith("stock:") || /^(make|build|staff|recipe|mission):.*:1$/.test(q.id);
/** v0.334: Z cut the mastery chapters (the long make/hold/build/staff ladders past what an era needs).
 *  The road, First steps, minerals and elements stay; a road quest that waited on a ladder no longer does. */
function noMastery(q: QuestDef[]): QuestDef[] {
  const keep = q.filter((d) => d.group === "First steps" || /^(hub|mineral|element):/.test(d.id) || roadOf(d));
  const ids = new Set(keep.map((d) => d.id));
  for (const d of keep) { if (d.req) d.req = d.req.filter((r) => ids.has(r)); if (d.links) d.links = d.links.filter((l) => ids.has(l)); }
  return keep;
}
const QUESTS_RAW: QuestDef[] = CLASSIC ? classicQuests(build()) : build();
for (const d of QUESTS_RAW) if (d.id.startsWith("prep:")) { const t = QUESTS_RAW.find((x) => x.id === `tech:${d.id.split(":")[1]}`); if (t) (t.links ??= []).push(d.id); }

// ---- first steps: written by hand. The opening minutes, one person to a working camp. Some are new,
// some are the book's own quests given words; every one says why it matters and where it leads. ----
const people = (c: QuestCtx) => c.g.population;
const working = (c: QuestCtx) => Object.values(c.jobs).reduce((a, b) => a + b, 0);
const made = (r: string) => (c: QuestCtx) => c.g.s.made?.[r] ?? 0;
export interface FirstStep { id: string; title: string; desc: string; at: [number, number]; reward?: Partial<Record<ResourceId, number>>; links?: string[]; def?: Omit<QuestDef, "id" | "title" | "desc" | "chapter" | "group"> }
export const FIRST_STEPS: FirstStep[] = [
  { id: "make:sticks:1", at: [0, 2], title: "Pick up a stick", desc: "Click a pile of fallen sticks. Your one person walks over, gathers an armful and carries it home. Every tool, fire and house starts here." },
  { id: "fs:sticks", at: [1, 1], title: "An armful of sticks", desc: "Gather 10 sticks. Every load brought home is experience: watch the level bar at the top fill.", reward: { food: 5 }, def: { req: ["make:sticks:1"], goal: 10, measure: made("sticks") } },
  { id: "make:stones:1", at: [1, 2], title: "Stones", desc: "Click a rock. Sticks and stones together make your first tools and your first fire." },
  { id: "make:fiber:1", at: [1, 3], title: "Grass for string", desc: "Click a tuft of tall grass. Fibre ties a blade to a handle and makes beds and baskets." },
  { id: "make:food:1", at: [1, 4], title: "Something to eat", desc: "Food only ever goes down on its own. Click a berry bush and keep it coming in before the store runs dry." },
  { id: "level:2", at: [2, 0], title: "A second pair of hands", desc: "At level 2 a stranger walks out of the wild and joins your camp. One more person every level, for as long as the colony lasts.", links: ["fs:sticks"] },
  { id: "fs:job", at: [3, 0], title: "Put them to work", desc: "Click the newcomer and pick a job from the card that pops up. A gatherer brings back sticks, stones and fibre by themselves; a forager keeps the food coming.", reward: { sticks: 10 }, def: { req: ["level:2"], goal: 2, measure: working } },
  { id: "build:leanto:1", at: [4, 0], title: "Somewhere to sleep", desc: "Everyone needs a bed or they sleep cold. Choose Lean-to on the bar at the bottom of the screen, then click the ground near camp.", links: ["fs:job"] },
  { id: "tech:fire", at: [2, 2], title: "Learn Fire", desc: "Open the tech tree (T). Fire costs sticks and stones, and keeps people warm at night. Later it fires the kiln, the forge and the steam engine.", links: ["make:stones:1", "fs:sticks"] },
  { id: "tech:stone_tools", at: [2, 3], title: "Learn Stone tools", desc: "A sharp stone lashed to a stick. Woodcutting, digging and every tool after it begin with this.", links: ["make:stones:1", "make:fiber:1"] },
  { id: "tech:language", at: [2, 4], title: "Learn Language", desc: "Words let people teach each other, and teaching is knowledge. Knowledge pays for almost every technology after the first few.", links: ["make:food:1"] },
  { id: "build:campfire:1", at: [3, 2], title: "Light the campfire", desc: "People near a fire stay warm through the night, and a fire is where thinkers sit and think." },
  { id: "make:wood:1", at: [3, 3], title: "Fell a tree", desc: "With stone tools, click a tree: a woodcutter turns it into timber, the stuff of huts, carts and charcoal.", links: ["tech:stone_tools"] },
  { id: "staff:thinker:1", at: [4, 3], title: "The first thinker", desc: "Give one person the Thinker job by the fire. Knowledge starts to trickle in, and the tech tree opens up.", links: ["tech:language", "build:campfire:1"] },
  { id: "build:stockpile:1", at: [5, 0], title: "A place for everything", desc: "Camp holds very little. A stockpile holds more of everything, and gives people somewhere close to drop what they carry.", links: ["build:leanto:1"] },
  { id: "level:3", at: [3, 1], title: "Three around the fire", desc: "Each level takes a little more experience than the last, and each one brings another person to camp." },
  { id: "level:4", at: [4, 1], title: "A band of four", desc: "Four people: enough to gather, forage, chop and think all at once." },
  { id: "fs:busy", at: [5, 1], title: "Nobody idle", desc: "At least four people and every one of them with a job. An idle pair of hands is the most expensive thing in camp.", reward: { food: 15 }, def: { req: ["level:4"], goal: 1, measure: (c) => (people(c) >= 4 && working(c) >= people(c) ? 1 : 0) } },
  { id: "tech:shelter", at: [4, 2], title: "Learn Shelter", desc: "Walls and a roof. Huts sleep two and keep the weather out.", links: ["make:wood:1"] },
  { id: "build:hut:1", at: [5, 2], title: "Build a hut", desc: "Timber, stones and fibre. More beds mean more people can join as you level up." },
  { id: "fs:camp", at: [6, 2], title: "The camp stands", desc: "Six people, a fire, tools, words and a roof. From here the road runs on through Settlement, Metal and Industry, all the way to Mars.", reward: { knowledge: 20 }, def: { req: ["build:hut:1", "staff:thinker:1", "fs:busy"], goal: 6, measure: people } },
];
for (const f of FIRST_STEPS) {
  const d = QUESTS_RAW.find((x) => x.id === f.id);
  if (d) { d.title = f.title; d.desc = f.desc; d.reward = f.reward; d.links = f.links; d.group = "First steps"; d.chapter = 0; }
  else QUESTS_RAW.push({ id: f.id, title: f.title, desc: f.desc, chapter: 0, group: "First steps", reward: f.reward, links: f.links, ...f.def! });
}

// ---- names: the main lines' quests by name, with what they ask kept as the task ----
for (const d of QUESTS_RAW) {
  const key = d.id.replace(/:1$/, "");
  const name = QUEST_NAMES[key];
  if (d.id.startsWith("era:")) { const ch = CHAPTERS[Number(d.id.slice(4))]; if (ch) { d.task = d.title; d.title = ch.end; } continue; }
  if (name) { d.task = d.title; d.title = name; }
}
for (const d of QUESTS_RAW) if (d.id.startsWith("prep:")) { const t = QUESTS_RAW.find((x) => x.id === `tech:${d.id.slice(5)}`); if (t?.task) { d.task = d.title; d.title = `Gather for ${t.title}`; } }

export const QUESTS: QuestDef[] = EMPTY ? FIRST_HOUR : noMastery(QUESTS_RAW);
export const QUEST = Object.fromEntries(QUESTS.map((x) => [x.id, x])) as Record<string, QuestDef>;
export const QUEST_GROUPS = [...new Set(QUESTS.map((x) => x.group))];
/** the quests each quest opens */
export const QUEST_CHILDREN: Record<string, string[]> = {};
for (const d of QUESTS) for (const r of d.req) (QUEST_CHILDREN[r] ??= []).push(d.id);

export function isDone(g: Game, id: string) { return g.s.quests?.[id] != null; }
/** all its quests before it are done */
export function isOpen(g: Game, d: QuestDef) { return d.req.every((r) => !QUEST[r] || isDone(g, r)); }
export function progress(c: QuestCtx, d: QuestDef) { return isDone(c.g, d.id) ? 1 : Math.min(1, d.measure(c) / d.goal); }

/** Mark every quest that is open and reached; returns the ones just finished. A finished quest can open
 *  the next rung, so it goes round until nothing more changes. */
export function checkQuests(c: QuestCtx): QuestDef[] {
  const s = c.g.s, done: QuestDef[] = [];
  s.quests ??= {};
  for (let pass = 0; pass < 20; pass++) {
    let more = false;
    for (const d of QUESTS) {
      if (s.quests[d.id] != null || !isOpen(c.g, d)) continue;
      if (d.measure(c) >= d.goal) {
        s.quests[d.id] = s.t; done.push(d); more = true;
        for (const [k, v] of Object.entries(d.reward ?? {})) s.r[k as ResourceId] = (s.r[k as ResourceId] ?? 0) + v!;
        if (d.xp) c.g.gainXP(d.xp);
      }
    }
    if (!more) break;
  }
  return done;
}
