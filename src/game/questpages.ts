// The quest book's pages. Like the great modpack quest books: a list of chapters down the side, each
// chapter one page of quests joined by lines, several open at once, and every quest saying why it
// matters. The first page is laid out by hand; the rest follow the game's own eras:
//   First steps → for each era, "the road" (its technologies and the first of everything they open)
//   and "mastery" (the long ladders: make more, hold more, staff more) → minerals and elements.
import { CHAPTERS } from "../data/questnames";
import { QUEST, QUESTS, QUEST_CHILDREN, FIRST_STEPS, roadOf, type QuestDef } from "./questbook";
import { MAIN_TECHS, techDepth } from "./mainline";
import { ERAS, RESOURCE_NAME } from "../data/resources";
import { TECHS } from "../data/techs";
import { BUILDINGS } from "../data/buildings";
import { JOBS } from "../data/jobs";
import type { ResourceId } from "../data/types";
import { ELEMENTS } from "../science/elements";
import { NODE_KINDS } from "../data/nodes";
import { MISSIONS } from "../data/missions";
import { webLayout } from "./web";
import { EMPTY } from "../core/mode";
import { CHAPTER1, FIRST_AT, MAIN_LINE } from "./firsthour";

export interface QuestPage {
  id: string;
  title: string;
  /** one line under the title */
  sub: string;
  era: number;
  quests: string[];
  /** grid position of each quest (columns left to right, rows top to bottom) */
  at: Record<string, { x: number; y: number }>;
  /** headings drawn on the page (difficulty tiers), in grid units */
  labels?: { x: number; y: number; text: string; sub?: string; /** a banner over this quest */ of?: string }[];
  /** lines to draw, from → to, both on this page */
  edges: [string, string][];
  cols: number;
  rows: number;
  /** v0.210: laid out as a web around the start (Path of Exile style) rather than in a grid */
  radial?: boolean;
  /** the chapter's main line, in order */
  line?: string[];
}

// the road: each technology, the one gathering quest before it, the first of everything it opens, and
// the era's goal. Everything that counts higher (make 5, 10, 25...) is mastery.

/** Prestige: how much a quest is worth, from its difficulty and how much rides on it. Every quest has one
 *  of five ranks, each with its own frame: 1 Common, 2 Notable, 3 Major, 4 Epic, 5 Legendary. */
export type Prestige = 1 | 2 | 3 | 4 | 5;
export const PRESTIGE_NAME = ["", "Common", "Notable", "Major", "Epic", "Legendary"] as const;
export const PRESTIGE_WHY = ["", "A small step.", "Opens something new, or takes real effort.", "A real milestone: a technology, a big stock, a long stretch.", "Hard and important: a dear technology, the main line, a huge goal.", "A turning point: an era finished, a flight made."] as const;
let _prest: Record<string, Prestige> | null = null;
export function prestigeOf(id: string): Prestige {
  if (!_prest) {
    _prest = {};
    const leads: Record<string, number> = {};
    for (const q of QUESTS) for (const r of q.req) leads[r] = (leads[r] ?? 0) + 1;
    // the dearest fifth of each era's technologies are Epic
    const dear = new Set<string>();
    const eras = new Map<number, typeof TECHS>();
    for (const t of TECHS) (eras.get(t.era) ?? eras.set(t.era, []).get(t.era)!).push(t);
    for (const ts of eras.values()) { const by = [...ts].sort((a, b) => (b.cost.knowledge ?? 0) - (a.cost.knowledge ?? 0)); by.slice(0, Math.max(1, Math.round(by.length / 5))).forEach((t) => dear.add(t.id)); }
    const mag = (n: number, steps: number[]) => 1 + steps.filter((v) => n >= v).length;
    for (const q of QUESTS) {
      const [k, what, n] = q.id.split(":"), num = Number(n);
      let p: number;
      if (k === "era" || k === "mission" || q.id === "fs:camp") p = 5;
      else if (k === "start") p = 4;
      else if (k === "ms") p = what === "days" && num >= 36525 ? 5 : what === "bodies" && num >= 26 ? 4 : 3;
      else if (k === "tech") p = MAIN_TECHS.includes(what) || dear.has(what) ? 4 : 3;
      else if (k === "prep") p = MAIN_TECHS.includes(what) ? 2 : 1;
      else if (k === "make") p = mag(num, [1e3, 1e5]);
      else if (k === "hold") p = mag(num, [1e3, 1e5]) + 0;
      else if (k === "day") p = mag(num, [1, 1e3, 1e5]);
      else if (k === "build" || k === "staff" || k === "recipe") p = num <= 1 ? 2 : num >= 25 ? 3 : 2;
      else if (k === "part") p = 2;
      else if (k === "level") p = mag(Number(what), [3, 10, 50, 200]);
      else if (k === "days") p = mag(Number(what), [365, 3652, 36525]);
      else if (k === "hub") p = 3;
      else p = 1;
      // a quest many others wait on is worth a step more
      if ((leads[q.id] ?? 0) >= 6 && p < 4) p++;
      _prest[q.id] = Math.max(1, Math.min(5, p)) as Prestige;
    }
  }
  return _prest[id] ?? 1;
}
const TECH = Object.fromEntries(TECHS.map((t) => [t.id, t]));

function pageFor(q: QuestDef): string {
  if (EMPTY) return "first";
  if (q.group === "First steps") return "first";
  if (q.id === "hub:minerals" || q.id.startsWith("mineral:")) return "minerals";
  if (q.id === "hub:elements" || q.id.startsWith("element:")) return "elements";
  // the Stone Age has almost no long ladders of its own: they share the Settlement's mastery page
  return roadOf(q) ? `road:${q.chapter}` : `more:${Math.max(1, q.chapter)}`;
}

// v0.182: an era's road is split into chapters along its main line. Each chapter is one page with a way
// in at the left, the main line running straight across as big tiles, and everything else hanging off
// the main-line technology it follows from, so the page reads as a tree and not a wall.
/** about how many quests one chapter holds before the next begins */
export const CHAPTER_SIZE = 60;
/** a chapter's main line: its technologies, shallowest and cheapest first. Drawn straight across the
 *  middle of the page as the way through the chapter, with everything else hanging off them. */
export const LINE_MAX = 10;
function mainLine(ids: string[]): string[] {
  const cost = (id: string) => TECH[id.slice(5)]?.cost.knowledge ?? 0;
  const on = new Set(ids), techs = ids.filter((id) => id.startsWith("tech:"));
  // the technologies that matter most here: the main line to Mars first, then those the most quests wait on
  const leads = (t: string) => ids.filter((q) => q !== t && QUEST[q].req.includes(t) && on.has(q)).length;
  const score = (t: string) => (MAIN_TECHS.includes(t.slice(5)) ? 100 : 0) + leads(t) * 3 + cost(t) / 1000;
  const pick = [...techs].sort((a, b) => score(b) - score(a)).slice(0, LINE_MAX);
  return pick.sort((a, b) => techDepth(a.slice(5)) - techDepth(b.slice(5)) || cost(a) - cost(b) || a.localeCompare(b));
}
/** each era's chapters: the quests on each, in order of how deep into the era they sit, and the backbone
 *  each chapter's main line runs along */
export const ERA_CHAPTERS: Record<number, { spine: string[]; quests: string[] }[]> = (() => {
  const out: Record<number, { spine: string[]; quests: string[] }[]> = {};
  const by: Record<number, string[]> = {};
  for (const q of QUESTS) { const pg = pageFor(q); if (pg.startsWith("road:")) (by[q.chapter] ??= []).push(q.id); }
  for (const [eS, ids] of Object.entries(by)) {
    const e = Number(eS), on = new Set(ids);
    // how deep into the era a quest sits: the deepest technology of this era it waits on
    const memo: Record<string, number> = {};
    const lvl = (id: string, n = 0): number => {
      if (memo[id] != null) return memo[id];
      if (n > 60) return 0;
      memo[id] = 0;
      const own = id.startsWith("tech:") ? techDepth(id.slice(5)) : id.startsWith("prep:") && on.has(`tech:${id.slice(5)}`) ? techDepth(id.slice(5)) : 0;
      return (memo[id] = Math.max(own, ...QUEST[id].req.filter((r) => on.has(r)).map((r) => lvl(r, n + 1))));
    };
    const body = ids.filter((id) => !id.startsWith("start:") && !id.startsWith("era:"));
    body.sort((a, b) => lvl(a) - lvl(b) || (a.startsWith("tech:") ? 0 : 1) - (b.startsWith("tech:") ? 0 : 1) || a.localeCompare(b));
    const k = Math.max(1, Math.round(body.length / CHAPTER_SIZE));
    const chunks: string[][] = Array.from({ length: k }, () => []);
    body.forEach((id, i) => chunks[Math.min(k - 1, Math.floor((i * k) / body.length))].push(id));
    // keep each gathering quest with its technology, and a whole level together where a cut splits it
    for (let c = 1; c < k; c++) {
      const L = lvl(chunks[c][0]);
      while (chunks[c].length && lvl(chunks[c][0]) === L && chunks[c - 1].length && lvl(chunks[c - 1].at(-1)!) === L && chunks[c].filter((x) => lvl(x) === L).length < chunks[c - 1].filter((x) => lvl(x) === L).length) chunks[c - 1].push(chunks[c].shift()!);
    }
    for (let c = 0; c < k; c++) for (const id of [...chunks[c]]) if (id.startsWith("prep:")) {
      const t = `tech:${id.slice(5)}`, tc = chunks.findIndex((ch) => ch.includes(t));
      if (tc >= 0 && tc !== c) { chunks[c] = chunks[c].filter((x) => x !== id); chunks[tc].push(id); }
    }
    const chapters = chunks.filter((ch) => ch.length).map((ch) => ({ spine: mainLine(ch), quests: ch }));
    if (on.has(`start:${e}`)) chapters[0].quests.unshift(`start:${e}`);
    if (on.has(`era:${e}`)) chapters.at(-1)!.quests.push(`era:${e}`);
    out[e] = chapters;
  }
  return out;
})();
export const PAGE_OF: Record<string, string> = Object.fromEntries(QUESTS.map((q) => [q.id, EMPTY ? "first" : pageFor(q)]));
for (const [e, chs] of Object.entries(ERA_CHAPTERS)) chs.forEach((c, i) => { for (const id of c.quests) PAGE_OF[id] = `road:${e}:${i}`; });

/** a page cell in pixels, as the quest book draws it */
const PX_W = 116, PX_H = 112;
/** v0.210: lay a chapter out as a web (see webLayout); a technology's gathering quest sits one step before it. Writes grid units into `at`. */
function radialLayout(line: string[], kids: Record<string, string[]>, prepOf: (id: string) => string | null, at: QuestPage["at"], parentOf: Record<string, string>, S = 132, rScale = 1) {
  const P = webLayout(line, kids, S, (P) => {
    // a main-line technology's gathering quest sits one step back along the line from it
    line.forEach((id, i) => {
      if (!id.startsWith("prep:")) return;
      const t = P[line[i + 1]], prev = P[line[i - 1]] ?? { x: 0, y: 0 };
      if (!t) { P[id] = { ...prev }; return; }
      const dx = prev.x - t.x, dy = prev.y - t.y, d = Math.hypot(dx, dy) || 1;
      P[id] = { x: t.x + (dx / d) * S, y: t.y + (dy / d) * S };
    });
    // and an off-line technology's, one step back toward what it hangs from
    for (const id of Object.keys(P)) { const pr = prepOf(id); if (pr && !P[pr]) { const par = P[parentOf[id]] ?? { x: 0, y: 0 }; const dx = par.x - P[id].x, dy = par.y - P[id].y, d = Math.hypot(dx, dy) || 1; P[pr] = { x: P[id].x + (dx / d) * S * 0.95, y: P[id].y + (dy / d) * S * 0.95 }; } }
  }, (id) => id.startsWith("prep:"), rScale);
  for (const k of Object.keys(P)) at[k] = { x: P[k].x / PX_W, y: P[k].y / PX_H };
}

/** One chapter laid out as a tree: start at the far left, the main line straight along the middle row,
 *  and each main-line technology's own quests hanging above and below it, branching right as they go. */
function chapterPage(ids: string[], spineTechs: string[]): { at: QuestPage["at"]; labels: NonNullable<QuestPage["labels"]>; links: [string, string][]; line: string[] } {
  const on = new Set(ids), spineSet = new Set(spineTechs);
  const start = ids.find((id) => id.startsWith("start:")) ?? null, goal = ids.find((id) => id.startsWith("era:")) ?? null;
  // the line along the middle: start, then each main-line technology (its gathering quest just before it), then the goal
  const line: string[] = [];
  if (start) line.push(start);
  for (const t of spineTechs) { const pr = t.startsWith("tech:") ? `prep:${t.slice(5)}` : ""; if (pr && on.has(pr)) line.push(pr); line.push(t); }
  if (goal) line.push(goal);
  if (!line.length && ids.length) line.push(ids[0]); // v0.329: a small chapter (Classic) may have no main line of its own
  const onLine = new Set(line);
  // every other quest hangs from one parent on this page: the deepest thing it needs that is off the line, else
  // the line itself (the latest main-line technology it needs), else the way in
  const kids: Record<string, string[]> = {};
  const lineOrder = Object.fromEntries(line.map((id, i) => [id, i]));
  const depthMemo: Record<string, number> = {};
  const offDepth = (id: string, n = 0): number => depthMemo[id] ?? (depthMemo[id] = n > 60 || onLine.has(id) ? 0 : 1 + Math.max(0, ...QUEST[id].req.filter((r) => on.has(r)).map((r) => offDepth(r, n + 1))));
  const head = line.find((x) => spineSet.has(x)) ?? line[0];
  const parentOf: Record<string, string> = {};
  for (const id of ids) {
    if (onLine.has(id)) continue;
    const reqs = [...QUEST[id].req, ...(QUEST[id].links ?? [])].filter((r) => on.has(r) && r !== id && r !== `prep:${id.slice(5)}`);
    const off = reqs.filter((r) => !onLine.has(r)).sort((a, b) => offDepth(b) - offDepth(a));
    const onl = reqs.filter((r) => onLine.has(r)).sort((a, b) => lineOrder[b] - lineOrder[a]);
    // a gathering quest for an off-line technology sits beside it, not under it
    if (id.startsWith("prep:") && on.has(`tech:${id.slice(5)}`) && !onLine.has(`tech:${id.slice(5)}`)) continue;
    parentOf[id] = off[0] ?? onl[0] ?? start ?? head;
  }
  // break any loop by sending it to the line
  for (const id of Object.keys(parentOf)) { const seen = new Set<string>(); let p: string | undefined = id; while (p && parentOf[p] && !seen.has(p)) { seen.add(p); p = parentOf[p]; } if (p && seen.has(p)) parentOf[id] = head; }
  const KIND = ["tech", "build", "staff", "recipe", "make", "part", "mission", "ms"];
  const order = (a: string, b: string) => (KIND.indexOf(a.split(":")[0]) + 1 || 99) - (KIND.indexOf(b.split(":")[0]) + 1 || 99) || QUEST[a].goal - QUEST[b].goal || a.localeCompare(b);
  for (const [id, p] of Object.entries(parentOf)) (kids[p] ??= []).push(id);
  for (const k of Object.keys(kids)) kids[k].sort(order);
  // an off-line technology with a gathering quest takes two cells: the gathering quest, then the technology
  const prepOf = (id: string) => (id.startsWith("tech:") && !onLine.has(id) && on.has(`prep:${id.slice(5)}`) ? `prep:${id.slice(5)}` : null);
  const selfW = (id: string) => (prepOf(id) ? 2 : 1);
  // quests with nothing hanging off them stack in short columns, so a quest with many of them is a tidy block
  const STACK = 2;
  const leaves = (id: string) => (kids[id] ?? []).filter((k) => !(kids[k]?.length) && selfW(k) === 1);
  const branches = (id: string) => (kids[id] ?? []).filter((k) => kids[k]?.length || selfW(k) > 1);
  const wMemo: Record<string, number> = {};
  const width = (id: string): number => wMemo[id] ?? (wMemo[id] = Math.max(selfW(id), branches(id).reduce((a, k) => a + width(k), 0) + Math.ceil(leaves(id).length / STACK)));
  const at: QuestPage["at"] = {};
  // a subtree: the quest at the left of its slot, the branches in the row beyond it side by side, then its
  // leaves in columns
  const placeKids = (id: string, x: number, y: number, dir: 1 | -1) => {
    let cx = x;
    for (const k of branches(id)) { place(k, cx, y + dir, dir); cx += width(k); }
    leaves(id).forEach((k, i) => (at[k] = { x: cx + Math.floor(i / STACK), y: y + dir * (1 + (i % STACK)) }));
  };
  const place = (id: string, x: number, y: number, dir: 1 | -1) => {
    const pr = prepOf(id);
    if (pr) { at[pr] = { x, y }; at[id] = { x: x + 1, y }; } else at[id] = { x, y };
    placeKids(id, x, y, dir);
  };
  let x = 0;
  const blocks: { id: string; x0: number; x1: number; cells: string[] }[] = [];
  for (const id of line) {
    const before = new Set(Object.keys(at));
    // share the quests hanging here between above and below the line, keeping the two sides even
    const bs = branches(id), ls = leaves(id);
    const up: string[] = [], down: string[] = [];
    let wu = 0, wd = 0;
    for (const k of bs) { if (wd <= wu) { down.push(k); wd += width(k); } else { up.push(k); wu += width(k); } }
    const lu: string[] = [], ld: string[] = [];
    ls.forEach((k) => { if (Math.ceil((ld.length + 1) / STACK) + wd <= Math.ceil((lu.length + 1) / STACK) + wu) ld.push(k); else lu.push(k); });
    wu += Math.ceil(lu.length / STACK); wd += Math.ceil(ld.length / STACK);
    at[id] = { x, y: 0 };
    let cx = x;
    for (const k of up) { place(k, cx, -1, -1); cx += width(k); }
    lu.forEach((k, i) => (at[k] = { x: cx + Math.floor(i / STACK), y: -(1 + (i % STACK)) }));
    cx = x;
    for (const k of down) { place(k, cx, 1, 1); cx += width(k); }
    ld.forEach((k, i) => (at[k] = { x: cx + Math.floor(i / STACK), y: 1 + (i % STACK) }));
    const x0 = x;
    x += Math.max(1, wu, wd) + (id === start || id.startsWith("prep:") ? 0 : 1);
    blocks.push({ id, x0, x1: x, cells: Object.keys(at).filter((k) => !before.has(k)) });
  }
  // v0.210: the chapter is a web: Start in the middle, the main line spiralling out to the End, and every
  // main-line quest's own quests in a wheel around it, their branches fanning further out
  radialLayout(line, kids, prepOf, at, parentOf);
  // v0.186: the line never wraps: a chapter is one straight road from Start to End that you scroll along
  // anything not placed (shouldn't happen) goes in a row under the page
  const maxY = Math.max(0, ...Object.values(at).map((p) => p.y));
  let lx = 0;
  for (const id of ids) if (!at[id]) at[id] = { x: lx++, y: maxY + 2 };
  const minY = Math.min(...Object.values(at).map((p) => p.y)), minX = Math.min(...Object.values(at).map((p) => p.x));
  for (const id of ids) at[id] = { x: at[id].x - minX + 0.3, y: at[id].y - minY + 0.3 };
  const links: [string, string][] = [];
  for (let i = 1; i < line.length; i++) links.push([line[i - 1], line[i]]);
  for (const [id, p] of Object.entries(parentOf)) links.push([p, prepOf(id) ?? id]);
  for (const id of ids) { const pr = prepOf(id); if (pr) links.push([pr, id]); }
  const first = line[0], last = line.at(-1)!;
  const labels: NonNullable<QuestPage["labels"]> = [{ x: at[first].x, y: at[first].y, text: "Start", of: first }, { x: at[last].x, y: at[last].y, text: "End", of: last }];
  return { at, labels, links, line };
}

/** Layered layout: a quest sits one column right of the furthest quest it needs on the same page. Rows
 *  are ordered so lines run as straight as they can (each quest near the average row of what it needs). */
function layered(ids: string[]): QuestPage["at"] {
  const on = new Set(ids), col: Record<string, number> = {};
  const parents = (id: string) => [...QUEST[id].req, ...(QUEST[id].links ?? [])].filter((r) => on.has(r));
  const depth = (id: string, seen = 0): number => {
    if (col[id] != null) return col[id];
    if (seen > 400) return 0;
    const ps = parents(id);
    return (col[id] = ps.length ? 1 + Math.max(...ps.map((p) => depth(p, seen + 1))) : 0);
  };
  for (const id of ids) depth(id);
  const byCol: string[][] = [];
  for (const id of ids) (byCol[col[id]] ??= []).push(id);
  const row: Record<string, number> = {};
  // first column: technologies first (in main-line order), then by heading, then ladders in order
  const mainAt = (id: string) => { const i = MAIN_TECHS.indexOf(id.slice(5)); return id.startsWith("tech:") ? (i < 0 ? 500 : i) : 1000; };
  const base = (a: string, b: string) => mainAt(a) - mainAt(b) || QUEST[a].group.localeCompare(QUEST[b].group) || QUEST[a].goal - QUEST[b].goal || a.localeCompare(b);
  byCol.forEach((c, i) => {
    if (!c) return;
    if (i === 0) c.sort(base);
    else {
      const bary = (id: string) => { const ps = parents(id); return ps.length ? ps.reduce((s, p) => s + row[p], 0) / ps.length : 0; };
      c.sort((a, b) => bary(a) - bary(b) || base(a, b));
    }
    // keep each quest as close as it can to the row of what it needs, without two in one cell
    let next = 0;
    for (const id of c) {
      const ps = parents(id);
      const want = i && ps.length ? Math.round(ps.reduce((s, p) => s + row[p], 0) / ps.length) : next;
      row[id] = Math.max(next, want);
      next = row[id] + 1;
    }
  });
  return Object.fromEntries(ids.map((id) => [id, { x: col[id], y: row[id] }]));
}


/** v0.210: a mastery page as a starburst: every ladder a spoke out from the middle, the loose quests in rings
 *  round the centre. Grid units, like the rest. */
function starburst(ids: string[], edges: [string, string][]): QuestPage["at"] {
  const up: Record<string, string> = Object.fromEntries(ids.map((id) => [id, id]));
  const find = (x: string): string => (up[x] === x ? x : (up[x] = find(up[x])));
  for (const [a, b] of edges) up[find(a)] = find(b);
  const groups: Record<string, string[]> = {};
  for (const id of ids) (groups[find(id)] ??= []).push(id);
  const order = (id: string) => ids.indexOf(id);
  const comps = Object.values(groups).sort((a, b) => Math.min(...a.map(order)) - Math.min(...b.map(order)));
  const loose = comps.filter((c) => c.length === 1).flat(), ladders = comps.filter((c) => c.length > 1);
  const S = 132, P: Record<string, { x: number; y: number }> = {};
  // loose quests fill rings from the middle out
  let ring = loose.length ? S * 1.1 : 0, placed = 0;
  while (placed < loose.length) {
    const cap = Math.max(1, Math.floor((2 * Math.PI * ring) / (S * 0.95))), here = loose.slice(placed, placed + cap);
    here.forEach((id, j) => { const a = -Math.PI / 2 + (2 * Math.PI * j) / here.length + (ring / S) * 0.4; P[id] = { x: Math.cos(a) * ring, y: Math.sin(a) * ring }; });
    placed += here.length; if (placed < loose.length) ring += S * 0.95;
  }
  // the ladders as spokes, each starting on a circle wide enough to hold them all side by side
  const lanes = ladders.map((c) => { const p = layered(c); return { c, p, w: Math.max(...c.map((id) => p[id].y)) + 1 }; });
  const totalW = lanes.reduce((a, l) => a + l.w, 0);
  // close in round the middle; when the circle can't hold every ladder side by side, alternate ladders start further out
  const r0 = ring + S * 1.4, cap = Math.max(1, Math.floor((2 * Math.PI * r0) / (S * 0.95))), m = Math.max(1, Math.ceil(totalW / cap));
  let acc = 0, li = 0;
  for (const l of lanes) {
    const stag = (li++ % m) * S * 1.6;
    const th = -Math.PI / 2 + (2 * Math.PI * (acc + l.w / 2)) / Math.max(1, totalW);
    acc += l.w;
    const ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;
    for (const id of l.c) { const r = r0 + stag + l.p[id].x * S, off = (l.p[id].y - (l.w - 1) / 2) * S * 0.85; P[id] = { x: ux * r + vx * off, y: uy * r + vy * off }; }
  }
  const out: QuestPage["at"] = {};
  for (const id of ids) out[id] = { x: P[id].x / PX_W, y: P[id].y / PX_H };
  const minX = Math.min(...Object.values(out).map((p) => p.x)), minY = Math.min(...Object.values(out).map((p) => p.y));
  for (const id of ids) out[id] = { x: out[id].x - minX + 0.3, y: out[id].y - minY + 0.3 };
  return out;
}

/** A tall page folds into side-by-side bands, cut only between rows that no line crosses. */
function band(ids: string[], pos: QuestPage["at"], edges: [string, string][]): QuestPage["at"] {
  const rows = Math.max(...ids.map((id) => pos[id].y)) + 1;
  const cols = Math.max(...ids.map((id) => pos[id].x)) + 1;
  // aim for a page about twice as wide as it is tall (a cell is ~96 wide, ~84 tall)
  const nb = Math.max(1, Math.round(Math.sqrt((1.8 * 84 * rows) / (96 * (cols + 1)))));
  if (nb < 2) return pos;
  const target = Math.ceil(rows / nb);
  // a cut after row r is clean if no edge spans it
  const crossing = new Array(rows).fill(0);
  for (const [a, b] of edges) { const lo = Math.min(pos[a].y, pos[b].y), hi = Math.max(pos[a].y, pos[b].y); for (let r = lo; r < hi; r++) crossing[r]++; }
  const bands = Math.ceil(rows / target), size = rows / bands, cuts: number[] = [];
  for (let k = 1; k < bands; k++) {
    const want = Math.round(k * size);
    // the cut near the target crossed by fewest lines (clean if it can be)
    // v0.186: only ever cut where no line crosses, so no line jumps from one band to the next
    let best = -1;
    for (let d = 0; d < rows && best < 0; d++) for (const r of [want - 1 + d, want - 1 - d]) {
      if (r <= (cuts.at(-1) ?? -1) || r >= rows - 1 || crossing[r] > 0) continue;
      best = r; break;
    }
    if (best >= 0) cuts.push(best);
  }
  const out: QuestPage["at"] = {};
  for (const id of ids) {
    const p = pos[id], b = cuts.filter((c) => p.y > c).length, top = b ? cuts[b - 1] + 1 : 0;
    out[id] = { x: p.x + b * (cols + 1), y: p.y - top };
  }
  return out;
}

/** where an element sits in the periodic table (group 1–18 as x, period as y; the f-block below) */
export function tableCell(z: number): { x: number; y: number } {
  const starts = [1, 3, 11, 19, 37, 55, 87, 119];
  const p = starts.findIndex((s, i) => z >= s && z < starts[i + 1]);
  const o = z - starts[p];
  if (p === 0) return { x: z === 1 ? 0 : 17, y: 0 };
  if (p <= 2) return { x: o < 2 ? o : o + 10, y: p };
  if (p <= 4) return { x: o, y: p };
  if (o < 2) return { x: o, y: p };
  if (o < 17) return { x: o + 1, y: p + 3.4 }; // lanthanides and actinides, in their own rows below
  return { x: o - 14, y: p };
}

function makePage(id: string, title: string, sub: string, era: number, ids: string[], at?: QuestPage["at"], hubLines = true): QuestPage {
  const on = new Set(ids);
  const edges: [string, string][] = [];
  for (const q of ids) for (const r of [...QUEST[q].req, ...(QUEST[q].links ?? [])]) if (on.has(r) && (hubLines || !r.startsWith("hub:"))) edges.push([r, q]);
  const road = id.startsWith("road:");
  let pos = at, labels: QuestPage["labels"], line: string[] | undefined;
  let shown = edges;
  if (road) {
    const [, e, c] = id.split(":");
    const e2 = chapterPage(ids, ERA_CHAPTERS[Number(e)][Number(c)].spine);
    pos = e2.at; labels = e2.labels; line = e2.line;
    // only the tree's own lines: the main line, and each quest from the one it hangs from
    shown = e2.links;
  }
  const burst = !pos && id.startsWith("more:");
  pos ??= burst ? starburst(ids, edges) : band(ids, layered(ids), edges);
  // v0.213: First steps as a web too: a main line from the first stick to the standing camp, the rest hanging off it
  let firstWeb = false;
  if (id === "first") {
    line = ["make:sticks:1", "fs:sticks", "tech:fire", "build:campfire:1", "staff:thinker:1", "tech:shelter", "build:hut:1", "fs:camp"].filter((q) => on.has(q));
    const onLine = new Set(line), kids: Record<string, string[]> = {}, parent: Record<string, string> = {};
    const depth = (q: string, d = 0): number => d > 30 ? d : Math.max(0, ...[...QUEST[q].req, ...(QUEST[q].links ?? [])].filter((r) => on.has(r)).map((r) => 1 + depth(r, d + 1)));
    for (const q of [...ids].sort((a, b) => depth(a) - depth(b))) {
      if (onLine.has(q)) continue;
      const ups = [...QUEST[q].req, ...(QUEST[q].links ?? [])].filter((r) => on.has(r) && (onLine.has(r) || parent[r]));
      const pr = ups.find((r) => !onLine.has(r)) ?? ups.sort((a, b) => line!.indexOf(b) - line!.indexOf(a))[0] ?? line[0];
      parent[q] = pr; (kids[pr] ??= []).push(q);
    }
    pos = {}; radialLayout(line, kids, () => null, pos, parent, 150, 0.72);
    const ps0 = Object.values(pos), mx = Math.min(...ps0.map((p) => p.x)), my = Math.min(...ps0.map((p) => p.y));
    for (const k of Object.keys(pos)) pos[k] = { x: pos[k].x - mx + 0.3, y: pos[k].y - my + 0.3 };
    shown = Object.entries(parent).map(([q, pr]) => [pr, q] as [string, string]).concat(line.slice(1).map((q, i) => [line![i], q] as [string, string]));
    firstWeb = true;
  }
  if (id === "first") labels = [{ x: pos["make:sticks:1"].x, y: pos["make:sticks:1"].y, text: "Start", of: "make:sticks:1" }, { x: pos["fs:camp"].x, y: pos["fs:camp"].y, text: "End", of: "fs:camp" }];
  const ps = Object.values(pos);
  return { id, title, sub, era, quests: ids, at: pos, labels, edges: shown, cols: Math.max(0, ...ps.map((p) => p.x)) + 1.3, rows: Math.max(0, ...ps.map((p) => p.y)) + 1.3, radial: road || burst || firstWeb || undefined, line };
}

export const PAGES: QuestPage[] = (() => {
  const out: QuestPage[] = [];
  const by: Record<string, string[]> = {};
  for (const q of QUESTS) (by[PAGE_OF[q.id]] ??= []).push(q.id);
  if (!QUESTS.length) return out; // 2026-12-07 restart: no quests yet, so no pages
  if (EMPTY) { // 2026-12-09 restart #9: one hand-laid chapter, the main line across the middle
    const ids = QUESTS.map((q) => q.id), on = new Set(ids);
    const edges = QUESTS.flatMap((q) => q.req.filter((r) => on.has(r)).map((r) => [r, q.id] as [string, string]));
    out.push({ id: CHAPTER1.id, title: CHAPTER1.title, sub: CHAPTER1.sub, era: 0, quests: ids, at: FIRST_AT, edges, cols: Math.max(...Object.values(FIRST_AT).map((a) => a.x)) + 1.3, rows: Math.max(...Object.values(FIRST_AT).map((a) => a.y)) + 1.3, line: MAIN_LINE,
      labels: [{ x: FIRST_AT["h:armful"].x, y: FIRST_AT["h:armful"].y, text: "Start", of: "h:armful" }, { x: FIRST_AT["h:hut"].x, y: FIRST_AT["h:hut"].y, text: "End", of: "h:hut" }] });
    return out;
  }
  out.push(makePage("first", "First steps", "One person with nothing, to a working camp", 0, by.first, Object.fromEntries(FIRST_STEPS.map((f) => [f.id, { x: f.at[0], y: f.at[1] }]))));
  ERAS.forEach((e, i) => {
    const chs = ERA_CHAPTERS[i] ?? [];
    chs.forEach((c, k) => {
      const pid = `road:${i}:${k}`;
      if (!by[pid]) return;
      const endId = c.quests.find((x) => x.startsWith("era:")) ?? c.spine.at(-1) ?? c.quests.at(-1)!;
      const endT = QUEST[endId]?.title ?? "";
      const title = k === 0 ? CHAPTERS[i]?.name ?? e.name : endT;
      const from = k === 0 ? CHAPTERS[i]?.start ?? "the start" : QUEST[c.spine[0]]?.title ?? "";
      out.push(makePage(pid, title, `${e.name}, chapter ${k + 1} of ${chs.length}${from && from !== endT ? `: from ${from} to ${endT}` : ""}`, i, by[pid]));
    });
    if (i === 0 && by.minerals) {
      const ms = by.minerals.filter((m) => m !== "hub:minerals").sort((a, b) => QUEST[a].title.localeCompare(QUEST[b].title));
      out.push(makePage("minerals", "Minerals", "Every rock sample your naturalists can name", 0, by.minerals, { "hub:minerals": { x: 0, y: 0 }, ...Object.fromEntries(ms.map((m, k) => [m, { x: 1 + (k % 8), y: Math.floor(k / 8) }])) }, false));
    }
    if (by[`more:${i}`]) out.push(makePage(`more:${i}`, `${e.name}: mastery`, "Optional: the long ladders past what the era needs. Make, hold, build and staff far more", i, by[`more:${i}`]));
    if (i === 2 && by.elements) {
      const at: QuestPage["at"] = { "hub:elements": { x: 0, y: 8.4 } };
      for (const e of ELEMENTS) if (QUEST[`element:${e.symbol}`]) { const c = tableCell(e.z); at[`element:${e.symbol}`] = { x: c.x + 1, y: c.y }; }
      out.push(makePage("elements", "Elements", "The periodic table, element by element", 2, by.elements, at, false));
    }
  });
  return out;
})();
/** 2026-12-07 restart: what the book shows while it has no quests */
const EMPTY_PAGE = { id: "empty", title: "No quests yet", sub: "Quests come back one chapter at a time", era: 0, quests: [], at: {}, labels: [], edges: [], cols: 1, rows: 1 } as unknown as QuestPage;
export const PAGE: Record<string, QuestPage> = Object.fromEntries(PAGES.map((p) => [p.id, p]));

// ---- why each quest matters, worked out from what uses what ----
const lower = (r: string) => (RESOURCE_NAME[r as ResourceId] ?? r).toLowerCase();
const list = (xs: string[], n = 3) => (xs.length > n ? `${xs.slice(0, n).join(", ")} and ${xs.length - n} more` : xs.join(xs.length === 2 ? " and " : ", "));
const USED_BY: Record<string, string[]> = {};
for (const t of TECHS) for (const k of Object.keys(t.cost)) if (k !== "knowledge") (USED_BY[k] ??= []).push(t.name);
for (const b of BUILDINGS) for (const k of Object.keys(b.cost ?? {})) (USED_BY[k] ??= []).push(`the ${b.name.toLowerCase()}`);
for (const j of JOBS) for (const r of j.recipes ?? []) for (const k of Object.keys(r.inputs)) (USED_BY[k] ??= []).push(r.name.toLowerCase());
for (const k of Object.keys(USED_BY)) USED_BY[k] = [...new Set(USED_BY[k])];

/** One or two plain sentences: what this quest is for and what it leads to. */
export function whyOf(id: string): string {
  const q = QUEST[id];
  if (!q) return "";
  if (q.why) return q.why;
  const [kind, a] = id.split(":");
  const leads = (QUEST_CHILDREN[id] ?? []).filter((k) => PAGE_OF[k] === PAGE_OF[id]).length;
  const tail = leads ? ` Opens ${leads} more quest${leads === 1 ? "" : "s"} on this page.` : "";
  if (kind === "tech") {
    const t = TECH[a];
    const opens = [...BUILDINGS.filter((b) => b.requires === a).map((b) => b.name), ...JOBS.filter((j) => j.requires === a).map((j) => j.name)];
    const next = TECHS.filter((x) => x.requires?.includes(a)).map((x) => x.name);
    const main = MAIN_TECHS.includes(a) ? "On the main line to Mars. " : "";
    return `${main}${opens.length ? `Opens ${list(opens)}. ` : ""}${next.length ? `Leads to ${list(next)}.` : t ? "" : ""}`.trim() + tail;
  }
  if (kind === "make" || kind === "hold" || kind === "day" || kind === "stock") {
    const used = USED_BY[a] ?? [];
    return (used.length ? `${RESOURCE_NAME[a as ResourceId] ?? a} goes into ${list(used)}.` : `${RESOURCE_NAME[a as ResourceId] ?? a} is kept for later eras.`) + tail;
  }
  if (kind === "build") {
    const jobs = JOBS.filter((j) => j.stations?.includes(a)).map((j) => j.name.toLowerCase());
    return (jobs.length ? `Where ${list(jobs)}${jobs.length === 1 ? " works" : "s work"}.` : "") + tail;
  }
  if (kind === "prep") { const t = TECH[a]; return `Everything ${t?.name ?? a} costs, in store at once${MAIN_TECHS.includes(a) ? ". It's on the main line to Mars" : ""}. Opens as soon as ${t?.name ?? "the technology"} can be researched.`; }
  if (kind === "era") return `The end of ${CHAPTERS[Number(a)]?.name ?? "this line"}: every one of its technologies learned. ${CHAPTERS[Number(a) + 1] ? `It opens ${CHAPTERS[Number(a) + 1].name}.` : "The end of the road."}`;
  if (kind === "start") return `${CHAPTERS[Number(a)]?.startWhy ?? ""} Everything on this page follows from here.`;
  if (kind === "ms") return q.desc;
  if (kind === "staff") return `More hands on this job means more of what it makes.${tail}`;
  if (kind === "recipe") return `A new way to make ${lower(Object.keys(JOBS.flatMap((j) => j.recipes ?? []).find((r) => r.id === id.split(":")[2])?.outputs ?? {})[0] ?? "")}.${tail}`;
  if (kind === "mission") return `Each flight teaches what the next one needs.${tail}`;
  if (kind === "level") return `Every level brings one more person to camp.${tail}`;
  return tail.trim();
}

// ---- v0.184: every quest's goal in one line, and how to get on with it ----
const BNAME = Object.fromEntries(BUILDINGS.map((b) => [b.id, b.name.toLowerCase()]));
const JNAME = Object.fromEntries(JOBS.map((j) => [j.id, j]));
const fmtN = (n: number) => n.toLocaleString("en-US");
// v0.195: plural names (standing stones, drive lines) take "the"
const article = (w: string) => (/[^s]s$/i.test(w) ? "the " : /^[aeiou]/i.test(w) ? "an " : "a ") + w;
/** who makes a resource: the jobs whose work or recipes turn it out, and the nodes that give it */
function makersOf(res: string) {
  const nodes = NODE_KINDS.filter((n) => n.gives === res && n.surface === "earth").map((n) => n.name.toLowerCase());
  const jobs = JOBS.filter((j) => (j.outputs as Record<string, number>)[res] || j.recipes?.some((r) => (r.outputs as Record<string, number>)[res]));
  return { nodes, jobs };
}
/** What the quest asks, as a goal you can check off: "Make 10 cord in all", "Build a kiln". */
export function goalOf(id: string): string {
  const q = QUEST[id]; if (!q) return "";
  const [kind, a, b, c] = id.split(":");
  const n = Number(kind === "recipe" ? c : b);
  const res = (r: string) => (RESOURCE_NAME[r as ResourceId] ?? r).toLowerCase();
  switch (kind) {
    case "make": return n === 1 ? `Make your first ${res(a)}` : `Make ${fmtN(n)} ${res(a)} in all`;
    case "hold": return `Have ${fmtN(n)} ${res(a)} in store at once`;
    case "stock": return `Keep ${fmtN(q.goal)} kg of ${res(a)} in store`;
    case "day": return `Make ${fmtN(n)} ${res(a)} in a single day`;
    case "build": return n === 1 ? `Build ${article(BNAME[a] ?? a)}` : `Have ${fmtN(n)} of the ${BNAME[a] ?? a} standing`;
    case "staff": return `Have ${fmtN(n)} ${(JNAME[a]?.name ?? a).toLowerCase()}${n === 1 ? "" : "s"} at work`;
    case "tech": return `Research ${TECH[a]?.name ?? a}`;
    case "prep": return `Have everything ${TECH[a]?.name ?? a} costs in store at once`;
    case "recipe": { const r = JNAME[a]?.recipes?.find((x) => x.id === b); const nm = r?.name ?? b; return n === 1 ? `${nm}, once` : `${nm}, ${fmtN(n)} times`; }
    case "mission": { const m = MISSIONS.find((x) => x.id === a); return n === 1 ? `Fly ${m?.name ?? a}` : `Fly ${m?.name ?? a} ${fmtN(n)} times`; }
    case "era": return `Learn every ${ERAS[Number(a)]?.name ?? ""} technology`;
    default: return q.task ?? q.title;
  }
}
/** Where to start on it, in a sentence: which job, building or click does it. */
export function howOf(id: string): string {
  if (QUEST[id]?.xp != null) return QUEST[id].act ? "Click it in What now and the camera goes to the spot, or the build opens." : "";
  const [kind, a, b] = id.split(":");
  const list2 = (xs: string[]) => list(xs, 2);
  if (kind === "make" || kind === "hold" || kind === "day" || kind === "stock") {
    const { nodes, jobs } = makersOf(a);
    const parts: string[] = [];
    const st = jobs.filter((j) => j.stations?.length), loose = jobs.filter((j) => !j.stations?.length);
    // v0.195: name the station, the trade and the recipe that makes it
    for (const j of st.slice(0, 2)) {
      const recs = (j.recipes ?? []).filter((x) => (x.outputs as Record<string, number>)[a]).map((x) => `“${x.name}”`);
      parts.push(`at ${article((BNAME[j.stations![0]] ?? j.stations![0]).toLowerCase())}, ${j.name.toLowerCase()}s make it${recs.length ? ` with ${list2(recs)}` : ""}`);
    }
    if (nodes.length) parts.push(`click ${article(nodes[0])} on the map to send someone`);
    else if (loose.length) parts.push(`set ${list2(loose.map((j) => j.name.toLowerCase() + "s"))} to work`);
    const s = parts.join(", or ");
    return s ? s[0].toUpperCase() + s.slice(1) + "." + (kind === "hold" || kind === "stock" ? " Storage has to have room for it." : "") : "";
  }
  if (kind === "build") { const bd = BUILDINGS.find((x) => x.id === a); return bd ? `Open the Build tab and place ${article(bd.name.toLowerCase())}.` : ""; }
  if (kind === "staff") { const j = JNAME[a]; if (!j) return ""; return j.stations?.length ? `Open ${article(BNAME[j.stations[0]] ?? j.stations[0])} and add people to it.` : j.nodes?.length ? `Pick ${j.verb.toLowerCase()} for someone in their panel, so they keep at it.` : `Pick the job for someone in their panel.`; }
  if (kind === "tech" || kind === "era") return "Open the tech tree (T) and research it once you have what it costs.";
  if (kind === "prep") return "Gather it all: when it's in store, research it in the tech tree.";
  if (kind === "recipe") { const j = JNAME[a]; return j?.stations?.length ? `Open ${article(BNAME[j.stations[0]] ?? j.stations[0])}, choose this recipe and staff it.` : ""; }
  if (kind === "mission") return "Open the sky view and launch it when the rocket is ready.";
  void b;
  return "";
}

/** The page to open the book on: the first page with quests open and not done. */
export function currentPage(done: (id: string) => boolean, open: (q: QuestDef) => boolean): QuestPage {
  return PAGES.find((p) => p.quests.some((id) => !done(id) && open(QUEST[id]))) ?? PAGES[0] ?? EMPTY_PAGE;
}
