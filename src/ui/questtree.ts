// The quest book. Chapters down the left; each chapter is one page of quests drawn as icons and joined
// by lines, so you can see at a glance what's done, what's open now and what it leads to. Click a quest
// for what it asks, why it matters, what it gives and where it goes next.
import { MS_ICON, START_ICON, TECH_ICON } from "./questicons";
import { eraColor } from "./eracolors";
import { QUEST, QUESTS, isDone, isOpen, progress, type QuestDef } from "../game/questbook";
import { PAGES, PAGE, PAGE_OF, currentPage, prestigeOf, PRESTIGE_NAME, PRESTIGE_WHY, whyOf, goalOf, howOf, type QuestPage } from "../game/questpages";
import { MAIN_TECHS } from "../game/mainline";
import { ERAS, RESOURCE_NAME } from "../data/resources";
import { BUILDINGS } from "../data/buildings";
import { JOBS } from "../data/jobs";
import { NODE_KINDS } from "../data/nodes";
import { MINERALS } from "../science/minerals";
import { ELEMENTS } from "../science/elements";
import type { ResourceId } from "../data/types";
import { drawBuilding, drawGuy, drawNode, RESOURCE_COLOR } from "../render/sprites";
import type { Colony } from "../world/colony";
import { esc } from "../core/format";

type State = "done" | "open" | "locked";
/** frame colour for each prestige rank */
export const RANK_COL = ["", "#5a6178", "#c08a52", "#cfd6e4", "#f4d27a", "#c79bff"] as const;
const COL = { bg: "#0a0c12", grid: "#121622", done: "#5fbf7a", open: "#e9a23b", locked: "#3a4058", text: "#e8e6df", muted: "#8a90a3", sel: "#7fb6ff", main: "#f4d27a" };
const BUILDING = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));
const JOB = Object.fromEntries(JOBS.map((j) => [j.id, j]));
const NODE_FOR = Object.fromEntries(NODE_KINDS.filter((n) => n.surface === "earth").map((n) => [n.gives, n.id]));
const MINERAL = Object.fromEntries(MINERALS.map((m) => [m.id, m]));
const ELEMENT = Object.fromEntries(ELEMENTS.map((e) => [e.symbol, e]));
const CAT_COL: Record<string, string> = { alkali: "#6b2f2f", alkaline: "#6b4a2a", transition: "#2f4560", post: "#2f5550", metalloid: "#4a5a2a", nonmetal: "#2f5a35", halogen: "#5a5a22", noble: "#4a2f60", lanthanide: "#5a2f4f", actinide: "#5a3a2f" };
const MAIN = new Set(MAIN_TECHS.map((t) => `tech:${t}`));

// ---- icons, drawn once each with the game's own sprites ----
const icons = new Map<string, HTMLCanvasElement>();
export function iconFor(id: string): HTMLCanvasElement {
  const [kind, a] = id.split(":");
  const res = kind === "prep" || kind === "bprep" ? id.split(":")[2] : a;
  const key = QUEST[id]?.icon ? id : (kind === "prep" || kind === "bprep") && res === "knowledge" ? "knowledge" : kind === "make" || kind === "hold" || kind === "stock" || kind === "day" || kind === "prep" || kind === "bprep" ? `res:${res}` : kind === "build" || kind === "staff" || kind === "part" ? `${kind}:${a}` : id.startsWith("element:") || id.startsWith("mineral:") || kind === "tech" || kind === "start" || kind === "ms" ? id : kind;
  let cv = icons.get(key);
  if (cv) return cv;
  cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  c.scale(2, 2);
  const emoji = (e: string, size = 30) => { c.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(e, 32, 34); };
  try {
    if (QUEST[id]?.icon) emoji(QUEST[id].icon!); // restart #9: the first chapter's own pictures
    else if (key === "knowledge") emoji("📚");
    else if (key.startsWith("res:")) {
      const a = res, node = NODE_FOR[a];
      if (node) drawNode(c, node, 32, 46, 1.25, 1, 0, false);
      else {
        // a stack of the stuff, in its colour
        const col = RESOURCE_COLOR[a] ?? "#9aa3b5";
        for (let i = 0; i < 3; i++) { const y = 42 - i * 9; c.fillStyle = col; c.beginPath(); c.roundRect(14 + i * 3, y, 36 - i * 6, 10, 3); c.fill(); c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(16 + i * 3, y + 1, 32 - i * 6, 2); c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(14 + i * 3, y + 8, 36 - i * 6, 2); }
        c.fillStyle = "#fff"; c.font = "700 11px system-ui"; c.textAlign = "center"; c.fillText((RESOURCE_NAME[a as ResourceId] ?? a).slice(0, 2), 32, 60);
      }
    } else if (kind === "build" || kind === "part") {
      const b = BUILDING[a];
      const size = b?.size ?? 1, k = 46 / (size * 32);
      c.save(); c.translate(32 - 23, 8); c.scale(k, k); drawBuilding(c, a, 0, 0, size, 0, false, { stock: 50 }); c.restore();
      if (kind === "part") emoji("⚙️", 18);
    } else if (kind === "staff") {
      const j = JOB[a];
      c.save(); c.translate(32, 50); c.scale(2.2, 2.2); drawGuy(c, 0, 0, { shirt: j?.color ?? "#888", skin: "#c58c5c", hair: "#3b2a1e", walking: false, working: true, anim: 0.3, facing: 1, tool: j?.nodes?.includes("tree") ? "axe" : j?.nodes?.includes("rock") ? "pick" : "none" }); c.restore();
    } else if (id.startsWith("element:")) {
      const cat = ELEMENT[a]?.category ?? "";
      c.fillStyle = CAT_COL[cat] ?? "#1d2433"; c.beginPath(); c.roundRect(8, 8, 48, 48, 6); c.fill();
      c.fillStyle = COL.text; c.font = "700 22px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(a, 32, 34);
    } else if (id.startsWith("mineral:")) {
      const m = MINERAL[a], col = m?.color ?? "#9ab";
      c.fillStyle = col; c.beginPath(); c.moveTo(32, 10); c.lineTo(50, 26); c.lineTo(44, 52); c.lineTo(20, 52); c.lineTo(14, 26); c.closePath(); c.fill();
      c.fillStyle = "rgba(255,255,255,.35)"; c.beginPath(); c.moveTo(32, 10); c.lineTo(50, 26); c.lineTo(32, 30); c.closePath(); c.fill();
      c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.moveTo(32, 30); c.lineTo(44, 52); c.lineTo(20, 52); c.closePath(); c.fill();
    } else if (kind === "tech" && TECH_ICON[a]) emoji(TECH_ICON[a]);
    else if (kind === "start") emoji(START_ICON[Number(a)] ?? "🌅", 34);
    else if (kind === "ms") emoji(MS_ICON[a] ?? "🏁");
    else emoji(({ tech: "💡", mission: "🚀", level: "🧑", days: "☀️", power: "⚡", known: "📖", recipe: "⚗️", era: "⭐", hub: "🔎", fs: "✋" } as Record<string, string>)[kind] ?? "❔");
  } catch { emoji("❔"); }
  icons.set(key, cv);
  return cv;
}

/** v0.293: a chapter laid out like the concept quest atlas: columns of quest boxes from left to right in the
 *  order they open (a quest sits one column right of the last thing it needs), each column spread over the
 *  page's height, faint curves between them, and the chapter's main line drawn through as one bright thread. */
const QW = 92, QH = 760, QB = 30;
interface Lay { pos: Record<string, { x: number; y: number }>; w: number; h: number; cols: number; /** v0.335: rings of side quests around the main line's technologies */ rings?: { hub: string; r: number; kids: string[] }[]; spiral?: boolean }
const layCache = new Map<string, Lay>();
export function layPage(p: QuestPage): Lay {
  const hit = layCache.get(p.id); if (hit) return hit;
  const ids = p.quests, on = new Set(ids), pos: Record<string, { x: number; y: number }> = {};
  let out: Lay;
  if (p.radial && p.id !== "first" && (p.line ?? []).filter((id) => on.has(id)).length >= 3) out = ringLayout(p);
  else if (!p.radial) {
    // a table page (minerals, the periodic table): keep its own grid
    const cw = 54, ch = 54;
    for (const id of ids) { const a = p.at[id]; pos[id] = { x: a.x * cw + cw / 2 + 20, y: a.y * ch + ch / 2 + 30 }; }
    out = { pos, w: p.cols * cw + 40, h: p.rows * ch + 60, cols: p.cols };
  } else {
    const preds: Record<string, string[]> = {};
    for (const [a, b] of p.edges) if (on.has(a) && on.has(b) && a !== b) (preds[b] ??= []).push(a);
    const depth: Record<string, number> = {}, busy = new Set<string>();
    const dep = (id: string): number => { if (depth[id] != null) return depth[id]; if (busy.has(id)) return 0; busy.add(id); const d = Math.max(-1, ...(preds[id] ?? []).map(dep)) + 1; busy.delete(id); return (depth[id] = d); };
    ids.forEach(dep);
    const R = Math.max(10, Math.ceil(Math.sqrt(ids.length * 1.4)));
    const line = new Set(p.line ?? []);
    const byD: string[][] = [];
    for (const id of ids) (byD[depth[id]] ??= []).push(id);
    const cols: string[][] = [], rank: Record<string, number> = {};
    for (const col of byD) {
      if (!col) continue;
      // sort by where what they need sits; the main line keeps to the middle
      const key = (id: string) => line.has(id) ? 0.5 : (() => { const r = (preds[id] ?? []).map((q) => rank[q]).filter((v) => v != null); return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0.5; })();
      const sorted = [...col].sort((a, b) => key(a) - key(b) || ids.indexOf(a) - ids.indexOf(b));
      // a crowded step spreads over several columns
      const parts = Math.ceil(sorted.length / R);
      for (let k = 0; k < parts; k++) {
        const c = parts === 1 ? sorted : sorted.filter((_, i) => i % parts === k);
        c.forEach((id, i) => { rank[id] = (i + 0.5) / c.length; });
        cols.push(c);
      }
    }
    // the page's height follows its fullest column, and the columns close up so the page is about as wide as it is tall
    const tall = Math.max(...cols.map((c) => c.length)), ph = Math.max(560, Math.min(QH, tall * 46));
    const qw = Math.max(56, Math.min(QW, (ph * 1.15) / Math.max(1, cols.length - 1)));
    const jit = (id: string) => [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % 9 - 4;
    cols.forEach((c, ci) => {
      const X = (id: string) => 40 + ci * qw + jit(id) * (qw / QW);
      const mid = c.filter((id) => line.has(id));
      if (!mid.length) { c.forEach((id, i) => { pos[id] = { x: X(id), y: 30 + ((i + 0.5) / c.length) * ph }; }); return; }
      // the main line holds the middle; the rest split above and below it
      const rest = c.filter((id) => !line.has(id)), up = rest.slice(0, Math.floor(rest.length / 2)), down = rest.slice(up.length), gap = 34;
      const wob = Math.sin(ci * 0.85) * ph * 0.07;
      mid.forEach((id, i) => { pos[id] = { x: X(id) + (i - (mid.length - 1) / 2) * 16, y: 30 + ph / 2 + wob + (i - (mid.length - 1) / 2) * 30 }; });
      up.forEach((id, i) => { pos[id] = { x: X(id), y: 30 + ((i + 0.5) / up.length) * (ph / 2 + wob - gap) }; });
      down.forEach((id, i) => { pos[id] = { x: X(id), y: 30 + ph / 2 + wob + gap + ((i + 0.5) / down.length) * (ph / 2 - wob - gap) }; });
    });
    out = { pos, w: 80 + Math.max(0, cols.length - 1) * qw, h: ph + 60, cols: cols.length };
  }
  layCache.set(p.id, out);
  return out;
}
/** v0.335: a chapter as rings around its main line, like the concept's wheels: the main line spirals out
 *  from the start in the middle, and each technology on it carries a ring of the side quests that hang
 *  off it (shared out evenly, in the order they open, so no ring is crowded and none is bare). */
function ringLayout(p: QuestPage): Lay {
  const on = new Set(p.quests), line = (p.line ?? []).filter((id) => on.has(id)), onLine = new Set(line);
  const par: Record<string, string> = {};
  for (const [a, b] of p.edges) if (!onLine.has(b) && par[b] == null && a !== b) par[b] = a;
  const hubOf = (id: string) => { let q: string | undefined = par[id]; for (let k = 0; k < 12 && q && !onLine.has(q); k++) q = par[q]; return q && onLine.has(q) ? q : line[0]; };
  let hubs = line.filter((id) => !id.startsWith("prep:") && id !== line[0]);
  if (!hubs.length) hubs = line.slice(1);
  const side = p.quests.filter((id) => !onLine.has(id)).sort((a, b) => line.indexOf(hubOf(a)) - line.indexOf(hubOf(b)) || p.quests.indexOf(a) - p.quests.indexOf(b));
  const kids: Record<string, string[]> = {};
  side.forEach((id, i) => { const h = hubs[Math.min(hubs.length - 1, Math.floor((i * hubs.length) / Math.max(1, side.length)))]; (kids[h] ??= []).push(id); });
  const ringR = (id: string) => { const k = kids[id]?.length ?? 0; return k ? 44 + Math.min(k, 8) * 5 : 0; };
  // an Archimedean spiral, loose enough that its turns never touch the rings
  const maxR = Math.max(0, ...line.map(ringR)), b = (2 * maxR + 60) / (2 * Math.PI);
  const pos: Record<string, { x: number; y: number }> = {};
  let th = 0, prev = { x: 0, y: 0 };
  line.forEach((id, i) => {
    if (!i) { pos[id] = { x: 0, y: 0 }; return; }
    const step = 46 + (ringR(line[i - 1]) + ringR(id)) * 0.88;
    for (let n = 0; n < 4000; n++) { th += 0.01; const r = b * th, q = { x: Math.cos(th - Math.PI / 2) * r, y: Math.sin(th - Math.PI / 2) * r }; if (Math.hypot(q.x - prev.x, q.y - prev.y) >= step) { pos[id] = q; prev = q; break; } }
    pos[id] ??= { ...prev };
  });
  const rings: { hub: string; r: number; kids: string[] }[] = [];
  line.forEach((h, hi) => {
    const ks = kids[h]; if (!ks?.length) return;
    const R = ringR(h), two = ks.length > 7, c = pos[h];
    ks.forEach((k, i) => { const a = (i / ks.length) * Math.PI * 2 + hi * 0.9, r = two && i % 2 ? R * 0.58 : R; pos[k] = { x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r }; });
    rings.push({ hub: h, r: R, kids: ks });
  });
  for (const id of p.quests) pos[id] ??= { x: 0, y: 0 };
  const xs = Object.values(pos).map((q) => q.x), ys = Object.values(pos).map((q) => q.y), mx = Math.min(...xs) - 70, my = Math.min(...ys) - 70;
  for (const k of Object.keys(pos)) pos[k] = { x: pos[k].x - mx, y: pos[k].y - my };
  return { pos, w: Math.max(...xs) - mx + 70, h: Math.max(...ys) - my + 70, cols: line.length, rings, spiral: true };
}

/** v0.335: everything a quest stands on, back to the first stick: columns by how deep each one sits,
 *  with the shortest chain from a starting quest picked out */
interface Lin { id: string; pos: Record<string, { x: number; y: number }>; ids: string[]; chain: string[]; w: number; h: number; heads: { x: number; era: number }[] }
const linCache = new Map<string, Lin>();
export function lineageOf(id: string): Lin {
  const hit = linCache.get(id); if (hit) return hit;
  const anc = new Set<string>([id]), stack = [id];
  while (stack.length) { const q = stack.pop()!; for (const r of QUEST[q]?.req ?? []) if (QUEST[r] && !anc.has(r)) { anc.add(r); stack.push(r); } }
  const depth: Record<string, number> = {};
  const dep = (q: string, guard = 0): number => depth[q] ?? (depth[q] = guard > 400 ? 0 : 1 + Math.max(-1, ...QUEST[q].req.filter((r) => anc.has(r)).map((r) => dep(r, guard + 1))));
  for (const q of anc) dep(q);
  // the shortest chain: walk back from the quest, always to the needed quest that sits shallowest
  const chain = [id]; let cur = id;
  for (let n = 0; n < 400; n++) { const rs = QUEST[cur].req.filter((r) => anc.has(r)); if (!rs.length) break; cur = rs.sort((a, b) => depth[a] - depth[b])[0]; chain.unshift(cur); }
  const eraOf = (q: string) => PAGE[PAGE_OF[q]]?.era ?? 0;
  // one column per era, left to right; inside an era, rows by depth top to bottom, the chain down the middle
  const onChain = new Set(chain), CW = 150, RH = 50, DX = 44, pos: Record<string, { x: number; y: number }> = {};
  const eras = [...new Set([...anc].map(eraOf))].sort((x, y) => x - y);
  const heads: { x: number; era: number }[] = [];
  let tall = 0;
  eras.forEach((e, ci) => {
    const qs = [...anc].filter((q) => eraOf(q) === e), depths = [...new Set(qs.map((q) => depth[q]))].sort((x, y) => x - y);
    const cx = 90 + ci * CW;
    depths.forEach((d, ri) => {
      const row = qs.filter((q) => depth[q] === d).sort((x, y) => Number(onChain.has(y)) - Number(onChain.has(x)) || QUESTS.indexOf(QUEST[x]) - QUESTS.indexOf(QUEST[y]));
      row.forEach((q, k) => { const off = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * DX; pos[q] = { x: cx + off, y: 80 + ri * RH }; });
    });
    tall = Math.max(tall, depths.length);
    heads.push({ x: cx, era: e });
  });
  const out = { id, pos, ids: [...anc], chain, w: 180 + Math.max(0, eras.length - 1) * CW, h: 140 + tall * RH, heads };
  linCache.set(id, out);
  return out;
}

const PAGE_NO = Object.fromEntries(PAGES.map((p, i) => [p.id, i + 1]));
/** v0.335: the whole book on one map, like the concept atlas: every era a circle of its quests, spiralling in
 *  from the first stick to the goal in the middle; each circle holds its chapters, joined in order by the main line */
export const BK = (() => {
  const pos: Record<string, { x: number; y: number }> = {}, eras: { x: number; y: number; r: number; n: number }[] = [];
  ERAS.forEach((_, e) => {
    const ps = PAGES.filter((p) => p.era === e), n = ps.reduce((a, p) => a + p.quests.length, 0);
    const a = ((-205 + e * 39) * Math.PI) / 180, R = (345 - e * 27) * 1.7, r = n ? (22 + Math.sqrt(n) * 3) * 1.55 : 0;
    const c = { x: Math.cos(a) * R * 1.05, y: Math.sin(a) * R, r, n };
    eras.push(c);
    // chapters in an arc inside the circle, on the side facing the goal
    const inner = Math.max(30, r * 0.55), dth = Math.min(0.8, 56 / inner);
    ps.forEach((p, k) => { const t = a + Math.PI + (k - (ps.length - 1) / 2) * dth; pos[p.id] = { x: c.x + Math.cos(t) * inner, y: c.y + Math.sin(t) * inner }; });
  });
  const road = PAGES.filter((p) => p.id === "first" || p.id.startsWith("road:")).map((p) => p.id);
  const xs = [...Object.values(pos), ...eras].flatMap((q) => [q.x - ("r" in q ? (q as { r: number }).r : 0), q.x + ("r" in q ? (q as { r: number }).r : 0)]);
  const ys = [...Object.values(pos), ...eras].flatMap((q) => [q.y - ("r" in q ? (q as { r: number }).r : 0), q.y + ("r" in q ? (q as { r: number }).r : 0)]);
  const ox = Math.min(...xs) - 330, oy = Math.min(...ys) - 80;
  for (const k of Object.keys(pos)) pos[k] = { x: pos[k].x - ox, y: pos[k].y - oy };
  for (const c of eras) { c.x -= ox; c.y -= oy; }
  return { pos, eras, road, goal: { x: -ox, y: -oy }, w: Math.max(...xs) - ox + 330, h: Math.max(...ys) - oy + 80 };
})();

export class QuestTree {
  sel: string | null = null;
  page: QuestPage = PAGES[0];
  /** v0.335: what the stage shows: the whole book, one chapter, or the lineage of one quest */
  private mode: "book" | "page" | "lineage" = "page";
  private get book() { return this.mode === "book"; }
  /** the quest whose lineage is shown */
  private linId: string | null = null;
  private hover: string | null = null;
  private filter: "reach" | "all" | "nodone" = "all";
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cam = { x: 0, y: 0, z: 1 };
  private state: Record<string, State> = {};
  private prog: Record<string, number> = {};
  private last = 0;
  private picked = false;
  constructor(private root: HTMLElement, private c: () => Colony) {
    root.innerHTML = `<div class="ax-col">
        <section class="ax-panel ax-grow"><header><b>Chapters</b><span class="ax-tab" id="qtpart"></span></header>
          <div class="ax-body qb-chlist"><div class="qb-colhead"><span>Chapter</span><span>Goals</span></div><div id="qtch" role="tablist" aria-label="Chapters"></div></div></section>
        <section class="ax-panel"><header><b>Filters</b></header>
          <div class="ax-btns"><button type="button" data-f="reach">Reachable</button><button type="button" data-f="all" class="on">All</button><button type="button" data-f="nodone">Hide done</button></div>
          <div class="ax-body" style="padding-top:0"><input type="search" id="qtq" class="qb-search" placeholder="Search every quest" aria-label="Search quests"><div class="qb-hits" id="qthits"></div><div id="qtstats"></div></div></section>
      </div>
      <div class="ax-stage qt-stage"><canvas id="qtcv" aria-label="Quest page"></canvas><div class="qt-mode"><button type="button" data-mode="book" title="The whole book on one map">Book</button><button type="button" data-mode="page" class="on" title="One chapter">Chapter</button><button type="button" data-mode="lineage" title="Everything the chosen quest stands on">Lineage</button></div><div class="ax-tip" id="qttip" hidden></div>
        <div class="qt-zoom"><button type="button" data-z="1.25" aria-label="Zoom in">+</button><button type="button" data-z="0.8" aria-label="Zoom out">−</button><button type="button" data-z="fit" aria-label="Fit the page">⤢</button></div>
        <div class="ax-foot" id="qtfoot"></div></div>
      <div class="ax-col">
        <section class="ax-panel ax-grow qt-detail" id="qtdetail"></section>
        <section class="ax-panel"><header><b>Progress</b><span class="ax-tab">All parts</span></header><div class="ax-body" id="qtprog"></div></section>
      </div>`;
    this.cv = root.querySelector("#qtcv") as HTMLCanvasElement;
    this.ctx = this.cv.getContext("2d")!;
    root.addEventListener("click", (e) => {
      const t = e.target as HTMLElement;
      const ch = t.closest<HTMLElement>("[data-qpage]");
      if (ch) { this.openPage(PAGE[ch.dataset.qpage!]); return; }
      const go = t.closest<HTMLElement>("[data-qgo]");
      if (go) { this.show(go.dataset.qgo!); return; }
      const f = t.closest<HTMLElement>("[data-f]");
      if (f) { this.filter = f.dataset.f as typeof this.filter; root.querySelectorAll<HTMLElement>("[data-f]").forEach((b) => b.classList.toggle("on", b === f)); this.draw(); return; }
      const md = t.closest<HTMLElement>("[data-mode]");
      if (md) { this.setMode(md.dataset.mode as typeof this.mode); return; }
      const ln = t.closest<HTMLElement>("[data-qlin]");
      if (ln) { this.linId = ln.dataset.qlin!; this.sel = this.linId; this.setMode("lineage"); this.detail(); return; }
      const z = t.closest<HTMLElement>("[data-z]");
      if (z) { if (z.dataset.z === "fit") this.fit(); else this.zoomAt(Number(z.dataset.z), this.cv.clientWidth / 2, this.cv.clientHeight / 2); }
    });
    const q = root.querySelector<HTMLInputElement>("#qtq")!;
    q.addEventListener("input", () => this.hits());
    q.addEventListener("keydown", (e) => e.stopPropagation());
    let drag: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
    this.cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: false }; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener("pointermove", (e) => {
      if (!drag) { const h = this.hit(e.offsetX, e.offsetY); if (h !== this.hover) { this.hover = h; this.draw(); } this.cv.style.cursor = h ? "pointer" : "grab"; return; }
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true;
      this.cam.x = drag.cx - (e.clientX - drag.x) / this.cam.z; this.cam.y = drag.cy - (e.clientY - drag.y) / this.cam.z;
      this.draw();
    });
    this.cv.addEventListener("pointerup", (e) => {
      if (drag && !drag.moved) { const id = this.hit(e.offsetX, e.offsetY); if (id?.startsWith("page:")) this.openPage(PAGE[id.slice(5)]); else if (id?.startsWith("era:")) this.openEra(Number(id.slice(4))); else if (id) { this.sel = id; this.detail(); this.draw(); } }
      drag = null;
    });
    // double-click a quest in the lineage to open its chapter there
    this.cv.addEventListener("dblclick", (e) => { if (this.mode !== "lineage") return; const id = this.hit(e.offsetX, e.offsetY); if (id && QUEST[id]) this.show(id); });
    this.cv.addEventListener("pointerleave", () => { if (this.hover) { this.hover = null; this.draw(); } });
    this.cv.addEventListener("wheel", (e) => { e.preventDefault(); this.zoomAt(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY); }, { passive: false });
    new ResizeObserver(() => this.draw()).observe(this.cv);
  }

  private cell(id: string) { return layPage(this.page).pos[id]; }
  private zoomAt(f: number, sx: number, sy: number) {
    const w = this.toWorld(sx, sy);
    this.cam.z = Math.max(0.2, Math.min(3, this.cam.z * f));
    this.cam.x = w.x - (sx - this.cv.clientWidth / 2) / this.cam.z;
    this.cam.y = w.y - (sy - this.cv.clientHeight / 2) / this.cam.z;
    this.draw();
  }
  private toWorld(sx: number, sy: number) { return { x: this.cam.x + (sx - this.cv.clientWidth / 2) / this.cam.z, y: this.cam.y + (sy - this.cv.clientHeight / 2) / this.cam.z }; }
  private toScreen(x: number, y: number) { return { x: (x - this.cam.x) * this.cam.z + this.cv.clientWidth / 2, y: (y - this.cam.y) * this.cam.z + this.cv.clientHeight / 2 }; }
  private setMode(m: "book" | "page" | "lineage") {
    if (m === "lineage") this.linId = this.sel ?? this.page.line?.[this.page.line.length - 1] ?? this.page.quests[this.page.quests.length - 1];
    this.mode = m; this.hover = null;
    this.root.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));
    this.head(); this.fit();
  }
  /** an era's circle: its first chapter not yet finished */
  private openEra(e: number) {
    const ps = PAGES.filter((p) => p.era === e);
    this.openPage(ps.find((p) => p.quests.some((id) => this.state[id] !== "done")) ?? ps[0]);
  }
  private hit(sx: number, sy: number) {
    const p = this.toWorld(sx, sy), r = Math.max(QB / 2 + 3, 8 / this.cam.z);
    if (this.book) {
      for (const pg of PAGES) { const c = BK.pos[pg.id]; if (Math.abs(c.x - p.x) < 24 && Math.abs(c.y - p.y) < 24) return `page:${pg.id}`; }
      for (let e = 0; e < BK.eras.length; e++) { const c = BK.eras[e]; if (c.r && Math.hypot(c.x - p.x, c.y - p.y) < c.r) return `era:${e}`; }
      return null;
    }
    const L = this.mode === "lineage" && this.linId ? lineageOf(this.linId) : null, ids = L ? L.ids : this.page.quests;
    let best: string | null = null, bd = Infinity;
    for (const id of ids) { const c = L ? L.pos[id] : this.cell(id); if (!c) continue; const d = Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)); if (d < r && d < bd) { bd = d; best = id; } }
    return best;
  }
  fit() {
    const w = this.cv.clientWidth || 800, h = this.cv.clientHeight || 600, L = this.book ? BK : this.mode === "lineage" && this.linId ? lineageOf(this.linId) : layPage(this.page);
    this.cam.z = Math.max(0.3, Math.min(this.mode === "page" ? 1.2 : 1.15, (w - 30) / L.w, (h - 30) / L.h));
    this.cam.x = L.w / 2; this.cam.y = L.h / 2;
    this.draw();
  }
  openPage(p: QuestPage, sel?: string) {
    if (!p) return;
    this.page = p; this.sel = sel ?? null;
    if (this.mode !== "page") this.setMode("page"); else this.fit();
    this.chapters(); this.head(); this.detail(); this.draw();
  }
  /** open the book at a quest, on its page */
  show(id: string) { if (QUEST[id]) this.openPage(PAGE[PAGE_OF[id]], id); }
  showNext() {
    const g = this.c().game;
    const p = currentPage((id) => isDone(g, id), (q) => isOpen(g, q));
    const first = p.quests.find((id) => !isDone(g, id) && isOpen(g, QUEST[id]));
    this.openPage(p, first);
  }
  render(_force = false) { this.updateStates(); if (!this.picked) { this.picked = true; this.showNext(); } else { this.chapters(); this.head(); this.detail(); this.draw(); } }
  focus() { this.showNext(); }
  refresh() { if (performance.now() - this.last > 1500) { if (this.updateStates()) { this.chapters(); this.head(); this.detail(); } this.draw(); } }

  private updateStates() {
    this.last = performance.now();
    const col = this.c(), g = col.game, ctx = col.questCtx();
    let changed = false;
    for (const d of QUESTS) {
      const s: State = isDone(g, d.id) ? "done" : isOpen(g, d) ? "open" : "locked";
      const p = s === "done" ? 1 : s === "open" ? progress(ctx, d) : 0;
      if (this.state[d.id] !== s || Math.abs((this.prog[d.id] ?? 0) - p) > 0.01) changed = true;
      this.state[d.id] = s; this.prog[d.id] = p;
    }
    return changed;
  }
  private chapters() {
    let era = -2;
    const html = PAGES.map((p) => {
      const done = p.quests.filter((id) => this.state[id] === "done").length, open = p.quests.filter((id) => this.state[id] === "open").length;
      const st = done === p.quests.length ? "done" : open ? "open" : "locked";
      const head = p.era !== era ? `<div class="qb-era" style="--ec:${eraColor(p.era)}">${esc(ERAS[p.era]?.name ?? "")}</div>` : "";
      era = p.era;
      const tag = st === "done" ? `<i class="ok">✓</i>` : done ? `<i class="pc">${Math.floor((done / p.quests.length) * 100)}%</i>` : st === "open" ? `<i class="pc">open</i>` : `<i>locked</i>`;
      return `${head}<button type="button" class="qb-row ${st} ${p === this.page ? "on" : ""}" style="--ec:${eraColor(p.era)}" data-qpage="${p.id}" role="tab" aria-selected="${p === this.page}"><span><em>${PAGE_NO[p.id]}</em> · ${esc(p.title)}</span><b>${p.quests.length}</b>${tag}</button>`;
    }).join("");
    const el = document.getElementById("qtch")!;
    if (el.dataset.k !== html) { el.dataset.k = html; el.innerHTML = html; el.querySelector(".on")?.scrollIntoView({ block: "nearest" }); }
    // progress by part (era), like the concept's
    const prog = ERAS.map((e, i) => {
      const qs = PAGES.filter((p) => p.era === i).flatMap((p) => p.quests); if (!qs.length) return "";
      const d = qs.filter((id) => this.state[id] === "done").length, pc = Math.floor((d / qs.length) * 100);
      return `<div class="qb-part" style="--ec:${eraColor(i)}"><span>Part ${i + 1} · ${esc(e.name)}</span><i>${pc}%</i><em><em style="width:${pc}%"></em></em></div>`;
    }).join("");
    const pe = document.getElementById("qtprog")!; if (pe.dataset.k !== prog) { pe.dataset.k = prog; pe.innerHTML = prog; }
  }
  private head() {
    const p = this.page, done = p.quests.filter((id) => this.state[id] === "done").length, open = p.quests.filter((id) => this.state[id] === "open").length;
    document.getElementById("qtpart")!.textContent = `Part ${p.era + 1}: ${ERAS[p.era]?.name ?? ""}`;
    const all = QUESTS.length, alld = QUESTS.filter((q) => this.state[q.id] === "done").length;
    const st = `<div class="ax-goal"><span>Open now</span><i>${open}</i></div><div class="ax-goal"><span>This chapter</span><i>${done} / ${p.quests.length}</i></div><div class="ax-goal"><span>Whole book</span><i>${alld.toLocaleString("en-US")} / ${all.toLocaleString("en-US")}</i></div>`;
    const se = document.getElementById("qtstats")!; if (se.dataset.k !== st) { se.dataset.k = st; se.innerHTML = st; }
    const L = this.mode === "lineage" && this.linId ? lineageOf(this.linId) : null;
    document.getElementById("qtfoot")!.textContent = this.book ? `the whole book · ${PAGES.length} chapters · click a chapter to open it` : L ? `lineage of ${QUEST[L.id].title} · ${L.ids.length - 1} quests lead here · orange = shortest chain (${L.chain.length} steps) · double-click a quest to open its chapter` : `chapter ${PAGE_NO[p.id]} · ${p.title} · ${p.quests.length} goals · drag to move, wheel to zoom`;
  }
  private hits() {
    const q = (this.root.querySelector<HTMLInputElement>("#qtq")!.value || "").toLowerCase().trim();
    const el = document.getElementById("qthits")!;
    if (!q) { el.innerHTML = ""; return; }
    const hits = QUESTS.filter((d) => d.title.toLowerCase().includes(q)).slice(0, 30);
    el.innerHTML = hits.map((d) => `<button type="button" class="qt-hit" data-qgo="${d.id}"><span>${this.state[d.id] === "done" ? "✓" : this.state[d.id] === "open" ? "○" : "·"}</span> ${esc(d.title)} <small>${esc(PAGE[PAGE_OF[d.id]].title)}</small></button>`).join("") || `<p class="hint">No quest matches.</p>`;
  }

  draw() {
    const cv = this.cv, dpr = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const x = this.ctx, z = this.cam.z, p = this.page, L = layPage(p);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = COL.bg; x.fillRect(0, 0, W, H);
    if (this.book) { this.drawBook(W, H, dpr); return; }
    if (this.mode === "lineage") { this.drawLineage(W, H, dpr); return; }
    // squared paper
    x.strokeStyle = "rgba(120,140,190,.05)"; x.lineWidth = 1; x.beginPath();
    const step = 46 * z, ox = ((-this.cam.x * z + W / 2) % step + step) % step, oy = ((-this.cam.y * z + H / 2) % step + step) % step;
    for (let i = ox; i < W; i += step) { x.moveTo(i, 0); x.lineTo(i, H); }
    for (let j = oy; j < H; j += step) { x.moveTo(0, j); x.lineTo(W, j); }
    x.stroke();
    x.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - this.cam.x * z), dpr * (H / 2 - this.cam.y * z));
    const S = this.state, line = p.line ?? [], onLine = new Set(line), onPage = new Set(p.quests), on = (id: string) => onPage.has(id);
    const dim = (id: string) => (this.filter === "reach" && S[id] === "locked" && id !== this.sel) || (this.filter === "nodone" && S[id] === "done" && id !== this.sel);
    const ec = eraColor(p.era);
    const colOf = (st: State) => st === "done" ? COL.done : st === "open" ? COL.open : COL.locked;
    // curves from what's needed to what it opens, coloured by the quest they lead to
    if (L.rings) {
      // dashed rings round each technology, and a spoke to each side quest on its ring
      for (const rg of L.rings) {
        const c = L.pos[rg.hub], lit = S[rg.hub] === "done";
        x.setLineDash([3, 6]); x.strokeStyle = lit ? "rgba(95,191,122,.35)" : "rgba(150,165,200,.18)"; x.lineWidth = 1;
        x.beginPath(); x.arc(c.x, c.y, rg.r, 0, Math.PI * 2); x.stroke();
        if (rg.kids.length > 7) { x.beginPath(); x.arc(c.x, c.y, rg.r * 0.58, 0, Math.PI * 2); x.stroke(); }
        x.setLineDash([]);
        for (const k of rg.kids) { const q = L.pos[k]; x.strokeStyle = hexA(colOf(S[k] ?? "locked"), S[k] === "locked" ? 0.22 : 0.45); x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(q.x, q.y); x.stroke(); }
      }
      // what the chosen quest needs and opens, picked out
      const f = this.sel && on(this.sel) ? this.sel : null;
      if (f) { x.strokeStyle = COL.open; x.lineWidth = 1.6; x.setLineDash([5, 4]); for (const [a, b] of p.edges) if ((a === f || b === f) && L.pos[a] && L.pos[b]) { x.beginPath(); x.moveTo(L.pos[a].x, L.pos[a].y); x.lineTo(L.pos[b].x, L.pos[b].y); x.stroke(); } x.setLineDash([]); }
    } else if (p.radial) for (const st of ["locked", "done", "open"] as State[]) {
      x.beginPath();
      for (const [a, b] of p.edges) {
        if ((S[b] ?? "locked") !== st || (onLine.has(a) && onLine.has(b))) continue;
        const A = L.pos[a], B = L.pos[b]; if (!A || !B) continue;
        const x1 = A.x + QB / 2, x2 = B.x - QB / 2, mx = (x1 + x2) / 2;
        x.moveTo(x1, A.y); x.bezierCurveTo(mx, A.y, mx, B.y, x2, B.y);
      }
      x.strokeStyle = hexA(colOf(st), st === "locked" ? 0.34 : 0.55); x.lineWidth = st === "locked" ? 1.1 : 1.5; x.stroke();
    }
    // the main line: one bright thread through the chapter, from its start to its end
    if (line.length > 1) {
      const pts = line.map((id) => L.pos[id]).filter(Boolean);
      const seg = (o: { x: number; y: number }, q: { x: number; y: number }) => { if (L.spiral) x.lineTo(q.x, q.y); else { const mx = (o.x + q.x) / 2; x.bezierCurveTo(mx, o.y, mx, q.y, q.x, q.y); } };
      const path = () => { x.beginPath(); pts.forEach((q, i) => { if (!i) x.moveTo(q.x, q.y); else seg(pts[i - 1], q); }); };
      const upto = line.findIndex((id) => S[id] !== "done");
      x.lineCap = "round"; x.lineJoin = "round";
      path(); x.strokeStyle = hexA(ec, 0.25); x.lineWidth = 3; x.setLineDash([7, 7]); x.stroke(); x.setLineDash([]);
      const lit = upto < 0 ? pts : pts.slice(0, upto + 1);
      if (lit.length > 1) { x.save(); x.beginPath(); lit.forEach((q, i) => { if (!i) x.moveTo(q.x, q.y); else seg(lit[i - 1], q); }); x.strokeStyle = "#6fa8ff"; x.lineWidth = 3.4; x.shadowColor = "#6fa8ff"; x.shadowBlur = 10; x.stroke(); x.restore(); }
    }
    // the boxes
    for (const id of p.quests) { const c = L.pos[id]; if (c) this.box(x, id, c, dim(id)); }
    // START and END tags on the chapter's main line
    if (line.length) for (const [id, text] of [[line[0], "START"], [line[line.length - 1], "END"]] as const) {
      const c = L.pos[id]; if (!c) continue;
      x.font = "700 9.5px 'IBM Plex Mono', monospace"; x.textAlign = "center"; x.textBaseline = "middle";
      const tw = x.measureText(text).width + 12, y = c.y - QB / 2 - 13, end = text === "END";
      x.fillStyle = end ? "#2a2010" : "#10241a"; x.strokeStyle = end ? COL.main : COL.done; x.lineWidth = 1.2;
      x.beginPath(); x.roundRect(c.x - tw / 2, y - 8, tw, 16, 8); x.fill(); x.stroke();
      x.fillStyle = end ? COL.main : COL.done; x.fillText(text, c.x, y + 0.5);
    }
    // names close up
    if (z >= 1.25) {
      x.font = "500 9px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "top"; x.lineJoin = "round";
      for (const id of p.quests) {
        const c = L.pos[id]; if (!c || dim(id) || id === this.sel) continue;
        lines(x, QUEST[id].title, QW - 16).slice(0, 2).forEach((s, i) => { x.lineWidth = 3; x.strokeStyle = COL.bg; x.strokeText(s, c.x, c.y + QB / 2 + 4 + i * 10.5); x.fillStyle = S[id] === "locked" ? COL.muted : COL.text; x.fillText(s, c.x, c.y + QB / 2 + 4 + i * 10.5); });
      }
    }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the tooltip box beside the chosen (or hovered) quest, numbered like the concept's
    const tip = document.getElementById("qttip")!, show = this.hover ?? this.sel;
    if (show && L.pos[show]) {
      const q = this.toScreen(L.pos[show].x, L.pos[show].y), st = S[show] ?? "locked";
      tip.hidden = false; tip.style.setProperty("--ec", colOf(st));
      tip.innerHTML = `<b>${PAGE_NO[p.id]}.${p.quests.indexOf(show) + 1} ${esc(QUEST[show].title)}</b><span>${st === "done" ? "done" : st === "open" ? `${Math.round((this.prog[show] ?? 0) * 100)}%` : "not open yet"} · ${esc(p.title)}</span>`;
      tip.style.left = `${Math.min(W - 240, q.x + QB * z * 0.7 + 6)}px`; tip.style.top = `${Math.max(4, Math.min(H - 50, q.y - 20))}px`;
    } else tip.hidden = true;
  }

  /** one quest's box: framed by its state and rank, its icon or a tick inside, progress along the bottom */
  private box(x: CanvasRenderingContext2D, id: string, c: { x: number; y: number }, dimmed: boolean) {
    const S = this.state, st = S[id] ?? "locked", sel = this.sel === id, hov = this.hover === id, rank = prestigeOf(id);
    const colOf = (s2: State) => s2 === "done" ? COL.done : s2 === "open" ? COL.open : COL.locked;
    const B = QB * (rank >= 5 ? 1.35 : rank >= 4 ? 1.18 : 1) * (sel || hov ? 1.12 : 1), l = c.x - B / 2, t = c.y - B / 2;
    x.globalAlpha = dimmed ? 0.14 : 1;
    if (rank >= 4 && st !== "locked") { x.save(); x.shadowColor = RANK_COL[rank]; x.shadowBlur = 14; x.beginPath(); x.roundRect(l - 3, t - 3, B + 6, B + 6, 9); x.strokeStyle = hexA(RANK_COL[rank], 0.7); x.lineWidth = 1.5; x.stroke(); x.restore(); }
    x.beginPath(); x.roundRect(l, t, B, B, 7);
    x.fillStyle = st === "done" ? "#10241a" : st === "open" ? "#2a1e0e" : "#121622"; x.fill();
    if (st === "open") { x.shadowColor = COL.open; x.shadowBlur = 10; }
    x.lineWidth = sel ? 2.6 : 1.8; x.strokeStyle = sel ? COL.open : colOf(st); x.stroke(); x.shadowBlur = 0;
    if (st === "done") {
      x.strokeStyle = COL.done; x.lineWidth = 2.4; x.lineCap = "round"; x.beginPath();
      x.moveTo(c.x - B * 0.2, c.y + B * 0.02); x.lineTo(c.x - B * 0.05, c.y + B * 0.17); x.lineTo(c.x + B * 0.22, c.y - B * 0.15); x.stroke();
    } else {
      x.globalAlpha = dimmed ? 0.1 : st === "locked" ? 0.35 : 1;
      x.drawImage(iconFor(id), l + 4, t + 4, B - 8, B - 8);
      if (st === "open" && QUEST[id].goal > 1) { x.globalAlpha = 1; x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(l + 4, t + B - 6, B - 8, 3); x.fillStyle = COL.open; x.fillRect(l + 4, t + B - 6, (B - 8) * (this.prog[id] ?? 0), 3); }
    }
    if (sel) { x.globalAlpha = 1; x.beginPath(); x.roundRect(l - 5, t - 5, B + 10, B + 10, 10); x.strokeStyle = COL.open; x.lineWidth = 2; x.stroke(); }
    x.globalAlpha = 1;
  }

  /** v0.335: everything the chosen quest stands on */
  private drawLineage(W: number, H: number, dpr: number) {
    const x = this.ctx, z = this.cam.z, S = this.state;
    const tip = document.getElementById("qttip")!;
    if (!this.linId || !QUEST[this.linId]) { tip.hidden = true; x.fillStyle = COL.muted; x.font = "14px system-ui"; x.textAlign = "center"; x.fillText("Pick a quest, then Lineage, to see everything it stands on.", W / 2, H / 2); return; }
    const L = lineageOf(this.linId), onChain = new Set(L.chain);
    if (L.ids.length === 1) { tip.hidden = true; x.fillStyle = COL.muted; x.font = "14px system-ui"; x.textAlign = "center"; x.fillText(`Nothing comes before ${QUEST[L.id].title}: it is where a line begins.`, W / 2, H / 2); return; }
    x.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - this.cam.x * z), dpr * (H / 2 - this.cam.y * z));
    // era names over the columns where each era begins
    x.font = "600 12px 'IBM Plex Mono', monospace"; x.textAlign = "left"; x.textBaseline = "middle";
    const hy = Math.min(...Object.values(L.pos).map((q) => q.y)) - 46;
    x.font = "600 14px 'IBM Plex Mono', monospace";
    x.textAlign = "center"; for (const hd of L.heads) { x.fillStyle = eraColor(hd.era); x.fillText(ERAS[hd.era]?.name ?? "", hd.x, hy); x.fillRect(hd.x - 24, hy + 12, 48, 2); }
    // what each one needs, tinted by era; the shortest chain on top in orange
    for (const id of L.ids) for (const r of QUEST[id].req) {
      const A = L.pos[r], B = L.pos[id]; if (!A || !B) continue;
      const chainEdge = onChain.has(r) && onChain.has(id) && L.chain.indexOf(id) === L.chain.indexOf(r) + 1;
      if (chainEdge) continue;
      x.strokeStyle = hexA(eraColor(PAGE[PAGE_OF[r]]?.era ?? 0), this.sel && (this.sel === id || this.sel === r) ? 0.9 : 0.35); x.lineWidth = 1.3;
      x.beginPath(); linkPath(x, A, B); x.stroke();
    }
    x.save(); x.strokeStyle = "#f0a03c"; x.lineWidth = 3.4; x.lineCap = "round"; x.shadowColor = "#f0a03c"; x.shadowBlur = 8; x.beginPath();
    L.chain.forEach((id, i) => { if (i) linkPath(x, L.pos[L.chain[i - 1]], L.pos[id], i > 1); });
    x.stroke(); x.restore();
    for (const id of L.ids) this.box(x, id, L.pos[id], false);
    // the goal and the start, named
    x.font = "600 12px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "top"; x.lineJoin = "round";
    for (const id of new Set([L.chain[0], L.id])) { const c = L.pos[id]; x.lineWidth = 3; x.strokeStyle = COL.bg; x.strokeText(QUEST[id].title, c.x, c.y + QB / 2 + 8); x.fillStyle = id === L.id ? "#7fb6ff" : COL.done; x.fillText(QUEST[id].title, c.x, c.y + QB / 2 + 8); }
    if (z >= 0.62) { x.font = "500 10px system-ui, sans-serif"; for (const id of L.chain.slice(1, -1)) { const c = L.pos[id]; lines(x, QUEST[id].title, 86).slice(0, 2).forEach((t, i) => { x.lineWidth = 3; x.strokeStyle = COL.bg; x.strokeText(t, c.x, c.y + QB / 2 + 5 + i * 10.5); x.fillStyle = "#f0c27a"; x.fillText(t, c.x, c.y + QB / 2 + 5 + i * 10.5); }); } }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const show = this.hover ?? this.sel;
    if (show && L.pos[show]) {
      const q = this.toScreen(L.pos[show].x, L.pos[show].y), st = S[show] ?? "locked", pg = PAGE[PAGE_OF[show]];
      tip.hidden = false; tip.style.setProperty("--ec", eraColor(pg?.era ?? 0));
      tip.innerHTML = `<b>${esc(QUEST[show].title)}</b><span>${st === "done" ? "done" : st === "open" ? "open now" : "not open yet"} · ${esc(pg?.title ?? "")}${onChain.has(show) ? " · on the shortest chain" : ""}</span>`;
      tip.style.left = `${Math.min(W - 240, q.x + QB * z * 0.7 + 6)}px`; tip.style.top = `${Math.max(4, Math.min(H - 50, q.y - 20))}px`;
    } else tip.hidden = true;
  }

  /** v0.296: the book overview */
  private drawBook(W: number, H: number, dpr: number) {
    const x = this.ctx, z = this.cam.z, S = this.state;
    x.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - this.cam.x * z), dpr * (H / 2 - this.cam.y * z));
    const stOf = (pg: QuestPage) => { const d = pg.quests.filter((id) => S[id] === "done").length; return { d, st: (d === pg.quests.length ? "done" : pg.quests.some((id) => S[id] === "open") ? "open" : "locked") as State }; };
    const eraDone = BK.eras.map((_, e) => { const qs = PAGES.filter((p) => p.era === e).flatMap((p) => p.quests); return qs.length ? qs.filter((id) => S[id] === "done").length / qs.length : 0; });
    const here = this.page.era;
    // faint orbits
    x.setLineDash([3, 7]); x.strokeStyle = "rgba(130,120,190,.16)"; x.lineWidth = 1;
    for (const k of [1, 0.72, 0.44]) { x.beginPath(); x.ellipse(BK.goal.x, BK.goal.y, 345 * 1.7 * 1.05 * k + 40, 345 * 1.7 * k + 40, 0, 0, Math.PI * 2); x.stroke(); }
    x.setLineDash([]);
    // each era: a circle of dots, one dot per few quests, green as they are done
    BK.eras.forEach((c, e) => {
      if (!c.r) return;
      const f = eraDone[e], col = eraColor(e), cur = e === here;
      const g = x.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * 1.5); g.addColorStop(0, hexA(f >= 1 ? COL.done : col, f >= 1 ? 0.14 : 0.07)); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.beginPath(); x.arc(c.x, c.y, c.r * 1.5, 0, Math.PI * 2); x.fill();
      x.strokeStyle = f >= 1 ? hexA(COL.done, 0.6) : cur ? COL.open : hexA(col, 0.4); x.lineWidth = cur ? 2 : 1.3; if (cur) x.setLineDash([4, 5]);
      x.beginPath(); x.arc(c.x, c.y, c.r, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
      const dots = Math.round(c.n / 3);
      for (let i = 0; i < dots; i++) { const rr = c.r * 0.92 * Math.sqrt((i + 0.5) / dots), a = i * 2.39996; x.fillStyle = i / dots < f ? hexA(COL.done, 0.85) : hexA(col, e > here ? 0.35 : 0.6); x.beginPath(); x.arc(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr, 1.6, 0, Math.PI * 2); x.fill(); }
      x.font = "600 24px system-ui, sans-serif"; x.textAlign = c.x < BK.goal.x ? "right" : "left"; x.textBaseline = "middle"; x.lineJoin = "round";
      const lx = c.x + (c.x < BK.goal.x ? -c.r - 10 : c.r + 10), ly = c.y - c.r * 0.55;
      const t1 = `${e + 1} · ${ERAS[e].name}`, t2 = `${c.n.toLocaleString("en-US")} quests · ${f >= 1 ? "done" : f > 0 ? `${Math.floor(f * 100)}%` : "not started"}`;
      x.lineWidth = 5; x.strokeStyle = COL.bg; x.strokeText(t1, lx, ly); x.fillStyle = f >= 1 ? COL.done : cur ? COL.open : col; x.fillText(t1, lx, ly);
      x.font = "17px 'IBM Plex Mono', monospace"; x.strokeText(t2, lx, ly + 27); x.fillStyle = COL.muted; x.fillText(t2, lx, ly + 27);
    });
    // the main line, chapter to chapter, into the goal
    const road = [...BK.road.map((id) => BK.pos[id]), BK.goal], upto = BK.road.findIndex((id) => stOf(PAGE[id]).st !== "done");
    for (let i = 0; i < road.length - 1; i++) {
      const a = road[i], b = road[i + 1], done = upto < 0 || i < upto, next = i === upto;
      x.strokeStyle = done ? COL.done : next ? COL.open : "rgba(160,150,255,.35)"; x.lineWidth = done ? 3 : 2; if (!done && !next) x.setLineDash([6, 6]);
      x.beginPath(); x.moveTo(a.x, a.y); x.quadraticCurveTo((a.x + b.x) / 2 + (BK.goal.y - (a.y + b.y) / 2) * 0.08, (a.y + b.y) / 2 - (BK.goal.x - (a.x + b.x) / 2) * 0.08, b.x, b.y); x.stroke(); x.setLineDash([]);
    }
    // the goal: the last page of the book
    const G = BK.goal; x.save(); x.shadowColor = "#ff8a6a"; x.shadowBlur = 24;
    for (const r of [30, 17]) { x.beginPath(); x.moveTo(G.x, G.y - r); x.lineTo(G.x + r, G.y); x.lineTo(G.x, G.y + r); x.lineTo(G.x - r, G.y); x.closePath(); x.fillStyle = "#1a0c0a"; x.fill(); x.strokeStyle = "#ff8a6a"; x.lineWidth = 2.2; x.stroke(); }
    x.restore(); x.fillStyle = "#ff8a6a"; x.beginPath(); x.arc(G.x, G.y, 4.5, 0, Math.PI * 2); x.fill();
    x.font = "600 22px system-ui, sans-serif"; x.textAlign = "left"; x.textBaseline = "middle"; x.fillStyle = "#ff9a7a"; x.textAlign = "center"; x.fillText(`The end: ${QUEST[PAGE[BK.road[BK.road.length - 1]]?.line?.slice(-1)[0] ?? ""]?.title ?? "the last page"}`, G.x, G.y + 56);
    // the chapters: small boxes with how far along each is
    for (const pg of PAGES) {
      const c = BK.pos[pg.id], { d, st } = stOf(pg), on = pg === this.page, hov = this.hover === `page:${pg.id}`, B = on || hov ? 44 : 38;
      x.beginPath(); x.roundRect(c.x - B / 2, c.y - B / 2, B, B, 7);
      x.fillStyle = st === "done" ? "#10241a" : st === "open" ? "#2a1e0e" : "#121622"; x.fill();
      if (st === "open") { x.shadowColor = COL.open; x.shadowBlur = 12; }
      x.strokeStyle = st === "done" ? COL.done : st === "open" ? COL.open : COL.locked; x.lineWidth = on || hov ? 2.6 : 1.8; x.stroke(); x.shadowBlur = 0;
      x.font = "600 14px 'IBM Plex Mono', monospace"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = st === "done" ? COL.done : st === "open" ? COL.open : COL.muted;
      x.fillText(st === "done" ? "✓" : `${Math.floor((d / pg.quests.length) * 100)}%`, c.x, c.y + 1);
      if (on) { x.beginPath(); x.arc(c.x, c.y, B * 0.85, 0, Math.PI * 2); x.strokeStyle = "#6fa8ff"; x.lineWidth = 2; x.stroke(); }
    }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const tip = document.getElementById("qttip")!;
    if (this.hover?.startsWith("page:")) {
      const pg = PAGE[this.hover.slice(5)], c = this.toScreen(BK.pos[pg.id].x, BK.pos[pg.id].y), { d } = stOf(pg);
      tip.hidden = false; tip.style.setProperty("--ec", eraColor(pg.era));
      tip.innerHTML = `<b>Chapter ${PAGE_NO[pg.id]} · ${esc(pg.title)}</b><span>${d} / ${pg.quests.length} goals · click to open</span>`;
      tip.style.left = `${Math.min(W - 240, c.x + 24)}px`; tip.style.top = `${Math.max(4, c.y - 20)}px`;
    } else if (this.hover?.startsWith("era:")) {
      const e = Number(this.hover.slice(4)), c = this.toScreen(BK.eras[e].x, BK.eras[e].y);
      tip.hidden = false; tip.style.setProperty("--ec", eraColor(e));
      tip.innerHTML = `<b>${esc(ERAS[e].name)}</b><span>${Math.floor(eraDone[e] * 100)}% · click to open its next chapter</span>`;
      tip.style.left = `${Math.min(W - 240, c.x + 20)}px`; tip.style.top = `${Math.max(4, c.y - 20)}px`;
    } else tip.hidden = true;
  }

  private detail() {
    const det = document.getElementById("qtdetail")!;
    const col = this.c(), g = col.game, ctx = col.questCtx();
    const d: QuestDef | undefined = this.sel ? QUEST[this.sel] : undefined;
    let html: string;
    if (!d) {
      const open = this.page.quests.filter((id) => this.state[id] === "open");
      html = `<header><b>Goal</b><span class="ax-tab">${esc(this.page.title)}</span></header><div class="ax-body"><p>${esc(this.page.sub)}.</p>${open.length ? `<div class="ax-sec">Open now</div>${open.slice(0, 12).map((id) => `<button type="button" class="ax-row" data-qgo="${id}"><span>${esc(QUEST[id].title)}</span><i>${Math.round((this.prog[id] ?? 0) * 100)}%</i></button>`).join("")}` : ""}<p class="hint">Click a quest to see what it asks.</p></div>`;
    } else {
      const done = isDone(g, d.id), open = !done && isOpen(g, d), p = progress(ctx, d);
      const need = d.req.filter((r) => QUEST[r]);
      const leads = QUESTS.filter((q) => q.req.includes(d.id) || q.links?.includes(d.id));
      const why = whyOf(d.id), rank = prestigeOf(d.id);
      const amt = (o: Partial<Record<ResourceId, number>>) => Object.entries(o).map(([k, v]) => `<div class="ax-goal"><span>${esc(RESOURCE_NAME[k as ResourceId] ?? k)}</span><i class="w">${v}</i></div>`).join("");
      const rel = (ids: string[]) => ids.slice(0, 8).map((r) => `<button type="button" class="ax-row" data-qgo="${r}"><span>${PAGE_NO[PAGE_OF[r]]}.${PAGE[PAGE_OF[r]].quests.indexOf(r) + 1} ${esc(QUEST[r].title)}</span><i class="${this.state[r] === "done" ? "ok" : ""}">${this.state[r] === "done" ? "✓" : this.state[r] === "open" ? "open" : "later"}</i></button>`).join("") + (ids.length > 8 ? `<div class="ax-goal"><span></span><i class="link">+ ${ids.length - 8} more</i></div>` : "");
      const dp = PAGE[PAGE_OF[d.id]] ?? this.page, n = `${PAGE_NO[dp.id]}.${dp.quests.indexOf(d.id) + 1}`;
      const have = Math.min(d.goal, Math.floor(d.measure(ctx)));
      html = `<header><b>Goal</b><span class="ax-tab">${n} ${esc(d.title)}</span></header><div class="ax-body">
        <div class="qb-dhead"><canvas class="qb-dicon" width="128" height="128"></canvas><div><div class="qb-rank r${rank}" title="${PRESTIGE_WHY[rank]}">${"★".repeat(rank)} ${PRESTIGE_NAME[rank]}</div><span class="ax-meta"><span style="color:${eraColor(dp.era)}">${esc(dp.title)}</span>${MAIN.has(d.id) ? `<span class="ax-main">main line</span>` : ""}</span></div></div>
        <div class="ax-sec">Do this</div><p class="qb-do">${esc(d.task ?? goalOf(d.id))}${d.desc ? ` ${esc(d.desc)}` : ""}</p>
        <div class="ax-goal"><span>${esc(goalOf(d.id))}</span><i class="${done ? "ok" : ""}">${done ? "✓" : d.goal > 1 ? `${have.toLocaleString("en-US")} / ${d.goal.toLocaleString("en-US")}` : `${Math.round(p * 100)}%`}</i></div>
        ${done ? `<div class="good">Done on day ${Math.floor((g.s.quests?.[d.id] ?? 0) / 1440) + 1}.</div>` : `<em class="ax-bar"><em style="width:${p * 100}%"></em></em>${howOf(d.id) ? `<p class="hint">${esc(howOf(d.id))}</p>` : ""}<p class="hint">${open ? "Open now" : "Not open yet"}</p>`}
        ${why ? `<div class="ax-sec">Why it matters</div><p>${esc(why)}</p>` : ""}
        <button type="button" class="qb-lin" data-qlin="${d.id}">Trace everything this needs ›</button>
        ${leads.length ? `<div class="ax-sec">Unlocks</div>${rel(leads.map((q) => q.id))}` : ""}
        ${need.length ? `<div class="ax-sec">Needs</div>${rel(need)}` : ""}
        ${d.reward ? `<div class="ax-sec">Reward</div>${amt(d.reward)}` : ""}</div>`;
    }
    if (det.dataset.k !== html) {
      det.dataset.k = html; det.innerHTML = html;
      const ic = det.querySelector<HTMLCanvasElement>(".qb-dicon");
      if (ic && d) ic.getContext("2d")!.drawImage(iconFor(d.id), 0, 0);
    }
  }
}

/** a link between two quests in the lineage: down within an era's column, across between eras */
function linkPath(x: CanvasRenderingContext2D, A: { x: number; y: number }, B: { x: number; y: number }, cont = false) {
  if (!cont) x.moveTo(A.x, A.y);
  if (Math.abs(B.x - A.x) < 60) { const my = (A.y + B.y) / 2; x.bezierCurveTo(A.x, my, B.x, my, B.x, B.y); }
  else { const mx = (A.x + B.x) / 2; x.bezierCurveTo(mx, A.y, mx, B.y, B.x, B.y); }
}

/** word-wrap a title into at most two lines that fit */
function lines(x: CanvasRenderingContext2D, s: string, w: number) {
  const out: string[] = [];
  let cur = "";
  for (const word of s.split(" ")) {
    const t = cur ? `${cur} ${word}` : word;
    if (x.measureText(t).width <= w) cur = t;
    else { if (cur) out.push(cur); cur = word; }
  }
  if (cur) out.push(cur);
  if (out.length > 2) { out[1] = out.slice(1).join(" "); while (out[1].length > 1 && x.measureText(out[1] + "…").width > w) out[1] = out[1].slice(0, -1); out[1] += "…"; }
  return out;
}

/** a #rrggbb colour with an alpha */
function hexA(hex: string, a: number) {
  const h = hex.replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
