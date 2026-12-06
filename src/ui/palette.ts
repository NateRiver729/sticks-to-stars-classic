// The command palette (Ctrl+K): type to jump to any building, person, resource, tech, screen or command.
import { ui as uiSound } from "../audio/audio";
import { esc } from "../core/format";
import { fuzzy } from "../core/fuzzy";

export interface PaletteItem { label: string; group: string; hint?: string; keys?: string; run: () => void }

export class Palette {
  private el: HTMLElement;
  private input: HTMLInputElement;
  private list: HTMLElement;
  private items: PaletteItem[] = [];
  private shown: PaletteItem[] = [];
  private sel = 0;
  private recent: string[] = [];

  constructor(root: HTMLElement, private provide: () => PaletteItem[]) {
    this.el = document.createElement("div");
    this.el.className = "palette-wrap";
    this.el.hidden = true;
    this.el.innerHTML = `<div class="palette-box" role="dialog" aria-label="Command palette"><input type="text" class="palette-input" placeholder="Search buildings, people, resources, techs, screens and commands…" aria-label="Search" spellcheck="false"><div class="palette-list" role="listbox"></div><div class="palette-foot"><span>↑↓ choose</span><span>Enter run</span><span>Esc close</span></div></div>`;
    root.appendChild(this.el);
    this.input = this.el.querySelector("input")!;
    this.list = this.el.querySelector(".palette-list")!;
    try { this.recent = JSON.parse(localStorage.getItem("sts-palette-recent") ?? "[]"); } catch { /* ignore */ }
    this.input.addEventListener("input", () => { this.sel = 0; this.filter(); });
    this.input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); this.move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); this.move(-1); }
      else if (e.key === "Enter") { e.preventDefault(); this.run(this.shown[this.sel]); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this.close(); }
      else if (e.key === "Tab") e.preventDefault();
    });
    this.el.addEventListener("pointerdown", (e) => { if (e.target === this.el) this.close(); });
    this.list.addEventListener("click", (e) => {
      const i = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")?.dataset.i;
      if (i != null) this.run(this.shown[Number(i)]);
    });
    this.list.addEventListener("pointermove", (e) => {
      const i = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")?.dataset.i;
      if (i != null && Number(i) !== this.sel) { this.sel = Number(i); this.paint(); }
    });
  }

  get isOpen() { return !this.el.hidden; }

  open(prefill = "") {
    this.items = this.provide();
    this.el.hidden = false;
    this.input.value = prefill;
    this.sel = 0;
    this.filter();
    uiSound("open");
    requestAnimationFrame(() => { this.el.classList.add("in"); this.input.focus(); });
  }
  close() { this.el.classList.remove("in"); this.el.hidden = true; uiSound("close"); }

  private filter() {
    const q = this.input.value.trim();
    if (!q) {
      const rec = this.recent.map((l) => this.items.find((x) => x.label === l)).filter(Boolean) as PaletteItem[];
      this.shown = [...rec.map((r) => ({ ...r, group: "Recent" })), ...this.items.filter((x) => x.group === "Commands" || x.group === "Screens")].slice(0, 60);
    } else {
      this.shown = this.items.map((it) => ({ it, s: Math.max(fuzzy(q, it.label), fuzzy(q, it.group + " " + it.label) - 30) }))
        .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 60).map((x) => x.it);
    }
    this.paint();
  }

  private paint() {
    let last = "";
    this.list.innerHTML = this.shown.map((it, i) => {
      const head = it.group !== last ? `<div class="pg">${esc(it.group)}</div>` : "";
      last = it.group;
      return `${head}<button type="button" role="option" class="pi ${i === this.sel ? "on" : ""}" data-i="${i}" aria-selected="${i === this.sel}"><span class="pl">${esc(it.label)}</span>${it.hint ? `<span class="ph">${esc(it.hint)}</span>` : ""}${it.keys ? `<kbd>${esc(it.keys)}</kbd>` : ""}</button>`;
    }).join("") || `<div class="pg">Nothing matches</div>`;
    this.list.querySelector(".pi.on")?.scrollIntoView({ block: "nearest" });
  }

  private move(d: number) { if (!this.shown.length) return; this.sel = (this.sel + d + this.shown.length) % this.shown.length; uiSound("hover"); this.paint(); }

  private run(it?: PaletteItem) {
    if (!it) return;
    this.recent = [it.label, ...this.recent.filter((x) => x !== it.label)].slice(0, 6);
    try { localStorage.setItem("sts-palette-recent", JSON.stringify(this.recent)); } catch { /* ignore */ }
    this.close();
    uiSound("click");
    it.run();
  }
}
