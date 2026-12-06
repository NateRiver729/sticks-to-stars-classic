// A table that stays fast with millions of rows: it sorts and filters an index array and only
// puts the rows on screen into the page. The math lives in pure functions so tests can check it.

export interface Column<R> {
  key: string;
  label: string;
  /** CSS grid width, like "1fr" or "90px" */
  width?: string;
  /** the value used for sorting and filtering */
  value: (r: R) => string | number;
  /** the cell's HTML; defaults to the value */
  html?: (r: R) => string;
  align?: "left" | "right";
}

/** Indices of rows matching every word of the filter, in sorted order. */
export function query<R>(rows: R[], cols: Column<R>[], filter: string, sortKey: string | null, dir: 1 | -1): Uint32Array {
  const words = filter.toLowerCase().split(/\s+/).filter(Boolean);
  let idx: Uint32Array;
  if (words.length) {
    const out: number[] = [];
    for (let i = 0; i < rows.length; i++) {
      let ok = true;
      for (const w of words) {
        let hit = false;
        for (const c of cols) if (String(c.value(rows[i])).toLowerCase().includes(w)) { hit = true; break; }
        if (!hit) { ok = false; break; }
      }
      if (ok) out.push(i);
    }
    idx = Uint32Array.from(out);
  } else {
    idx = new Uint32Array(rows.length);
    for (let i = 0; i < rows.length; i++) idx[i] = i;
  }
  const col = sortKey ? cols.find((c) => c.key === sortKey) : undefined;
  if (col) {
    // pull the sort values out once: much faster than calling value() inside the comparator
    const first = rows.length ? col.value(rows[idx[0] ?? 0]) : 0;
    if (typeof first === "number") {
      const v = new Float64Array(rows.length);
      for (const i of idx) v[i] = col.value(rows[i]) as number;
      idx.sort((a, b) => (v[a] - v[b]) * dir || a - b);
    } else {
      const v: string[] = new Array(rows.length);
      for (const i of idx) v[i] = String(col.value(rows[i])).toLowerCase();
      idx.sort((a, b) => (v[a] < v[b] ? -dir : v[a] > v[b] ? dir : a - b));
    }
  }
  return idx;
}

/** Which rows to draw for a scroll position, with a few spare above and below. */
export function windowRange(scrollTop: number, viewHeight: number, rowHeight: number, total: number, overscan = 6) {
  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const last = Math.min(total, Math.ceil((scrollTop + viewHeight) / rowHeight) + overscan);
  return { first, last };
}

/** The DOM side: header with sort buttons, a filter box and a scrolling body. */
export class VirtualTable<R> {
  el: HTMLElement;
  private body: HTMLElement;
  private spacer: HTMLElement;
  private rowsEl: HTMLElement;
  private input: HTMLInputElement;
  private countEl: HTMLElement;
  private idx: Uint32Array = new Uint32Array();
  private sortKey: string | null = null;
  private dir: 1 | -1 = 1;
  private lastKey = "";
  rowHeight = 26;
  onRowClick: (r: R) => void = () => {};
  rowClass: (r: R) => string = () => "";

  constructor(private cols: Column<R>[], private rows: R[], opts: { placeholder?: string; sort?: string } = {}) {
    this.sortKey = opts.sort ?? null;
    this.el = document.createElement("div");
    this.el.className = "vtable";
    const tpl = cols.map((c) => c.width ?? "1fr").join(" ");
    this.el.style.setProperty("--cols", tpl);
    this.el.innerHTML = `<div class="vt-tools"><input type="search" class="vt-filter" placeholder="${opts.placeholder ?? "Filter"}" aria-label="Filter rows"><span class="vt-count"></span></div>
      <div class="vt-head" role="row">${cols.map((c) => `<button type="button" class="vt-th ${c.align === "right" ? "r" : ""}" data-sort="${c.key}">${c.label}<i></i></button>`).join("")}</div>
      <div class="vt-body" tabindex="0"><div class="vt-spacer"></div><div class="vt-rows" role="rowgroup"></div></div>`;
    this.input = this.el.querySelector(".vt-filter")!;
    this.countEl = this.el.querySelector(".vt-count")!;
    this.body = this.el.querySelector(".vt-body")!;
    this.spacer = this.el.querySelector(".vt-spacer")!;
    this.rowsEl = this.el.querySelector(".vt-rows")!;
    this.input.addEventListener("input", () => this.requery());
    this.el.querySelector(".vt-head")!.addEventListener("click", (e) => {
      const k = (e.target as HTMLElement).closest<HTMLElement>("[data-sort]")?.dataset.sort;
      if (!k) return;
      if (this.sortKey === k) this.dir = this.dir === 1 ? -1 : 1; else { this.sortKey = k; this.dir = 1; }
      this.requery();
    });
    this.body.addEventListener("scroll", () => this.paint(true), { passive: true });
    this.rowsEl.addEventListener("click", (e) => {
      const i = (e.target as HTMLElement).closest<HTMLElement>("[data-i]")?.dataset.i;
      if (i != null) this.onRowClick(this.rows[Number(i)]);
    });
    this.requery();
  }

  setRows(rows: R[]) { this.rows = rows; this.requery(); }
  /** For live data: re-sort and re-filter, but only touch the page if visible cells changed. */
  setRowsIfChanged(rows: R[]) {
    this.rows = rows;
    this.idx = query(this.rows, this.cols, this.input.value, this.sortKey, this.dir);
    const c = `${this.idx.length.toLocaleString("en-US")} of ${this.rows.length.toLocaleString("en-US")}`;
    if (this.countEl.textContent !== c) this.countEl.textContent = c;
    this.spacer.style.height = this.idx.length * this.rowHeight + "px";
    this.paint(false);
  }

  requery() {
    this.idx = query(this.rows, this.cols, this.input.value, this.sortKey, this.dir);
    this.el.querySelectorAll<HTMLElement>(".vt-th").forEach((th) => { th.classList.toggle("on", th.dataset.sort === this.sortKey); th.querySelector("i")!.textContent = th.dataset.sort === this.sortKey ? (this.dir === 1 ? "▲" : "▼") : ""; });
    this.countEl.textContent = `${this.idx.length.toLocaleString("en-US")} of ${this.rows.length.toLocaleString("en-US")}`;
    this.spacer.style.height = this.idx.length * this.rowHeight + "px";
    this.paint(true);
  }

  /** Redraw visible rows. Pass force=false from a timer to only redraw when the cells changed. */
  paint(force = false) {
    const { first, last } = windowRange(this.body.scrollTop, this.body.clientHeight || 400, this.rowHeight, this.idx.length);
    let html = "";
    for (let k = first; k < last; k++) {
      const i = this.idx[k], r = this.rows[i];
      html += `<div class="vt-row ${this.rowClass(r)}" role="row" data-i="${i}" style="top:${k * this.rowHeight}px">${this.cols.map((c) => `<span class="${c.align === "right" ? "r" : ""}">${c.html ? c.html(r) : c.value(r)}</span>`).join("")}</div>`;
    }
    if (!force && html === this.lastKey) return;
    this.lastKey = html;
    this.rowsEl.innerHTML = html;
  }
}
