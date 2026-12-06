// Panels that can be docked to the left or right edge, floated, moved, resized, collapsed and tabbed.
// The whole arrangement is a "layout" that is remembered, and can be saved under a name.
import { ui as uiSound } from "../audio/audio";
import { settings } from "../core/settings";

export type Dock = "left" | "right" | "float";
export interface PanelState { dock: Dock; x: number; y: number; w: number; h: number; open: boolean; collapsed: boolean; tab?: string; order: number; weight: number }
export interface Layout { panels: Record<string, PanelState>; dockW: { left: number; right: number } }

export interface PanelDef { id: string; title: string; tabs?: { id: string; label: string }[]; initial: Partial<PanelState>; minW?: number; minH?: number; closable?: boolean }

// v0.34 moved "What now" to the top left: a new key so everyone gets the new arrangement once
const KEY = "sts-layout-2", NAMED = "sts-layouts";
const scale = () => settings.uiScale;
/** when a dock is too short for all its panels, these fold first */
const FOLD_FIRST = ["log", "goals", "queue", "tracker", "sel", "minimap", "colony"];
const MIN_BODY = 110, HEAD = 34, GAP = 8;

export class Panel {
  el: HTMLElement;
  body: HTMLElement;
  head: HTMLElement;
  st: PanelState;
  onTab: (tab: string) => void = () => {};
  onOpen: () => void = () => {};
  constructor(public def: PanelDef, private mgr: PanelManager) {
    this.st = { dock: "float", x: 80, y: 120, w: 340, h: 420, open: true, collapsed: false, order: 0, weight: 1, ...def.initial };
    this.el = document.createElement("section");
    this.el.className = "win";
    this.el.dataset.panel = def.id;
    this.el.setAttribute("aria-label", def.title);
    this.el.innerHTML = `<header class="win-head"><span class="win-grip" aria-hidden="true">⋮⋮</span><h2 class="win-title">${def.title}</h2>
      ${def.tabs ? `<nav class="win-tabs" role="tablist">${def.tabs.map((t) => `<button type="button" role="tab" class="win-tab" data-tab="${t.id}">${t.label}<span class="badge" data-badge="${t.id}"></span></button>`).join("")}</nav>` : ""}
      <span class="win-btns"><button type="button" class="icon" data-act="collapse" data-tip="text:Collapse or expand">▁</button>${def.closable === false ? "" : `<button type="button" class="icon" data-act="close" data-tip="text:Close (reopen from the palette or the top bar)">✕</button>`}</span></header>
      <div class="win-body"></div><div class="win-resize" aria-hidden="true"></div>`;
    this.head = this.el.querySelector(".win-head")!;
    this.body = this.el.querySelector(".win-body")!;
    this.head.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("button");
      if (!b) return;
      if (b.dataset.act === "close") this.close();
      else if (b.dataset.act === "collapse" && this.el.classList.contains("autocol")) { this.mgr.prefer = this; uiSound("toggle"); this.mgr.apply(); }
      else if (b.dataset.act === "collapse") { this.st.collapsed = !this.st.collapsed; uiSound("toggle"); this.mgr.apply(); this.mgr.persist(); }
      else if (b.dataset.tab) this.setTab(b.dataset.tab);
    });
    this.head.addEventListener("dblclick", (e) => { if (!(e.target as HTMLElement).closest("button")) { this.st.collapsed = !this.st.collapsed; this.mgr.apply(); this.mgr.persist(); } });
    this.head.addEventListener("pointerdown", (e) => this.mgr.startDrag(this, e));
    this.el.querySelector(".win-resize")!.addEventListener("pointerdown", (e) => this.mgr.startResize(this, e as PointerEvent));
    this.el.addEventListener("pointerdown", () => this.mgr.raise(this));
  }
  get tab() { return this.st.tab ?? this.def.tabs?.[0]?.id ?? ""; }
  setTab(t: string) {
    this.st.tab = t;
    this.el.querySelectorAll<HTMLElement>(".win-tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
    uiSound("click");
    this.onTab(t);
    this.mgr.persist();
  }
  badge(tab: string, text: string) { const b = this.el.querySelector<HTMLElement>(`[data-badge="${tab}"]`); if (b) b.textContent = text; }
  open(tab?: string) {
    const was = this.st.open;
    this.st.open = true; this.st.collapsed = false;
    if (tab) this.setTab(tab);
    if (!was && this.st.dock === "float") this.mgr.place(this);
    if (this.st.dock !== "float") this.mgr.prefer = this;
    this.mgr.apply(); this.mgr.raise(this); this.mgr.persist();
    if (!was) { uiSound("open"); this.onOpen(); }
  }
  close() { this.st.open = false; uiSound("close"); this.mgr.apply(); this.mgr.persist(); }
  toggle(tab?: string) { if (this.st.open && !this.st.collapsed && (!tab || tab === this.tab)) this.close(); else this.open(tab); }
  get visible() { return this.st.open && !this.st.collapsed && !this.el.hidden; }
}

export class PanelManager {
  panels = new Map<string, Panel>();
  dockW = { left: 300, right: 350 };
  private z = 10;
  private defaults: Layout | null = null;
  /** hide every panel, for full-screen views */
  suppressed = false;
  /** the docked panel last opened or expanded: kept open when a short dock folds others */
  prefer: Panel | null = null;

  constructor(private left: HTMLElement, private right: HTMLElement, private floating: HTMLElement, private preview: HTMLElement) {
    for (const side of ["left", "right"] as const) {
      const grip = document.createElement("div");
      grip.className = "dock-grip";
      grip.addEventListener("pointerdown", (e) => this.resizeDock(side, e));
      (side === "left" ? left : right).appendChild(grip);
    }
  }

  add(def: PanelDef) {
    const p = new Panel(def, this);
    this.panels.set(def.id, p);
    return p;
  }

  get(id: string) { return this.panels.get(id)!; }

  /** Call once after all panels are added: remembers the defaults and loads the saved layout. */
  init() {
    this.defaults = this.snapshot();
    try { const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Layout | null; if (saved) this.restore(saved); } catch { /* ignore */ }
    for (const p of this.panels.values()) if (p.def.tabs) p.setTab(p.tab);
    this.apply();
  }

  snapshot(): Layout {
    const panels: Record<string, PanelState> = {};
    for (const [id, p] of this.panels) panels[id] = { ...p.st };
    return { panels, dockW: { ...this.dockW } };
  }
  restore(l: Layout) {
    for (const [id, st] of Object.entries(l.panels)) { const p = this.panels.get(id); if (p) Object.assign(p.st, st); }
    if (l.dockW) this.dockW = { ...this.dockW, ...l.dockW };
    this.apply();
  }
  persist() { try { localStorage.setItem(KEY, JSON.stringify(this.snapshot())); } catch { /* ignore */ } }
  reset() { if (this.defaults) { this.restore(structuredClone(this.defaults)); this.persist(); } }

  named(): Record<string, Layout> { try { return JSON.parse(localStorage.getItem(NAMED) ?? "{}"); } catch { return {}; } }
  saveNamed(name: string) { const all = this.named(); all[name] = this.snapshot(); try { localStorage.setItem(NAMED, JSON.stringify(all)); } catch { /* ignore */ } }
  loadNamed(name: string) { const l = this.named()[name]; if (l) { this.restore(l); this.persist(); return true; } return false; }
  deleteNamed(name: string) { const all = this.named(); delete all[name]; try { localStorage.setItem(NAMED, JSON.stringify(all)); } catch { /* ignore */ } }

  raise(p: Panel) { if (p.st.dock === "float") p.el.style.zIndex = String(++this.z); }

  /** Put every panel where its state says. */
  apply() {
    const docked = { left: [] as Panel[], right: [] as Panel[] };
    for (const p of this.panels.values()) {
      p.el.hidden = !p.st.open || this.suppressed;
      p.el.classList.toggle("collapsed", p.st.collapsed);
      p.el.classList.toggle("floating", p.st.dock === "float");
      if (p.st.dock === "float") {
        if (p.el.parentElement !== this.floating) this.floating.appendChild(p.el);
        const vw = innerWidth / scale(), vh = innerHeight / scale(), top = this.topY();
        // shown inside the screen whatever its size, without changing what was saved
        const w = Math.min(p.st.w, vw - 16), h = Math.min(p.st.h, vh - top - 10);
        const x = Math.max(4, Math.min(vw - w - 4, p.st.x)), y = Math.max(top, Math.min(vh - h - 6, p.st.y));
        Object.assign(p.el.style, { left: x + "px", top: y + "px", width: w + "px", height: p.st.collapsed ? "" : h + "px", flex: "" });
      } else if (p.st.open) docked[p.st.dock].push(p);
    }
    for (const side of ["left", "right"] as const) {
      const dockEl = side === "left" ? this.left : this.right;
      const list = docked[side].sort((a, b) => a.st.order - b.st.order);
      list.forEach((p, i) => {
        p.st.order = i;
        if (p.el.parentElement !== dockEl || dockEl.children[i + 1] !== p.el) dockEl.insertBefore(p.el, dockEl.children[i + 1] ?? null);
        Object.assign(p.el.style, { left: "", top: "", width: "", height: "", zIndex: "", flex: p.st.collapsed ? "0 0 auto" : `${p.st.weight} 1 0` });
      });
      dockEl.hidden = this.suppressed || !list.some((p) => !p.el.hidden);
      dockEl.style.width = this.dockWidth(side) + "px";
      this.fold(dockEl, list);
    }
    document.documentElement.style.setProperty("--dock-left", (this.left.hidden ? 0 : this.dockWidth("left") + 10) + "px");
    document.documentElement.style.setProperty("--dock-right", (this.right.hidden ? 0 : this.dockWidth("right") + 10) + "px");
  }
  /** a dock never takes more than its share of a small or zoomed screen, so the world stays visible */
  dockWidth(side: "left" | "right") {
    const vw = innerWidth / scale();
    return Math.round(Math.max(200, Math.min(this.dockW[side], (vw - 360) / 2)));
  }
  /** top of the free area, below the top bar, in interface pixels */
  topY() { const t = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top")) || 60; return t / scale(); }
  /** When a dock is too short for every open panel, fold the least needed ones (just for now, nothing is saved). */
  private fold(dockEl: HTMLElement, list: Panel[]) {
    for (const p of list) p.el.classList.remove("autocol");
    if (dockEl.hidden) return;
    const avail = dockEl.clientHeight;
    const need = () => list.reduce((a, p) => a + HEAD + GAP + (p.st.collapsed || p.el.classList.contains("autocol") ? 0 : MIN_BODY), 0);
    const order = [...list].sort((a, b) => FOLD_FIRST.indexOf(a.def.id) - FOLD_FIRST.indexOf(b.def.id));
    for (const p of order) {
      if (need() <= avail) break;
      if (p.st.collapsed || p === this.prefer) continue;
      p.el.classList.add("autocol");
      p.el.style.flex = "0 0 auto";
    }
  }
  /** Put a window that's just been opened in the clear space between the docks, stepping it down from any already there. */
  place(p: Panel) {
    const vw = innerWidth / scale(), vh = innerHeight / scale(), top = this.topY() + 6;
    const l = this.left.hidden ? 8 : this.dockWidth("left") + 24, r = vw - (this.right.hidden ? 8 : this.dockWidth("right") + 24);
    let x0 = l, x1 = r;
    if (x1 - x0 < Math.min(p.st.w, 420)) { x0 = 8; x1 = vw - 8; } // too narrow between the docks: use the whole screen
    const w = Math.min(p.st.w, x1 - x0), h = Math.min(p.st.h, vh - top - 80);
    const y0 = top + Math.max(0, (vh - top - 80 - h) / 3);
    const others = [...this.panels.values()].filter((o) => o !== p && o.st.open && o.st.dock === "float" && !o.el.hidden).map((o) => o.el.getBoundingClientRect()).map((r) => ({ x: r.left / scale(), y: r.top / scale(), w: r.width / scale(), h: r.height / scale() }));
    const overlap = (x: number, y: number) => others.reduce((a, o) => a + Math.max(0, Math.min(x + w, o.x + o.w) - Math.max(x, o.x)) * Math.max(0, Math.min(y + h, o.y + o.h) - Math.max(y, o.y)), 0);
    // the middle if it's clear, else beside what's already open, else stepped down from it
    const tries = [[x0 + (x1 - x0 - w) / 2, y0], [x1 - w, y0], [x0, y0], [vw - w - 8, y0], [8, y0]];
    let [x, y] = tries.reduce((best, t) => (overlap(t[0], t[1]) < overlap(best[0], best[1]) - 1 ? t : best));
    if (overlap(x, y) > w * h * 0.3) for (let i = 0; i < 8 && others.some((o) => Math.abs(o.x - x) < 30 && Math.abs(o.y - y) < 30); i++) { x += 28; y += 28; }
    Object.assign(p.st, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) });
  }

  startDrag(p: Panel, e: PointerEvent) {
    if ((e.target as HTMLElement).closest("button") || e.button !== 0) return;
    e.preventDefault();
    const s = scale();
    const r = p.el.getBoundingClientRect();
    const off = { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 6) return;
      if (!moved) {
        moved = true;
        if (p.st.dock !== "float") { p.st.dock = "float"; p.st.w = r.width / s; p.st.h = Math.max(220, r.height / s); }
        p.el.classList.add("dragging");
        this.raise(p);
      }
      p.st.x = ev.clientX / s - off.x; p.st.y = ev.clientY / s - off.y;
      const side = ev.clientX < 60 ? "left" : ev.clientX > innerWidth - 60 ? "right" : null;
      this.preview.hidden = !side;
      if (side) this.preview.className = `dock-preview ${side}`;
      this.apply();
    };
    const up = (ev: PointerEvent) => {
      removeEventListener("pointermove", move); removeEventListener("pointerup", up);
      p.el.classList.remove("dragging");
      this.preview.hidden = true;
      if (!moved) return;
      const side = ev.clientX < 60 ? "left" : ev.clientX > innerWidth - 60 ? "right" : null;
      if (side) {
        // drop position decides the order within the dock
        const others = [...this.panels.values()].filter((x) => x !== p && x.st.open && x.st.dock === side);
        const before = others.filter((x) => x.el.getBoundingClientRect().top + x.el.getBoundingClientRect().height / 2 < ev.clientY).length;
        others.sort((a, b) => a.st.order - b.st.order).forEach((x, i) => (x.st.order = i < before ? i : i + 1));
        p.st.dock = side; p.st.order = before;
        uiSound("toggle");
      }
      this.apply(); this.persist();
    };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
  }

  startResize(p: Panel, e: PointerEvent) {
    e.preventDefault(); e.stopPropagation();
    const s = scale(), start = { x: e.clientX, y: e.clientY, w: p.st.w, h: p.st.h, weight: p.st.weight };
    const r0 = p.el.getBoundingClientRect().height;
    const move = (ev: PointerEvent) => {
      if (p.st.dock === "float") {
        p.st.w = Math.max(p.def.minW ?? 240, start.w + (ev.clientX - start.x) / s);
        p.st.h = Math.max(p.def.minH ?? 160, start.h + (ev.clientY - start.y) / s);
      } else {
        // docked: change this panel's share of the column height
        p.st.weight = Math.max(0.2, Math.min(6, start.weight * Math.max(60, r0 + ev.clientY - start.y) / Math.max(60, r0)));
      }
      this.apply();
    };
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); this.persist(); };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
  }

  private resizeDock(side: "left" | "right", e: PointerEvent) {
    e.preventDefault();
    const s = scale(), x0 = e.clientX, w0 = this.dockW[side];
    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - x0) / s;
      this.dockW[side] = Math.max(240, Math.min(620, w0 + (side === "left" ? dx : -dx)));
      this.apply();
    };
    const up = () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); this.persist(); dispatchEvent(new Event("resize")); };
    addEventListener("pointermove", move); addEventListener("pointerup", up);
  }
}
