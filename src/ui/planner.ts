// The planner window: plan production, see the colony's flows as a chart, find bottlenecks,
// chart the statistics, and work through the atlas of goals.
import { esc, num } from "../core/format";
import { RESOURCES, ERAS } from "../data/resources";
import { BUILDING } from "../data/buildings";
import { JOB } from "../world/world";
import type { ResourceId } from "../data/types";
import { atlas, bottlenecks, flowGraph, plan, planTotals, type PlanNode } from "../game/planner";
import type { Colony } from "../world/colony";

const RES_NAME = Object.fromEntries(RESOURCES.map((r) => [r.id, r.name])) as Record<string, string>;
export type PlannerTab = "plan" | "flows" | "bottle" | "stats" | "atlas";

export class Planner {
  tab: PlannerTab = "plan";
  target: ResourceId = "bricks";
  perDay = 100;
  stat = "res:food";
  chapter = -1;
  private key = "";
  constructor(private body: HTMLElement, private c: () => Colony, private codex: (k: string) => void) {
    body.innerHTML = `<div class="planner"></div>`;
    body.addEventListener("input", (e) => {
      const t = e.target as HTMLInputElement | HTMLSelectElement;
      if (t.dataset.pl === "target") this.target = t.value as ResourceId;
      if (t.dataset.pl === "rate") this.perDay = Math.max(0, Number(t.value) || 0);
      if (t.dataset.pl === "stat") this.stat = t.value;
      if (t.dataset.pl === "chapter") this.chapter = Number(t.value);
      this.key = ""; this.refresh();
    });
    body.addEventListener("click", (e) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>("[data-cx]");
      if (a) this.codex(a.dataset.cx!);
    });
  }
  show(tab: PlannerTab) { this.tab = tab; this.key = ""; this.refresh(); }
  /** open the planner on one resource */
  planFor(res: ResourceId) { this.target = res; this.tab = "plan"; this.key = ""; }
  private get el() { return this.body.querySelector(".planner") as HTMLElement; }

  refresh() {
    const col = this.c(), g = col.game, w = col.earth;
    const slow = Math.floor(g.s.t / 20);
    const key = `${this.tab}|${this.target}|${this.perDay}|${this.stat}|${this.chapter}|${g.techVersion}|${slow}`;
    if (key === this.key) return;
    // don't redraw under someone typing
    if (this.body.contains(document.activeElement) && (document.activeElement as HTMLElement).tagName === "INPUT" && this.key.split("|")[0] === this.tab) { this.key = key; this.patch(); return; }
    this.key = key;
    if (this.tab === "plan") this.el.innerHTML = this.planHTML(); else if (this.tab === "flows") this.el.innerHTML = this.flowsHTML(); else if (this.tab === "bottle") this.el.innerHTML = this.bottleHTML(); else if (this.tab === "stats") this.el.innerHTML = this.statsHTML(); else this.el.innerHTML = this.atlasHTML();
    void w;
  }
  /** redraw only the results, keeping the inputs as they are */
  private patch() {
    const out = this.el.querySelector(".pl-out");
    if (!out || this.tab !== "plan") return;
    out.innerHTML = this.planBody();
  }

  private planHTML() {
    const opts = RESOURCES.filter((r) => r.id !== "knowledge").map((r) => `<option value="${r.id}" ${r.id === this.target ? "selected" : ""}>${esc(r.name)}</option>`).join("");
    return `<div class="pl-form"><label>Make <input type="number" min="1" step="10" value="${this.perDay}" data-pl="rate" class="pl-num"> a day of <select data-pl="target">${opts}</select></label></div><div class="pl-out">${this.planBody()}</div>`;
  }
  private planBody() {
    const g = this.c().game;
    const root = plan(g, this.target, this.perDay);
    const tree = (n: PlanNode, d: number): string => {
      const job = n.job ? JOB[n.job] : undefined;
      const line = `<div class="pl-row" style="padding-left:${d * 16}px"><a data-cx="res:${n.res}">${esc(RES_NAME[n.res] ?? n.res)}</a> <b>${num(n.perDay)}/day</b>${job ? ` ← <a data-cx="job:${job.id}">${num(Math.ceil(n.workers * 10) / 10)} ${esc(job.name.toLowerCase())}${n.workers > 1 ? "s" : ""}</a>${n.building ? ` in ${n.buildings} <a data-cx="bld:${n.building}">${esc(BUILDING[n.building].name.toLowerCase())}${n.buildings > 1 ? "s" : ""}</a>` : ""}` : ` <span class="short">nothing makes this</span>`}${n.locked ? ` <span class="short">(needs research)</span>` : ""}</div>`;
      return line + n.inputs.map((c) => tree(c, d + 1)).join("");
    };
    const tot = planTotals(root);
    const people = Object.values(tot.workers).reduce((a, b) => a + b, 0);
    return `${tree(root, 0)}<h4>In all</h4><p>${num(Math.ceil(people))} ${Math.ceil(people) === 1 ? "person" : "people"}: ${Object.entries(tot.workers).sort((a, b) => b[1] - a[1]).map(([j, n]) => `${num(Math.ceil(n * 10) / 10)} ${esc(JOB[j]?.name.toLowerCase() ?? j)}`).join(", ")}.</p><p class="hint">Worked out from your techs today, with people working about half the day (sleep, meals and walking take the rest). Field jobs walk to the resource and back, so they get less done.</p>`;
  }

  private flowsHTML() {
    const w = this.c().earth;
    const { edges, col, count } = flowGraph(w);
    if (!edges.length) return `<p class="hint">Nobody is making anything yet. Give people jobs and the chart fills in.</p>`;
    const nodes = [...col.keys()];
    const cols = Math.max(...col.values()) + 1;
    const byCol: string[][] = Array.from({ length: cols }, () => []);
    for (const n of nodes) byCol[col.get(n)!].push(n);
    const W = 150, H = 26, pad = 10, width = cols * W + pad * 2, height = Math.max(...byCol.map((c) => c.length)) * H + pad * 2;
    const pos = new Map<string, { x: number; y: number }>();
    byCol.forEach((c, i) => c.forEach((n, j) => pos.set(n, { x: pad + i * W, y: pad + j * H })));
    const max = Math.max(...edges.map((e) => e.perDay));
    const lines = edges.map((e) => {
      const a = pos.get(e.from)!, b = pos.get(e.to)!;
      const x1 = a.x + 110, y1 = a.y + 9, x2 = b.x, y2 = b.y + 9, mx = (x1 + x2) / 2;
      return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" fill="none" stroke="${e.from.startsWith("res") ? "var(--fl-in, #c97a4a)" : "var(--fl-out, #6fae6a)"}" stroke-opacity="0.6" stroke-width="${(1 + 7 * Math.sqrt(e.perDay / max)).toFixed(1)}"><title>${num(e.perDay)} a day</title></path>`;
    }).join("");
    const labels = nodes.map((n) => {
      const p = pos.get(n)!, [k, id] = n.split(":");
      const text = k === "res" ? RES_NAME[id] ?? id : `${count[id]} ${JOB[id]?.name ?? id}`;
      return `<g><rect x="${p.x}" y="${p.y}" width="110" height="18" rx="4" class="${k === "res" ? "fl-res" : "fl-job"}"/><text x="${p.x + 6}" y="${p.y + 13}" class="fl-t">${esc(text.length > 17 ? text.slice(0, 16) + "…" : text)}</text></g>`;
    }).join("");
    return `<p class="hint">What your people are making right now. Raw materials on the left; each job sits to the right of what it uses. Line thickness is how much a day.</p><div class="fl-wrap"><svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" class="fl-svg">${lines}${labels}</svg></div>`;
  }

  private bottleHTML() {
    const list = bottlenecks(this.c().earth);
    if (!list.length) return `<p class="hint">Nothing is holding the colony back right now.</p>`;
    return `<div class="bn-list">${list.map((b) => `<div class="bn"><b>${esc(b.what)}</b><small>${esc(b.why)} <i>${esc(b.fix)}</i></small></div>`).join("")}</div>`;
  }

  private statsHTML() {
    const col = this.c(), h = col.history;
    const opts = [["people", "People"], ["health", "Earth's health"], ["pollution", "Pollution"], ["power", "Power, kW"], ...RESOURCES.map((r) => [`res:${r.id}`, r.name])].map(([k, n]) => `<option value="${k}" ${k === this.stat ? "selected" : ""}>${esc(n)}</option>`).join("");
    const data = h.series.get(this.stat) ?? [];
    let chart = `<p class="hint">Samples are taken once a game hour. Come back after a while.</p>`;
    if (data.length > 1) {
      const W = 520, H = 160, lo = Math.min(...data), hi = Math.max(...data), span = hi - lo || 1;
      const pts = data.map((v, i) => `${((i / (data.length - 1)) * W).toFixed(1)},${(H - ((v - lo) / span) * (H - 10) - 5).toFixed(1)}`).join(" ");
      const days = (h.t[h.t.length - 1] - h.t[0]) / 1440;
      chart = `<svg viewBox="0 0 ${W} ${H}" class="st-svg" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/></svg><div class="row-between hint"><span>${days.toFixed(1)} days ago</span><span>low ${num(lo)} · high ${num(hi)} · now ${num(data[data.length - 1])}</span><span>now</span></div>`;
    }
    return `<div class="pl-form"><label>Chart <select data-pl="stat">${opts}</select></label></div>${chart}`;
  }

  private atlasHTML() {
    const g = this.c().game, q = atlas(g);
    const done = q.filter((x) => x.done).length;
    const chapters = [...new Set(q.map((x) => x.chapter))];
    const sel = `<select data-pl="chapter"><option value="-1" ${this.chapter < 0 ? "selected" : ""}>Next goals</option>${chapters.map((c) => `<option value="${c}" ${c === this.chapter ? "selected" : ""}>Chapter ${c + 1}: ${esc(ERAS[c]?.name ?? "")} (${q.filter((x) => x.chapter === c && x.done).length}/${q.filter((x) => x.chapter === c).length})</option>`).join("")}</select>`;
    const show = this.chapter < 0 ? q.filter((x) => !x.done).slice(0, 30) : q.filter((x) => x.chapter === this.chapter);
    return `<div class="pl-form"><label>${sel}</label><span class="tag">${done} of ${q.length} done</span></div><div class="at-list">${show.map((x) => `<div class="at ${x.done ? "done" : ""}"><span>${x.done ? "✔" : "○"}</span><span>${esc(x.text)}${!x.done && x.progress !== undefined && x.progress > 0 ? `<i class="gbar"><i style="width:${(x.progress * 100).toFixed(0)}%"></i></i>` : ""}</span></div>`).join("")}</div>`;
  }
}
