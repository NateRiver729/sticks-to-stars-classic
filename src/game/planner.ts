// Planning tools: a production planner, the colony's flows as a chart, a bottleneck finder,
// statistics, and the atlas: a big book of goals worked out from everything in the game.
import { JOBS } from "../data/jobs";
import { BUILDING, BUILDINGS } from "../data/buildings";
import { TECHS } from "../data/techs";
import { RESOURCES, ERAS } from "../data/resources";
import { MISSIONS } from "../data/missions";
import type { Job, Recipe, ResourceId } from "../data/types";
import { DAY } from "../core/calendar";
import type { Game } from "./game";
import type { World } from "../world/world";

/** share of the day a worker spends working: sleep, meals and walking take the rest */
export const DUTY = { station: 0.55, field: 0.35 };
const ABSTRACT = new Set(["knowledge"]);

export interface Producer { job: Job; recipe?: Recipe; rate: number; inputs: Partial<Record<ResourceId, number>> }
/** every way to make a resource: jobs that output it, and furnace recipes */
export function producers(res: ResourceId): Producer[] {
  const out: Producer[] = [];
  for (const j of JOBS) {
    if (j.recipes) { for (const r of j.recipes) if (r.outputs[res]) out.push({ job: j, recipe: r, rate: r.outputs[res]!, inputs: r.inputs }); continue; }
    if (j.outputs[res]) out.push({ job: j, rate: j.outputs[res]!, inputs: j.inputs ?? {} });
  }
  return out;
}

export interface PlanNode {
  res: ResourceId;
  perDay: number;
  /** how it's made; undefined when nothing can */
  job?: string; recipe?: string;
  workers: number;
  building?: string; buildings: number;
  /** can't be made yet: the tech it needs */
  locked?: string;
  inputs: PlanNode[];
}
/** What it takes to make perDay of something: workers, buildings, and the same for each input, all the way down. */
export function plan(g: Game, res: ResourceId, perDay: number, depth = 0, seen = new Set<string>()): PlanNode {
  const all = producers(res).filter((p) => p.job.surface === "earth" || res === "oxygen" || res === "water" || res === "regolith" || res === "ice" || res === "helium3");
  const known = all.filter((p) => g.has(p.job.requires) && g.has(p.recipe?.requires));
  const p = known[0] ?? all[0];
  const node: PlanNode = { res, perDay, workers: 0, buildings: 0, inputs: [] };
  if (!p) return node;
  if (!known.length) node.locked = p.recipe?.requires ?? p.job.requires;
  node.job = p.job.id; node.recipe = p.recipe?.id;
  const duty = p.job.stations ? DUTY.station : DUTY.field;
  const perWorkerDay = p.rate * g.jobMultiplier(p.job.id) * g.workMultiplier * (p.job.stations ? 1 : g.handMultiplier) * DAY * duty;
  node.workers = perDay / perWorkerDay;
  const bld = p.job.stations?.[0];
  if (bld) { node.building = bld; node.buildings = Math.ceil(node.workers / Math.max(1, BUILDING[bld].capacity ?? 1)); }
  const key = `${res}`;
  if (depth >= 6 || seen.has(key)) return node;
  const next = new Set(seen); next.add(key);
  for (const [k, v] of Object.entries(p.inputs)) node.inputs.push(plan(g, k as ResourceId, (v! / p.rate) * perDay, depth + 1, next));
  return node;
}
/** totals over a plan: workers by job, buildings by kind, and raw materials at the bottom */
export function planTotals(n: PlanNode, acc = { workers: {} as Record<string, number>, buildings: {} as Record<string, number> }) {
  if (n.job) acc.workers[n.job] = (acc.workers[n.job] ?? 0) + n.workers;
  if (n.building) acc.buildings[n.building] = (acc.buildings[n.building] ?? 0) + n.workers;
  for (const c of n.inputs) planTotals(c, acc);
  return acc;
}

export interface FlowEdge { from: string; to: string; perDay: number }
/** What the colony is making right now, as a graph: resource → job → resource, from who is working at what. */
export function flowGraph(w: World) {
  const g = w.game, count: Record<string, number> = {};
  for (const u of w.units) if (u.job && (u.state === "station" || u.state === "work" || u.state === "walk")) count[u.job] = (count[u.job] ?? 0) + 1;
  const edges: FlowEdge[] = [];
  for (const [jid, n] of Object.entries(count)) {
    const j = JOBS.find((x) => x.id === jid);
    if (!j) continue;
    const pace = n * g.jobMultiplier(jid) * g.workMultiplier * DAY * (j.stations ? DUTY.station : DUTY.field);
    let inputs = j.inputs ?? {}, outputs = j.outputs;
    if (j.recipes) {
      const b = w.buildings.find((x) => j.stations?.includes(x.kind) && w.workersAt(x.uid).some((u) => u.job === jid));
      const r = b ? w.recipeFor(b, j) : undefined;
      if (!r) continue;
      inputs = r.inputs; outputs = r.outputs;
    }
    if (jid === "shaftminer") {
      // each mine brings up only what its deposit holds
      const mines = w.buildings.filter((b) => b.mine && w.workersAt(b.uid).some((u) => u.job === jid));
      const o: Partial<Record<ResourceId, number>> = {};
      for (const b of mines) o[b.mine!.res] = (o[b.mine!.res] ?? 0) + (j.outputs[b.mine!.res] ?? 0.9) / mines.length;
      outputs = o;
    }
    for (const [k, v] of Object.entries(inputs)) edges.push({ from: `res:${k}`, to: `job:${jid}`, perDay: v! * pace });
    for (const [k, v] of Object.entries(outputs)) if (!ABSTRACT.has(k) || jid === "thinker" || jid === "scholar" || jid === "researcher") edges.push({ from: `job:${jid}`, to: `res:${k}`, perDay: v! * pace });
  }
  // columns: raw materials on the left, each job one step right of what it uses
  const col = new Map<string, number>();
  for (let pass = 0; pass < 12; pass++) for (const e of edges) {
    const a = col.get(e.from) ?? 0;
    if ((col.get(e.to) ?? 0) < a + 1 && a < 20) col.set(e.to, a + 1);
    if (!col.has(e.from)) col.set(e.from, 0);
  }
  return { edges, col, count };
}

export interface Bottleneck { what: string; why: string; fix: string; people: number; severity: number }
/** Everything that's holding the colony back right now, worst first. */
export function bottlenecks(w: World): Bottleneck[] {
  const g = w.game, out: Bottleneck[] = [];
  const waiting = new Map<string, { n: number; job: string; reason: string; missing: string[] }>();
  for (const u of w.units) {
    if (u.state !== "station" || !u.job || !u.waiting) continue;
    const j = JOBS.find((x) => x.id === u.job)!;
    let missing: string[] = [];
    if (u.waiting === "inputs") {
      const b = w.buildings.find((x) => x.uid === u.building);
      const r = j.recipes && b ? (b.recipe ? j.recipes.find((x) => x.id === b.recipe) : undefined) : undefined;
      const inp = r ? r.inputs : j.inputs ?? {};
      missing = Object.entries(inp).filter(([k, v]) => g.s.r[k as ResourceId] < v! * 5).map(([k]) => k);
      if (j.recipes && !r) missing = ["ore or fuel for any recipe"];
    }
    const key = `${u.job}:${u.waiting}:${missing.join()}`;
    const e = waiting.get(key) ?? { n: 0, job: u.job, reason: u.waiting, missing };
    e.n++; waiting.set(key, e);
  }
  for (const e of waiting.values()) {
    const j = JOBS.find((x) => x.id === e.job)!;
    const who = `${e.n} ${j.name.toLowerCase()}${e.n > 1 ? "s" : ""}`;
    if (e.reason === "inputs") {
      const name = e.missing.map((k) => RESOURCES.find((r) => r.id === k)?.name.toLowerCase() ?? k).join(" and ");
      const makers = e.missing.flatMap((k) => producers(k as ResourceId).map((p) => p.job.name.toLowerCase())).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3);
      out.push({ what: `${who} waiting for ${name || "materials"}`, why: "Nothing to work with.", fix: makers.length ? `More ${makers.join(" or ")}s.` : "Find a way to make it.", people: e.n, severity: e.n * 3 });
    } else if (e.reason === "full") out.push({ what: `${who} stopped: output piled up`, why: "Their goods aren't being carried to storage.", fix: "Haulers, or more storage nearby.", people: e.n, severity: e.n * 2 });
    else if (e.reason === "heat") out.push({ what: `${who} can't get the furnace hot enough`, why: "The recipe needs more heat than the fuel gives.", fix: "Charcoal instead of wood, Bellows, or a firebrick lining.", people: e.n, severity: e.n * 2 });
    else if (e.reason === "flooded") out.push({ what: `${who} bailing a flooded mine`, why: "Water comes in faster than it's pumped out.", fix: "Horse gin pumps, or a wheel or engine within reach.", people: e.n, severity: e.n * 2 });
    else if (e.reason === "fitting") out.push({ what: `${who} fitting machine parts`, why: "A part wore out or is being changed.", fix: "Spare parts from a workshop halve the time.", people: e.n, severity: e.n });
    else if (e.reason === "power") out.push({ what: `${who} idle for want of power`, why: "Their machines run only on electricity.", fix: "More generators, a battery house, or a better grid.", people: e.n, severity: e.n * 3 });
    else if (e.reason === "exhausted") out.push({ what: `${who} at a worked-out mine`, why: "The deep reserve is gone.", fix: "Move them to another deposit.", people: e.n, severity: e.n * 3 });
  }
  const idle = w.workers.filter((u) => !u.job).length;
  if (idle) out.push({ what: `${idle} ${idle === 1 ? "person has" : "people have"} no job`, why: "Nobody told them what to do.", fix: "Give them work.", people: idle, severity: idle * 2 });
  if (g.population > g.housing) out.push({ what: `${g.population - g.housing} without a bed`, why: "Crowding slows everyone down.", fix: "Build housing.", people: g.population - g.housing, severity: (g.population - g.housing) * 2 });
  if (!g.hasFood) out.push({ what: "No food in store", why: "Hungry people work at 60%.", fix: "Foragers, herders or farmers.", people: g.population, severity: g.population * 4 });
  const full = (Object.keys(g.s.r) as ResourceId[]).filter((k) => Number.isFinite(g.cap(k)) && g.s.r[k] >= g.cap(k) - 1 && g.s.r[k] > 0);
  if (full.length) out.push({ what: `Storage full of ${full.slice(0, 4).map((k) => RESOURCES.find((r) => r.id === k)?.name.toLowerCase() ?? k).join(", ")}`, why: "Anything more is wasted.", fix: "Build storehouses or use it.", people: 0, severity: full.length });
  for (const b of w.buildings) {
    if (b.machine && !w.machineRunning(b) && !w.workersAt(b.uid).length) out.push({ what: `A ${BUILDING[b.kind].name.toLowerCase()} is broken down`, why: "A worn-out part needs replacing.", fix: "Spare parts, or put someone in it to fit the part.", people: 0, severity: 2 });
    const want = w.powerDemand(b), got = w.powerIn.get(b.uid) ?? 0;
    if (want > 0.5 && got < want * 0.5 && w.buildings.some((x) => x.kind === "waterwheel" || x.kind === "windmill" || x.kind === "steamengine")) out.push({ what: `${BUILDING[b.kind].name} short of power (${got.toFixed(1)} of ${want.toFixed(1)} kW)`, why: "No wheel, mill or engine with power to spare in reach.", fix: "Build one within 3 tiles.", people: 0, severity: 1 });
  }
  return out.sort((a, b) => b.severity - a.severity);
}

/** The atlas: goals worked out from the game's own contents, chapter by chapter. */
export interface Quest { id: string; chapter: number; text: string; done: boolean; progress?: number; kind: "tech" | "build" | "make" | "people" | "mission" | "know" | "era" }
export function atlas(g: Game): Quest[] {
  const q: Quest[] = [];
  const eraOf = (tech?: string) => (tech ? TECHS.find((t) => t.id === tech)?.era ?? 0 : 0);
  for (const t of TECHS) q.push({ id: `tech:${t.id}`, chapter: t.era, text: `Learn ${t.name}`, done: g.has(t.id), kind: "tech" });
  for (const b of BUILDINGS) if (b.max !== 0) q.push({ id: `build:${b.id}`, chapter: eraOf(b.requires), text: `Build ${b.surface === "moon" ? "on the Moon: " : ""}a ${b.name.toLowerCase()}`, done: (g.s.builds[b.id] ?? 0) > 0, kind: "build" });
  for (const r of RESOURCES) {
    const ch = Math.min(...JOBS.filter((j) => j.outputs[r.id] || j.recipes?.some((x) => x.outputs[r.id])).map((j) => eraOf(j.requires)), 9);
    for (const [n, label] of [[1, "first"], [100, "100"], [1000, "1,000"]] as const) q.push({ id: `make:${r.id}:${n}`, chapter: Math.min(8, ch === 9 ? 0 : ch) + (n === 1000 ? 1 : 0), text: n === 1 ? `Make your first ${r.name.toLowerCase()}` : `Have ${label} ${r.name.toLowerCase()} in store`, done: (g.s.r[r.id] ?? 0) >= n, progress: Math.min(1, (g.s.r[r.id] ?? 0) / n), kind: "make" });
  }
  for (const [n, ch] of [[3, 0], [5, 0], [10, 1], [20, 2], [30, 3], [50, 4], [75, 5], [100, 6]] as const) q.push({ id: `people:${n}`, chapter: ch, text: `Grow to ${n} people`, done: g.population >= n || g.s.level >= n, progress: Math.min(1, g.population / n), kind: "people" });
  for (const m of MISSIONS) q.push({ id: `mission:${m.id}`, chapter: Math.max(7, eraOf(m.requires)), text: `Fly ${m.name}`, done: (g.s.flown[m.id] ?? 0) > 0, kind: "mission" });
  const known = Object.keys(g.s.known).length;
  for (const [n, ch] of [[5, 0], [20, 1], [50, 2], [100, 3]] as const) q.push({ id: `know:${n}`, chapter: ch, text: `Identify ${n} things for the encyclopedia`, done: known >= n, progress: Math.min(1, known / n), kind: "know" });
  for (let e = 0; e < ERAS.length; e++) {
    const all = TECHS.filter((t) => t.era === e);
    if (all.length) q.push({ id: `era:${e}`, chapter: e, text: `Learn every ${ERAS[e].name} technology`, done: all.every((t) => g.has(t.id)), progress: all.filter((t) => g.has(t.id)).length / all.length, kind: "era" });
  }
  // once done, a goal stays done (stock gets used up again)
  for (const x of q) { const k = `q:${x.id}`; if (x.done) g.s.seen[k] ??= g.s.t; else if (g.s.seen[k] != null) { x.done = true; x.progress = 1; } }
  return q.sort((a, b) => a.chapter - b.chapter);
}

/** A rolling record of stocks and people, one sample per game hour, for the statistics charts. */
export class History {
  t: number[] = [];
  series = new Map<string, number[]>();
  constructor(public max = 24 * 60) {}
  sample(g: Game, w: World) {
    if (this.t.length && g.s.t - this.t[this.t.length - 1] < 60) return;
    this.t.push(g.s.t);
    const put = (k: string, v: number) => { const a = this.series.get(k) ?? new Array(this.t.length - 1).fill(0); a.push(v); this.series.set(k, a); };
    for (const r of RESOURCES) put(`res:${r.id}`, g.s.r[r.id] ?? 0);
    put("people", g.population); put("health", g.s.health); put("pollution", w.pollution);
    put("power", w.powerTotals().avail);
    if (this.t.length > this.max) { this.t.shift(); for (const a of this.series.values()) a.shift(); }
  }
}
