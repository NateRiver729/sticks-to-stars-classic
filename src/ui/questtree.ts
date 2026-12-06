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
  const key = (kind === "prep" || kind === "bprep") && res === "knowledge" ? "knowledge" : kind === "make" || kind === "hold" || kind === "stock" || kind === "day" || kind === "prep" || kind === "bprep" ? `res:${res}` : kind === "build" || kind === "staff" || kind === "part" ? `${kind}:${a}` : id.startsWith("element:") || id.startsWith("mineral:") || kind === "tech" || kind === "start" || kind === "ms" ? id : kind;
  let cv = icons.get(key);
  if (cv) return cv;
  cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  c.scale(2, 2);
  const emoji = (e: string, size = 30) => { c.font = `${size}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(e, 32, 34); };
  try {
    if (key === "knowledge") emoji("📚");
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
interface Lay { pos: Record<string, { x: number; y: number }>; w: number; h: number; cols: number }
const layCache = new Map<string, Lay>();
function layPage(p: QuestPage): Lay {
  const hit = layCache.get(p.id); if (hit) return hit;
  const ids = p.quests, on = new Set(ids), pos: Record<string, { x: number; y: number }> = {};
  let out: Lay;
  if (!p.radial) {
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
const PAGE_NO = Object.fromEntries(PAGES.map((p, i) => [p.id, i + 1]));
/** v0.296: the whole book at once, like the concept's overview: one column per part (era), one box per chapter,
 *  the road chapters joined in order by the main line, and the optional ones hanging off the road before them */
const BK = (() => {
  const pos: Record<string, { x: number; y: number }> = {}, H = 1080, CWb = 150;
  for (let e = 0; e < ERAS.length; e++) {
    const ps = PAGES.filter((p) => p.era === e);
    ps.forEach((p, i) => { pos[p.id] = { x: 70 + e * CWb, y: 70 + ((i + 0.5) / ps.length) * H }; });
  }
  const road = PAGES.filter((p) => p.id === "first" || p.id.startsWith("road:")).map((p) => p.id);
  const edges: [string, string][] = [];
  for (let i = 1; i < road.length; i++) edges.push([road[i - 1], road[i]]);
  let last = road[0];
  for (const p of PAGES) { if (road.includes(p.id)) last = p.id; else edges.push([last, p.id]); }
  return { pos, edges, road, w: 150 + (ERAS.length - 1) * CWb, h: H + 140 };
})();

export class QuestTree {
  sel: string | null = null;
  page: QuestPage = PAGES[0];
  /** v0.296: the whole book (one box a chapter) instead of one chapter */
  private book = false;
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
      <div class="ax-stage qt-stage"><canvas id="qtcv" aria-label="Quest page"></canvas><div class="qt-mode"><button type="button" data-mode="book">Book</button><button type="button" data-mode="page" class="on">Chapter</button></div><div class="ax-tip" id="qttip" hidden></div>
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
      if (md) { this.setBook(md.dataset.mode === "book"); return; }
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
      if (drag && !drag.moved) { const id = this.hit(e.offsetX, e.offsetY); if (id?.startsWith("page:")) this.openPage(PAGE[id.slice(5)]); else if (id) { this.sel = id; this.detail(); this.draw(); } }
      drag = null;
    });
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
  private setBook(on: boolean) {
    this.book = on; this.hover = null;
    this.root.querySelectorAll<HTMLElement>("[data-mode]").forEach((b) => b.classList.toggle("on", (b.dataset.mode === "book") === on));
    this.fit();
  }
  private hit(sx: number, sy: number) {
    const p = this.toWorld(sx, sy), r = Math.max(QB / 2 + 3, 8 / this.cam.z);
    if (this.book) { for (const pg of PAGES) { const c = BK.pos[pg.id]; if (Math.abs(c.x - p.x) < 36 && Math.abs(c.y - p.y) < 36) return `page:${pg.id}`; } return null; }
    let best: string | null = null, bd = Infinity;
    for (const id of this.page.quests) { const c = this.cell(id); if (!c) continue; const d = Math.max(Math.abs(c.x - p.x), Math.abs(c.y - p.y)); if (d < r && d < bd) { bd = d; best = id; } }
    return best;
  }
  fit() {
    const w = this.cv.clientWidth || 800, h = this.cv.clientHeight || 600, L = this.book ? BK : layPage(this.page);
    this.cam.z = Math.max(0.3, Math.min(1.6, (w - 30) / L.w, (h - 30) / L.h));
    this.cam.x = L.w / 2; this.cam.y = L.h / 2;
    this.draw();
  }
  openPage(p: QuestPage, sel?: string) {
    if (!p) return;
    this.page = p; this.sel = sel ?? null;
    if (this.book) this.setBook(false); else this.fit();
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
    document.getElementById("qtfoot")!.textContent = `chapter ${PAGE_NO[p.id]} · ${p.title} · ${p.quests.length} goals · drag to move, wheel to zoom`;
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
    // squared paper
    x.strokeStyle = "rgba(120,140,190,.05)"; x.lineWidth = 1; x.beginPath();
    const step = 46 * z, ox = ((-this.cam.x * z + W / 2) % step + step) % step, oy = ((-this.cam.y * z + H / 2) % step + step) % step;
    for (let i = ox; i < W; i += step) { x.moveTo(i, 0); x.lineTo(i, H); }
    for (let j = oy; j < H; j += step) { x.moveTo(0, j); x.lineTo(W, j); }
    x.stroke();
    x.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - this.cam.x * z), dpr * (H / 2 - this.cam.y * z));
    const S = this.state, line = p.line ?? [], onLine = new Set(line);
    const dim = (id: string) => (this.filter === "reach" && S[id] === "locked" && id !== this.sel) || (this.filter === "nodone" && S[id] === "done" && id !== this.sel);
    const ec = eraColor(p.era);
    const colOf = (st: State) => st === "done" ? COL.done : st === "open" ? COL.open : COL.locked;
    // curves from what's needed to what it opens, coloured by the quest they lead to
    if (p.radial) for (const st of ["locked", "done", "open"] as State[]) {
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
      const path = () => { x.beginPath(); pts.forEach((q, i) => { if (!i) x.moveTo(q.x, q.y); else { const o = pts[i - 1], mx = (o.x + q.x) / 2; x.bezierCurveTo(mx, o.y, mx, q.y, q.x, q.y); } }); };
      const upto = line.findIndex((id) => S[id] !== "done");
      x.lineCap = "round"; x.lineJoin = "round";
      path(); x.strokeStyle = hexA(ec, 0.25); x.lineWidth = 3; x.setLineDash([7, 7]); x.stroke(); x.setLineDash([]);
      const lit = upto < 0 ? pts : pts.slice(0, upto + 1);
      if (lit.length > 1) { x.save(); x.beginPath(); lit.forEach((q, i) => { if (!i) x.moveTo(q.x, q.y); else { const o = lit[i - 1], mx = (o.x + q.x) / 2; x.bezierCurveTo(mx, o.y, mx, q.y, q.x, q.y); } }); x.strokeStyle = "#6fa8ff"; x.lineWidth = 3.4; x.shadowColor = "#6fa8ff"; x.shadowBlur = 10; x.stroke(); x.restore(); }
    }
    // the boxes
    for (const id of p.quests) {
      const c = L.pos[id]; if (!c) continue;
      const st = S[id] ?? "locked", sel = this.sel === id, hov = this.hover === id, rank = prestigeOf(id);
      const B = QB * (rank >= 5 ? 1.35 : rank >= 4 ? 1.18 : 1) * (sel || hov ? 1.12 : 1), l = c.x - B / 2, t = c.y - B / 2;
      x.globalAlpha = dim(id) ? 0.14 : 1;
      if (rank >= 4 && st !== "locked") { x.save(); x.shadowColor = RANK_COL[rank]; x.shadowBlur = 14; x.beginPath(); x.roundRect(l - 3, t - 3, B + 6, B + 6, 9); x.strokeStyle = hexA(RANK_COL[rank], 0.7); x.lineWidth = 1.5; x.stroke(); x.restore(); }
      x.beginPath(); x.roundRect(l, t, B, B, 7);
      x.fillStyle = st === "done" ? "#10241a" : st === "open" ? "#2a1e0e" : "#121622"; x.fill();
      if (st === "open") { x.shadowColor = COL.open; x.shadowBlur = 10; }
      x.lineWidth = sel ? 2.6 : 1.8; x.strokeStyle = sel ? COL.open : colOf(st); x.stroke(); x.shadowBlur = 0;
      if (st === "done") {
        x.strokeStyle = COL.done; x.lineWidth = 2.4; x.lineCap = "round"; x.beginPath();
        x.moveTo(c.x - B * 0.2, c.y + B * 0.02); x.lineTo(c.x - B * 0.05, c.y + B * 0.17); x.lineTo(c.x + B * 0.22, c.y - B * 0.15); x.stroke();
      } else {
        x.globalAlpha = dim(id) ? 0.1 : st === "locked" ? 0.35 : 1;
        x.drawImage(iconFor(id), l + 4, t + 4, B - 8, B - 8);
        if (st === "open" && QUEST[id].goal > 1) { x.globalAlpha = 1; x.fillStyle = "rgba(0,0,0,.55)"; x.fillRect(l + 4, t + B - 6, B - 8, 3); x.fillStyle = COL.open; x.fillRect(l + 4, t + B - 6, (B - 8) * (this.prog[id] ?? 0), 3); }
      }
      if (sel) { x.globalAlpha = 1; x.beginPath(); x.roundRect(l - 5, t - 5, B + 10, B + 10, 10); x.strokeStyle = COL.open; x.lineWidth = 2; x.stroke(); }
      x.globalAlpha = 1;
    }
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

  /** v0.296: the book overview */
  private drawBook(W: number, H: number, dpr: number) {
    const x = this.ctx, z = this.cam.z, S = this.state;
    x.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - this.cam.x * z), dpr * (H / 2 - this.cam.y * z));
    const stOf = (pg: QuestPage) => { const d = pg.quests.filter((id) => S[id] === "done").length; return { d, st: (d === pg.quests.length ? "done" : pg.quests.some((id) => S[id] === "open") ? "open" : "locked") as State }; };
    x.textAlign = "center"; x.textBaseline = "middle";
    for (let e = 0; e < ERAS.length; e++) { x.font = "700 15px 'IBM Plex Mono', monospace"; x.fillStyle = eraColor(e); x.fillText(ERAS[e].name.toUpperCase(), 70 + e * 150, 26); }
    for (const [a, b] of BK.edges) {
      const A = BK.pos[a], B = BK.pos[b], st = stOf(PAGE[b]).st, road = BK.road.includes(a) && BK.road.includes(b);
      x.beginPath(); const mx = (A.x + B.x) / 2; x.moveTo(A.x, A.y); x.bezierCurveTo(mx, A.y, mx, B.y, B.x, B.y);
      x.strokeStyle = road ? (st === "locked" ? "rgba(111,168,255,.25)" : "#6fa8ff") : hexA(st === "done" ? COL.done : st === "open" ? COL.open : COL.locked, 0.45);
      x.lineWidth = road ? 4 : 2; if (road && st !== "locked") { x.shadowColor = "#6fa8ff"; x.shadowBlur = 8; } x.stroke(); x.shadowBlur = 0;
    }
    for (const pg of PAGES) {
      const c = BK.pos[pg.id], { d, st } = stOf(pg), B = 46 + Math.min(22, Math.sqrt(pg.quests.length) * 1.5), on = pg === this.page, hov = this.hover === `page:${pg.id}`;
      x.beginPath(); x.roundRect(c.x - B / 2, c.y - B / 2, B, B, 8);
      x.fillStyle = st === "done" ? "#10241a" : st === "open" ? "#2a1e0e" : "#121622"; x.fill();
      if (st === "open") { x.shadowColor = COL.open; x.shadowBlur = 12; }
      x.strokeStyle = st === "done" ? COL.done : st === "open" ? COL.open : COL.locked; x.lineWidth = on || hov ? 3 : 2; x.stroke(); x.shadowBlur = 0;
      x.font = "600 15px 'IBM Plex Mono', monospace"; x.fillStyle = st === "done" ? COL.done : st === "open" ? COL.open : COL.muted;
      x.fillText(st === "done" ? "✓" : `${Math.floor((d / pg.quests.length) * 100)}%`, c.x, c.y + 1);
      if (on) { x.beginPath(); x.arc(c.x, c.y, B * 0.78, 0, 7); x.strokeStyle = "#6fa8ff"; x.lineWidth = 2; x.stroke(); }
      x.font = "500 15px system-ui, sans-serif"; x.lineJoin = "round";
      lines(x, `${PAGE_NO[pg.id]} · ${pg.title}`, 140).slice(0, 2).forEach((s, i) => { const y = c.y + B / 2 + 14 + i * 17; x.lineWidth = 3; x.strokeStyle = COL.bg; x.strokeText(s, c.x, y); x.fillStyle = st === "locked" ? COL.muted : COL.text; x.fillText(s, c.x, y); });
    }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const tip = document.getElementById("qttip")!;
    if (this.hover?.startsWith("page:")) {
      const pg = PAGE[this.hover.slice(5)], c = this.toScreen(BK.pos[pg.id].x, BK.pos[pg.id].y), { d } = stOf(pg);
      tip.hidden = false; tip.style.setProperty("--ec", eraColor(pg.era));
      tip.innerHTML = `<b>Chapter ${PAGE_NO[pg.id]} · ${esc(pg.title)}</b><span>${d} / ${pg.quests.length} goals · click to open</span>`;
      tip.style.left = `${Math.min(W - 240, c.x + 30)}px`; tip.style.top = `${Math.max(4, c.y - 20)}px`;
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
      const n = `${PAGE_NO[this.page.id]}.${this.page.quests.indexOf(d.id) + 1}`;
      const have = Math.min(d.goal, Math.floor(d.measure(ctx)));
      html = `<header><b>Goal</b><span class="ax-tab">${n} ${esc(d.title)}</span></header><div class="ax-body">
        <div class="qb-dhead"><canvas class="qb-dicon" width="128" height="128"></canvas><div><div class="qb-rank r${rank}" title="${PRESTIGE_WHY[rank]}">${"★".repeat(rank)} ${PRESTIGE_NAME[rank]}</div><span class="ax-meta"><span style="color:${eraColor(this.page.era)}">${esc(this.page.title)}</span>${MAIN.has(d.id) ? `<span class="ax-main">main line</span>` : ""}</span></div></div>
        <div class="ax-sec">Do this</div><p class="qb-do">${esc(d.task ?? goalOf(d.id))}${d.desc ? ` ${esc(d.desc)}` : ""}</p>
        <div class="ax-goal"><span>${esc(goalOf(d.id))}</span><i class="${done ? "ok" : ""}">${done ? "✓" : d.goal > 1 ? `${have.toLocaleString("en-US")} / ${d.goal.toLocaleString("en-US")}` : `${Math.round(p * 100)}%`}</i></div>
        ${done ? `<div class="good">Done on day ${Math.floor((g.s.quests?.[d.id] ?? 0) / 1440) + 1}.</div>` : `<em class="ax-bar"><em style="width:${p * 100}%"></em></em>${howOf(d.id) ? `<p class="hint">${esc(howOf(d.id))}</p>` : ""}<p class="hint">${open ? "Open now" : "Not open yet"}</p>`}
        ${why ? `<div class="ax-sec">Why it matters</div><p>${esc(why)}</p>` : ""}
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
