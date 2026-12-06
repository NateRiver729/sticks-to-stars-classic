// v0.293: the tech atlas, built like the concept screen. Every technology is a small era-coloured square in
// its era's column, filled once known, outlined while it is still to come; faint curves run from what each
// needs, and the main line is an orange thread through the field. Research and filters on the left, the
// chosen technology on the right.
import { BUILDINGS } from "../data/buildings";
import { JOBS } from "../data/jobs";
import { MISSIONS } from "../data/missions";
import { ERAS } from "../data/resources";
import { TECHS } from "../data/techs";
import type { Tech } from "../data/types";
import type { Game } from "../game/game";
import { costHTML } from "./hud";
import { SPINE } from "../game/mainline";
import { eraColor } from "./eracolors";
import { esc } from "../core/format";
import type { Colony } from "../world/colony";
import { QUEST, isDone, isOpen, progress } from "../game/questbook";
import { PAGES, currentPage } from "../game/questpages";
export { SPINE };

type St = "known" | "ready" | "open" | "locked";
const TECH: Record<string, Tech> = Object.fromEntries(TECHS.map((t) => [t.id, t]));
const MAIN = new Set(SPINE);
/** world units: an era column's width, the field's height, a square's size */
const EW = 120, H = 1000, TOP = 40, NW = 18, NH = 13;
const hash = (s: string) => [...s].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

/** every technology's place: its era's column, ordered so lines from what it needs run as flat as they can */
function layout() {
  const pos: Record<string, { x: number; y: number }> = {};
  const depth: Record<string, number> = {};
  const inner = (id: string): number => depth[id] ?? (depth[id] = Math.max(0, ...(TECH[id].requires ?? []).filter((r) => TECH[r]?.era === TECH[id].era).map((r) => 1 + inner(r))));
  for (let e = 0; e < ERAS.length; e++) {
    const ids = TECHS.filter((t) => t.era === e).map((t) => t.id);
    const bary = (id: string) => { const ys = (TECH[id].requires ?? []).map((r) => pos[r]?.y).filter((y): y is number => y != null); return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : H / 2 + ((hash(id) % 200) - 100); };
    // shallow first, so a technology's own-era needs are placed before it; then sort the column by where its needs are
    ids.sort((a, b) => inner(a) - inner(b));
    const tmp: Record<string, number> = {};
    // the main line runs as a calm diagonal, low on the left and climbing to the right, like the concept's thread
    const spineAt = (id: string) => SPINE.indexOf(id), NS = Math.max(1, SPINE.length - 1);
    for (const id of ids) { tmp[id] = spineAt(id) >= 0 ? H * (0.8 - 0.5 * (spineAt(id) / NS)) : bary(id); pos[id] = { x: 0, y: tmp[id] }; }
    ids.sort((a, b) => tmp[a] - tmp[b] || a.localeCompare(b));
    const n = ids.length, k = n > 40 ? 3 : 2;
    const mains = ids.filter((id) => spineAt(id) >= 0).sort((a, b) => spineAt(a) - spineAt(b));
    ids.forEach((id, i) => {
      const h = hash(id), sub = i % k, m = mains.indexOf(id);
      const xs = m >= 0 ? e * EW + 24 + ((m + 0.5) / mains.length) * (EW - 48) : e * EW + 24 + (sub * (EW - 48)) / Math.max(1, k - 1) + ((h % 13) - 6);
      pos[id] = { x: xs, y: TOP + ((i + 0.5) / n) * (H - TOP - 10) + (((h >> 5) % 7) - 3) };
    });
    // v0.329: a short column (Classic) keeps each tech near its needs and the main line's diagonal, instead of
    // stretching two or three squares from the top of the page to the bottom
    if (n <= 8) {
      let last = -Infinity;
      for (const id of ids) { const y = Math.max(TOP + 10, Math.min(H - 10, tmp[id]), last + 46); pos[id].y = y; last = y; }
    }
  }
  return pos;
}
const POS = layout();

export class TechTree {
  /** open the quest book at a quest */
  onQuest: (id: string) => void = () => {};
  private sel: string | null = null;
  private hover: string | null = null;
  private filter: "reach" | "all" | "nodone" = "all";
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cam = { x: (ERAS.length * EW) / 2, y: H / 2, z: 1 };
  private fitted = false;
  private st: Record<string, St> = {};
  private key = "";
  constructor(root: HTMLElement, private game: Game, private colony?: () => Colony) {
    root.innerHTML = `<div class="ax-col">
        <section class="ax-panel ax-grow"><header><b>Research</b><span class="ax-tab">Main line</span></header><div id="ttresearch" class="ax-body"></div></section>
        <section class="ax-panel"><header><b>Filters</b><span class="ax-tab">Eras</span></header><div id="ttfilters" class="ax-body"></div>
          <div class="ax-btns"><button type="button" data-f="reach">Show reachable</button><button type="button" data-f="all" class="on">Show all</button><button type="button" data-f="nodone">Hide done</button></div></section>
      </div>
      <div class="ax-stage"><canvas id="ttcv" aria-label="Tech atlas"></canvas><div class="ax-tip" id="tttip" hidden></div>
        <div class="ax-find"><input id="ttq" type="search" placeholder="Find a technology" aria-label="Find a technology" list="ttnames"><datalist id="ttnames">${TECHS.map((t) => `<option value="${esc(t.name)}">`).join("")}</datalist></div>
        <div class="ax-foot">${TECHS.length} technologies · drag to move, wheel to zoom</div></div>
      <div class="ax-col"><section class="ax-panel ax-grow tt-detail" id="ttdetail"></section>
        <section class="ax-panel"><header><b>Quest atlas</b><span class="ax-tab" id="ttqtab"></span></header><div class="ax-body" id="ttquests"></div></section></div>`;
    this.cv = root.querySelector("#ttcv") as HTMLCanvasElement;
    this.ctx = this.cv.getContext("2d")!;
    root.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("button");
      if (!el) return;
      if (el.dataset.tech) { this.select(el.dataset.tech, true); }
      if (el.dataset.quest) this.onQuest(el.dataset.quest);
      if (el.dataset.research) { this.game.research(el.dataset.research); this.key = ""; this.refresh(); }
      if (el.dataset.f) { this.filter = el.dataset.f as typeof this.filter; root.querySelectorAll<HTMLElement>("[data-f]").forEach((b) => b.classList.toggle("on", b === el)); this.draw(); }
      if (el.dataset.era) { const e = Number(el.dataset.era); this.cam.x = e * EW + EW / 2; this.cam.z = Math.max(this.cam.z, 1.6); this.draw(); }
    });
    const q = root.querySelector<HTMLInputElement>("#ttq")!;
    q.addEventListener("input", () => {
      const v = q.value.trim().toLowerCase(); if (v.length < 2) return;
      const t = TECHS.find((x) => x.name.toLowerCase() === v) ?? TECHS.find((x) => x.name.toLowerCase().startsWith(v)) ?? TECHS.find((x) => x.name.toLowerCase().includes(v));
      if (t) this.select(t.id, true);
    });
    q.addEventListener("keydown", (e) => e.stopPropagation());
    let drag: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
    this.cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: false }; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener("pointermove", (e) => {
      if (!drag) { const h = this.hit(e.offsetX, e.offsetY); if (h !== this.hover) { this.hover = h; this.draw(); } this.cv.style.cursor = h ? "pointer" : "grab"; return; }
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true;
      this.cam.x = drag.cx - (e.clientX - drag.x) / this.cam.z; this.cam.y = drag.cy - (e.clientY - drag.y) / this.cam.z;
      this.draw();
    });
    this.cv.addEventListener("pointerup", (e) => { if (drag && !drag.moved) { const id = this.hit(e.offsetX, e.offsetY); if (id) this.select(id, false); } drag = null; });
    this.cv.addEventListener("pointerleave", () => { if (this.hover) { this.hover = null; this.draw(); } });
    this.cv.addEventListener("wheel", (e) => {
      e.preventDefault();
      const w = this.toWorld(e.offsetX, e.offsetY), f = Math.exp(-e.deltaY * 0.0015);
      this.cam.z = Math.max(this.minZ() * 0.9, Math.min(5, this.cam.z * f));
      this.cam.x = w.x - (e.offsetX - this.cv.clientWidth / 2) / this.cam.z; this.cam.y = w.y - (e.offsetY - this.cv.clientHeight / 2) / this.cam.z;
      this.draw();
    }, { passive: false });
    new ResizeObserver(() => { if (!this.fitted) this.fit(); this.draw(); }).observe(this.cv);
  }

  private minZ() { const W = this.cv.clientWidth || 900, Hh = this.cv.clientHeight || 700; return Math.min((W - 30) / (ERAS.length * EW), (Hh - 20) / H); }
  /** the whole atlas in view */
  private fit() { if (!this.cv.clientWidth) return; this.fitted = true; this.cam.z = this.minZ(); this.cam.x = (ERAS.length * EW) / 2; this.cam.y = H / 2; }
  private toWorld(sx: number, sy: number) { return { x: this.cam.x + (sx - this.cv.clientWidth / 2) / this.cam.z, y: this.cam.y + (sy - this.cv.clientHeight / 2) / this.cam.z }; }
  private toScreen(x: number, y: number) { return { x: (x - this.cam.x) * this.cam.z + this.cv.clientWidth / 2, y: (y - this.cam.y) * this.cam.z + this.cv.clientHeight / 2 }; }
  private hit(sx: number, sy: number) {
    const p = this.toWorld(sx, sy), r = Math.max(NW / 2 + 3, 9 / this.cam.z);
    let best: string | null = null, bd = Infinity;
    for (const t of TECHS) { const q = POS[t.id], d = Math.hypot(q.x - p.x, q.y - p.y); if (d < r && d < bd) { bd = d; best = t.id; } }
    return best;
  }
  private select(id: string, center: boolean) {
    this.sel = id; this.key = "";
    if (center) { const p = POS[id]; this.cam.x = p.x; this.cam.y = p.y; this.cam.z = Math.max(this.cam.z, 1.8); }
    this.refresh(); this.draw();
  }
  /** everything still to learn on the way to a tech */
  private chainOf(id: string | null) {
    const out = new Set<string>(), g = this.game;
    const walk = (x: string) => { for (const r of TECH[x]?.requires ?? []) if (!g.has(r) && !out.has(r)) { out.add(r); walk(r); } };
    if (id) walk(id);
    return out;
  }
  focus(id?: string) {
    const g = this.game;
    const sp = SPINE.find((t) => !g.has(t));
    const next = id ?? sp ?? TECHS.find((t) => g.techAvailable(t.id))?.id;
    if (!this.fitted) this.fit();
    if (next) this.sel = next;
    this.key = ""; this.refresh(); this.draw();
  }

  /** how much of a technology's cost is in store, on average over what it costs */
  private pct(id: string) { const r = this.game.s.r as Record<string, number>, c = Object.entries(TECH[id].cost); return c.length ? Math.round((c.reduce((a, [k, v]) => a + Math.min(1, (r[k] ?? 0) / v), 0) / c.length) * 100) : 100; }
  private state(id: string): St { const g = this.game; return g.has(id) ? "known" : g.techAvailable(id) ? (g.canAfford(TECH[id].cost) ? "ready" : "open") : "locked"; }

  draw() {
    const cv = this.cv, dpr = devicePixelRatio || 1, W = cv.clientWidth, Hh = cv.clientHeight;
    if (!W || !Hh) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
    const x = this.ctx, z = this.cam.z, g = this.game;
    if (!Object.keys(this.st).length) for (const t of TECHS) this.st[t.id] = this.state(t.id);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.fillStyle = "#0a0c12"; x.fillRect(0, 0, W, Hh);
    // squared paper
    x.strokeStyle = "rgba(120,140,190,.05)"; x.lineWidth = 1; x.beginPath();
    const step = 40 * z, ox = ((-this.cam.x * z + W / 2) % step + step) % step, oy = ((-this.cam.y * z + Hh / 2) % step + step) % step;
    for (let i = ox; i < W; i += step) { x.moveTo(i, 0); x.lineTo(i, Hh); }
    for (let j = oy; j < Hh; j += step) { x.moveTo(0, j); x.lineTo(W, j); }
    x.stroke();
    x.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - this.cam.x * z), dpr * (Hh / 2 - this.cam.y * z));
    const chain = this.chainOf(this.sel);
    const dim = (id: string) => (this.filter === "reach" && this.st[id] === "locked" && !chain.has(id) && id !== this.sel) || (this.filter === "nodone" && this.st[id] === "known" && id !== this.sel);
    // era headers
    x.textAlign = "left"; x.textBaseline = "middle";
    for (let e = 0; e < ERAS.length; e++) {
      x.font = `700 ${Math.max(9, 11 / z)}px "IBM Plex Mono", monospace`; x.fillStyle = eraColor(e);
      x.fillText(ERAS[e].name.toUpperCase(), e * EW + 18, 14);
    }
    // curves from what each needs, in the colour of the era they lead into
    for (const pass of [0, 1]) {
      for (const t of TECHS) {
        const b = POS[t.id];
        for (const r of t.requires ?? []) {
          const a = POS[r]; if (!a) continue;
          const lit = this.st[t.id] === "known", on = (chain.has(r) || r === this.sel) && (chain.has(t.id) || t.id === this.sel);
          if ((pass === 1) !== on) continue;
          x.beginPath();
          const x1 = a.x + NW / 2, x2 = b.x - NW / 2, mx = (x1 + x2) / 2;
          x.moveTo(x1, a.y); x.bezierCurveTo(mx, a.y, mx, b.y, x2, b.y);
          // v0.304: long links across several eras fade back so each era reads as its own column of threads (as in the concept atlas)
          const near = this.sel === r || this.sel === t.id, far = Math.abs(b.x - a.x) > EW * 1.4 && !near;
          x.strokeStyle = on ? "#7fb6ff" : near ? hexA(eraColor(t.era), 0.7) : hexA(eraColor(t.era), (dim(t.id) ? 0.04 : lit ? 0.34 : 0.13) * (far ? 0.3 : 1));
          x.lineWidth = on ? 2 / Math.sqrt(z) : 1.1 / Math.sqrt(z); x.stroke();
        }
      }
    }
    // the main line: a faint orange thread all the way, bright and dotted as far as it is known and one step on
    const spine = SPINE.filter((id) => POS[id]);
    const firstOpen = spine.findIndex((id) => !g.has(id));
    const lastLit = firstOpen < 0 ? spine.length - 1 : firstOpen;
    x.lineJoin = "round"; x.lineCap = "round";
    x.beginPath(); spine.forEach((id, i) => { const p = POS[id]; if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); });
    x.strokeStyle = "rgba(240,160,60,.22)"; x.lineWidth = 2.2 / Math.sqrt(z); x.setLineDash([6 / z, 6 / z]); x.stroke(); x.setLineDash([]);
    x.beginPath(); spine.slice(0, lastLit + 1).forEach((id, i) => { const p = POS[id]; if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); });
    x.strokeStyle = "#f0a03c"; x.lineWidth = 3 / Math.sqrt(z); x.shadowColor = "#f0a03c"; x.shadowBlur = 8; x.stroke(); x.shadowBlur = 0;
    // the squares
    for (const t of TECHS) {
      const p = POS[t.id], s = this.st[t.id], ec = eraColor(t.era), sel = this.sel === t.id, hov = this.hover === t.id;
      const w = NW * (sel || hov ? 1.25 : 1), h = NH * (sel || hov ? 1.25 : 1);
      x.globalAlpha = dim(t.id) ? 0.15 : 1;
      x.beginPath(); x.roundRect(p.x - w / 2, p.y - h / 2, w, h, 3.5);
      if (s === "known") { x.fillStyle = ec; x.fill(); x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(p.x - w / 2 + 2, p.y - h / 2 + 1.5, w - 4, 1.5); }
      else {
        x.fillStyle = s === "locked" ? "#0f121b" : hexA(ec, 0.16); x.fill();
        if (s === "ready") { x.shadowColor = ec; x.shadowBlur = 10; }
        x.strokeStyle = s === "locked" ? hexA(ec, 0.45) : ec; x.lineWidth = s === "locked" ? 1.4 : 2; x.stroke(); x.shadowBlur = 0;
      }
      if (MAIN.has(t.id) && SPINE.indexOf(t.id) <= lastLit) { x.beginPath(); x.arc(p.x, p.y, 3.2, 0, 7); x.fillStyle = "#f0a03c"; x.fill(); }
      if (chain.has(t.id)) { x.beginPath(); x.roundRect(p.x - w / 2 - 3, p.y - h / 2 - 3, w + 6, h + 6, 5); x.strokeStyle = "#7fb6ff"; x.lineWidth = 1.5; x.stroke(); }
      if (sel) { x.beginPath(); x.roundRect(p.x - w / 2 - 4, p.y - h / 2 - 4, w + 8, h + 8, 6); x.strokeStyle = "#f0a03c"; x.lineWidth = 2.2; x.stroke(); }
      x.globalAlpha = 1;
    }
    // names, once close enough to read them, and always for the chosen one
    x.textAlign = "center"; x.textBaseline = "top"; x.lineJoin = "round";
    const fs = 10.5 / Math.min(1, z) / Math.max(1, z / 2.2);
    if (z >= 2.2) for (const t of TECHS) {
      if (t.id === this.sel || dim(t.id)) continue;
      const p = POS[t.id]; x.font = `500 ${fs}px "IBM Plex Sans", system-ui, sans-serif`;
      x.lineWidth = 3 * fs / 10.5; x.strokeStyle = "#0a0c12"; x.strokeText(t.name, p.x, p.y + NH / 2 + 2);
      x.fillStyle = this.st[t.id] === "locked" ? "#7d8396" : "#d8dae2"; x.fillText(t.name, p.x, p.y + NH / 2 + 2);
    }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the tooltip box beside the chosen (or hovered) technology, like the concept's
    const tip = document.getElementById("tttip")!, show = this.hover ?? this.sel;
    if (show) {
      const t = TECH[show], p = this.toScreen(POS[show].x, POS[show].y), s = this.st[show];
      const what = s === "known" ? `known · year ${Math.floor(g.s.techs[show]).toLocaleString("en-US")}` : s === "ready" ? "can research now" : s === "open" ? `${this.pct(show)}% gathered` : `${this.chainOf(show).size} to learn first`;
      tip.hidden = false; tip.style.setProperty("--ec", eraColor(t.era));
      tip.innerHTML = `<b>${esc(t.name)}</b><span>${esc(ERAS[t.era].name)} · ${what}${MAIN.has(show) ? " · main line" : ""}</span>`;
      tip.style.left = `${Math.min(W - 230, p.x + 16)}px`; tip.style.top = `${Math.max(4, p.y - 18)}px`;
    } else tip.hidden = true;
  }

  refresh() {
    const g = this.game;
    for (const t of TECHS) this.st[t.id] = this.state(t.id);
    const key = TECHS.map((t) => this.st[t.id][0]).join("") + this.sel;
    if (key === this.key) return;
    this.key = key;
    this.draw();
    // research: the main line's next steps, what can be learned now, and how far the line still runs
    const left = SPINE.filter((x) => !g.has(x));
    const ready = TECHS.filter((t) => this.st[t.id] === "ready"), open = TECHS.filter((t) => this.st[t.id] === "open");
    const all = new Set<string>(); for (const id of left) { all.add(id); for (const c of this.chainOf(id)) all.add(c); }
    const row = (t: Tech) => { const s = this.st[t.id], pc = s === "ready" ? 100 : this.pct(t.id); return `<button type="button" class="ax-row" data-tech="${t.id}" style="--ec:${eraColor(t.era)}"><span>${esc(t.name)}</span><i>${s === "ready" ? "ready" : s === "open" ? `${pc}%` : `needs ${this.chainOf(t.id).size} more`}</i>${s !== "locked" ? `<em class="ax-bar"><em style="width:${pc}%"></em></em>` : ""}</button>`; };
    const nk = TECHS.filter((t) => g.has(t.id)).length, npc = Math.round((nk / TECHS.length) * 100);
    const res = `<div class="ax-sec">Researched</div><div class="ax-row" style="cursor:default"><span>${nk.toLocaleString("en-US")} of ${TECHS.length.toLocaleString("en-US")} technologies</span><i>${npc}%</i><em class="ax-bar"><em style="width:${npc}%"></em></em></div><div class="ax-sec">Main line next</div>${left.slice(0, 4).map((id) => row(TECH[id])).join("") || `<p class="hint">The main line is complete.</p>`}
      <div class="ax-sec">Can research now</div>${[...ready, ...open].slice(0, 6).map(row).join("") || `<p class="hint">Nothing yet: gather for what's next.</p>`}
      <div class="ax-sec">Goal</div><div class="ax-goal"><span>${left.length ? esc(TECH[left[left.length - 1]].name) : "Done"}</span><i>path: ${all.size} techs</i></div>`;
    const re = document.getElementById("ttresearch")!; if (re.dataset.k !== res) { re.dataset.k = res; re.innerHTML = res; }
    const fl = ERAS.map((e, i) => { const ts = TECHS.filter((t) => t.era === i), k = ts.filter((t) => g.has(t.id)).length; return `<button type="button" class="ax-row" data-era="${i}" style="--ec:${eraColor(i)}"><span>${e.name}</span><i style="color:${eraColor(i)}">${k} / ${ts.length}</i></button>`; }).join("");
    const fe = document.getElementById("ttfilters")!; if (fe.dataset.k !== fl) { fe.dataset.k = fl; fe.innerHTML = fl; }
    this.detail();
    this.questAtlas();
  }
  /** v0.294: the chapter you are on, beside the tree, like the concept: its main line and how far through it you are */
  private questAtlas() {
    const el = document.getElementById("ttquests"), col = this.colony?.();
    if (!el || !col) return;
    const g = col.game, ctx = col.questCtx();
    const p = currentPage((id) => isDone(g, id), (q) => isOpen(g, q));
    const done = p.quests.filter((id) => isDone(g, id)).length, pc = Math.floor((done / Math.max(1, p.quests.length)) * 100);
    const steps = (p.line?.length ? p.line : p.quests).slice(0, 7);
    document.getElementById("ttqtab")!.textContent = `Chapter ${PAGES.indexOf(p) + 1}: ${p.title}`;
    const html = steps.map((id) => { const d = QUEST[id], ok = isDone(g, id), op = !ok && isOpen(g, d); return `<button type="button" class="ax-row" data-quest="${id}"><span>${esc(d.title)}</span><i class="${ok ? "ok" : ""}">${ok ? "✓" : op ? (progress(ctx, d) > 0 ? "in progress" : "open") : ""}</i></button>`; }).join("") + `<div class="ax-goal" style="margin-top:6px"><span>Chapter progress</span><i class="w">${pc}%</i></div><em class="ax-bar"><em style="width:${pc}%"></em></em>`;
    if (el.dataset.k !== html) { el.dataset.k = html; el.innerHTML = html; }
  }

  private detail() {
    const g = this.game, r = g.s.r, det = document.getElementById("ttdetail")!;
    const t = this.sel ? TECH[this.sel] : undefined;
    if (!t) { det.innerHTML = `<header><b>Tech</b></header><div class="ax-body"><p class="hint">Click a technology to see what it does.</p></div>`; return; }
    const st = this.st[t.id], chain = this.chainOf(t.id), ec = eraColor(t.era);
    const req = (t.requires ?? []).map((x) => `<li><button type="button" data-tech="${x}">${esc(TECH[x].name)}</button><i class="${g.has(x) ? "ok" : ""}">${g.has(x) ? "✓" : g.techAvailable(x) ? "can research" : "later"}</i></li>`).join("");
    const un = [
      ...JOBS.filter((j) => j.requires === t.id).map((j) => [j.name, "job"]),
      ...BUILDINGS.filter((b) => b.requires === t.id && b.max !== 0).map((b) => [b.name, "building"]),
      ...MISSIONS.filter((m) => m.requires === t.id).map((m) => [m.name, "mission"]),
    ];
    const leads = TECHS.filter((x) => x.requires?.includes(t.id));
    const at = SPINE.indexOf(t.id);
    det.style.setProperty("--ec", ec);
    det.innerHTML = `<header><b>Tech</b><span class="ax-tab">${esc(t.name)}</span></header><div class="ax-body">
      <div class="ax-meta"><span style="color:${ec}">${esc(ERAS[t.era].name)} era</span>${at >= 0 ? `<span class="ax-main">Main line · step ${at + 1} of ${SPINE.length}</span>` : ""}</div>
      <div class="ax-sec">What it is</div><p>${esc(t.description)}</p>
      ${req ? `<div class="ax-sec">Needs</div><ul class="ax-list">${req}</ul>` : ""}
      ${un.length || leads.length ? `<div class="ax-sec">Unlocks</div><ul class="ax-list">${un.map(([n, k]) => `<li><span>${esc(n)}</span><i class="link">${k}</i></li>`).join("")}${leads.slice(0, 8).map((x) => `<li><button type="button" data-tech="${x.id}">${esc(x.name)}</button><i class="link">leads to</i></li>`).join("")}${leads.length > 8 ? `<li><span></span><i class="link">with ${leads.length - 8} more</i></li>` : ""}</ul>` : ""}
      ${st === "known" ? `<div class="good">Discovered in year ${Math.floor(g.s.techs[t.id]).toLocaleString("en-US")}.</div>`
        : `<div class="ax-sec">Costs</div><div class="cost">${costHTML(r, t.cost)}</div>${st === "locked" ? `<p class="hint">${chain.size} ${chain.size === 1 ? "technology" : "technologies"} to learn first (ringed in blue).</p>` : `<button type="button" class="primary" data-research="${t.id}" ${st === "ready" ? "" : "disabled"}>Research</button>`}`}</div>`;
  }
}

/** a #rrggbb colour with an alpha */
function hexA(hex: string, a: number) {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
