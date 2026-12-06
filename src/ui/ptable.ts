// The periodic table. Every element in its real place; the ones your people know are lit, the rest
// are dim until a mineral containing them is identified or your era reaches their discovery.
import { ELEMENTS, CATEGORY_NAME, type Element } from "../science/elements";
import type { Game } from "../game/game";
import { esc } from "../core/format";

/** Row and column (1-based) of an element in the standard 18-column layout, with the f-block below. */
export function cellOf(e: Element): [number, number] {
  if (e.category === "lanthanide" || (e.z >= 57 && e.z <= 71)) return [9, 3 + (e.z - 57)];
  if (e.category === "actinide" || (e.z >= 89 && e.z <= 103)) return [10, 3 + (e.z - 89)];
  return [e.period, e.group];
}

export class PeriodicTable {
  private key = "";
  private mode: "category" | "phase" | "discovery" = "category";
  constructor(private box: HTMLElement, private g: () => Game, private open: (key: string) => void) {
    box.innerHTML = `<div class="pt"><div class="pt-tools"><span class="seg"><button type="button" data-ptm="category" class="on">Type</button><button type="button" data-ptm="phase">State</button><button type="button" data-ptm="discovery">Discovered</button></span><span class="pt-count"></span></div><div class="pt-grid"></div><div class="pt-legend"></div></div>`;
    box.addEventListener("click", (e) => {
      const t = e.target as HTMLElement;
      const m = t.closest<HTMLElement>("[data-ptm]");
      if (m) { this.mode = m.dataset.ptm as typeof this.mode; box.querySelectorAll("[data-ptm]").forEach((b) => b.classList.toggle("on", b === m)); this.key = ""; this.refresh(); return; }
      const c = t.closest<HTMLElement>("[data-el]");
      if (c) this.open(`el:${c.dataset.el}`);
    });
  }
  refresh() {
    const g = this.g();
    const known = ELEMENTS.filter((e) => g.knows(`el:${e.symbol}`));
    const key = `${known.length}|${this.mode}`;
    if (key === this.key) return;
    this.key = key;
    this.box.querySelector(".pt-count")!.textContent = `${known.length} of ${ELEMENTS.length} known`;
    const cls = (e: Element) => this.mode === "category" ? `c-${e.category}` : this.mode === "phase" ? `p-${e.phase}` : `d-${e.discovered === 0 ? "ancient" : e.discovered < 1800 ? "early" : e.discovered < 1900 ? "c19" : e.discovered < 1950 ? "c20" : "modern"}`;
    this.box.querySelector(".pt-grid")!.innerHTML = ELEMENTS.map((e) => {
      const [r, c] = cellOf(e), k = g.knows(`el:${e.symbol}`);
      return `<button type="button" class="pt-cell ${cls(e)} ${k ? "" : "dim"}" style="grid-row:${r + (r >= 9 ? 1 : 0)};grid-column:${c}" data-el="${e.symbol}" data-tip="el:${e.symbol}"><small>${e.z}</small><b>${e.symbol}</b><span>${k ? esc(e.name) : "?"}</span></button>`;
    }).join("") + `<div class="pt-gap" style="grid-row:9;grid-column:1/19"></div>`;
    const legend = this.mode === "category" ? Object.entries(CATEGORY_NAME).map(([k, v]) => `<span class="c-${k}">${v}</span>`)
      : this.mode === "phase" ? [["solid", "Solid"], ["liquid", "Liquid"], ["gas", "Gas"], ["unknown", "Unknown"]].map(([k, v]) => `<span class="p-${k}">${v} at 25 °C</span>`)
      : [["ancient", "Ancient"], ["early", "Before 1800"], ["c19", "1800s"], ["c20", "1900–1949"], ["modern", "1950 on"]].map(([k, v]) => `<span class="d-${k}">${v}</span>`);
    this.box.querySelector(".pt-legend")!.innerHTML = legend.join("");
  }
}
