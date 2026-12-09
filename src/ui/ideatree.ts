// 2026-12-09 restart, plan item #10: the tech tree as it is now, the first era of ideas ("Fire and shelter") and the
// next era greyed out. Ideas are not bought: each one comes from doing something, shown as a bar. The open idea
// closest to coming glows as the recommended next step.
import type { Game } from "../game/game";
import type { Colony } from "../world/colony";
import { esc } from "../core/format";
import { ERA1_NAME, ERA2, ERA2_NAME, IDEA, IDEAS, ideaOpen, ideaProgress, nextIdea, type Idea } from "../world/ideas";
import { BUILDING } from "../data/buildings";
import { DAY } from "../core/calendar";

/** where each idea sits: columns by depth, rows within (0..2) */
const AT: Record<string, [number, number]> = { r_fire: [0, 1], r_leanto: [1, 0.45], r_embers: [1, 1.55], r_hut: [2, 0], r_bedding: [2, 0.9], r_torch: [2, 1.8] };
const OPENS: Record<string, string> = { r_fire: "campfire", r_leanto: "leanto", r_hut: "hut" };
const fmt = (n: number) => Math.floor(n).toLocaleString("en-US");

export class IdeaTree {
  onQuest: (id: string) => void = () => {};
  private sel: string | null = null;
  private key = "";
  constructor(root: HTMLElement, private game: Game, private colony?: () => Colony) {
    root.classList.add("ideas-view");
    root.innerHTML = `<div class="ax-col">
        <section class="ax-panel ax-grow"><header><b>Ideas</b><span class="ax-tab">Era 1</span></header><div id="itlist" class="ax-body"></div></section>
      </div>
      <div class="ax-stage it-stage" id="itstage"></div>
      <div class="ax-col"><section class="ax-panel ax-grow"><header><b id="itselname">Idea</b><span class="ax-tab" id="itseltab"></span></header><div id="itsel" class="ax-body"></div></section></div>`;
    root.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-idea]");
      if (el) { this.sel = el.dataset.idea!; this.key = ""; this.refresh(); }
    });
  }
  focus(id?: string) { this.sel = id || (nextIdea(this.game)?.id ?? this.sel ?? "r_fire"); this.key = ""; this.refresh(); }

  private state(i: Idea) { const g = this.game; return g.has(i.id) ? "had" : ideaOpen(g, i) ? "open" : "locked"; }
  private progressText(i: Idea) {
    const g = this.game, v = Math.min(i.goal, i.measure(g));
    return g.has(i.id) ? "Had" : !ideaOpen(g, i) ? `After ${i.needs.map((n) => IDEA[n].name).join(" and ")}` : i.goal > 1 ? `${fmt(v)} / ${fmt(i.goal)}` : "Not yet";
  }

  refresh() {
    const g = this.game, rec = nextIdea(g)?.id;
    const key = IDEAS.map((i) => `${i.id}:${this.state(i)}:${ideaProgress(g, i).toFixed(2)}`).join("|") + `|${this.sel}|${rec}`;
    if (key === this.key) return;
    this.key = key;
    const had = IDEAS.filter((i) => g.has(i.id)).length;
    // ---- the left list ----
    document.getElementById("itlist")!.innerHTML = `<p>Ideas come from doing. Nothing to spend: gather, light the fire, build, and each idea arrives on its own, opening what it names.</p>
      <div class="ax-meta"><span>${esc(ERA1_NAME)}</span><span class="ax-main">${had} of ${IDEAS.length}</span></div>
      ${IDEAS.map((i) => { const st = this.state(i), p = ideaProgress(g, i); return `<button type="button" class="ax-row it-row ${st}${i.id === rec ? " rec" : ""}" data-idea="${i.id}"><span>${i.icon} ${esc(i.name)}</span><i>${st === "had" ? "✓" : esc(this.progressText(i))}</i>${st === "had" ? "" : `<span class="ax-bar"><em style="width:${Math.round(p * 100)}%"></em></span>`}</button>`; }).join("")}
      <div class="ax-sec">Next era</div><p class="it-dim">${esc(ERA2_NAME)}: ${ERA2.map((x) => esc(x.name.toLowerCase())).join(", ")}. Comes with a later update.</p>`;
    // ---- the tree ----
    const CW = 190, RH = 120, X0 = 30, Y0 = 70, NW = 160, NH = 74;
    const pos = (id: string) => ({ x: X0 + AT[id][0] * CW, y: Y0 + AT[id][1] * RH });
    const lines = IDEAS.flatMap((i) => i.needs.map((n) => { const a = pos(n), b = pos(i.id), on = g.has(i.id); return `<path d="M${a.x + NW} ${a.y + NH / 2} C${a.x + NW + 30} ${a.y + NH / 2} ${b.x - 30} ${b.y + NH / 2} ${b.x} ${b.y + NH / 2}" class="${on ? "on" : g.has(n) ? "open" : ""}"/>`; })).join("");
    const nodes = IDEAS.map((i) => {
      const p = pos(i.id), st = this.state(i), pr = ideaProgress(g, i);
      return `<button type="button" class="it-node ${st}${i.id === rec ? " rec" : ""}${i.id === this.sel ? " sel" : ""}" data-idea="${i.id}" style="left:${p.x}px;top:${p.y}px;width:${NW}px;height:${NH}px">
        <span class="it-ic">${i.icon}</span><b>${esc(i.name)}</b><small>${st === "had" ? "Had" : esc(i.how)}</small>${st === "had" ? "" : `<i class="it-bar"><em style="width:${Math.round(pr * 100)}%"></em></i>`}${i.id === rec ? `<span class="it-rec">Next</span>` : ""}</button>`;
    }).join("");
    const nx = X0 + 3 * CW + 40;
    const era2 = ERA2.map((x, k) => `<div class="it-node ghost" style="left:${nx + 30}px;top:${Y0 - 20 + k * 66}px;width:${NW}px;height:56px"><span class="it-ic">${x.icon}</span><b>${esc(x.name)}</b><small>${esc(x.does)}</small></div>`).join("");
    const stage = document.getElementById("itstage")!, full = nx + NW + 70;
    stage.style.setProperty("--itk", String(Math.min(1.25, Math.max(0.5, (stage.clientWidth - 30) / full))));
    stage.innerHTML = `<div class="it-canvas" style="width:${full}px">
        <div class="it-era" style="left:${X0 - 20}px;width:${3 * CW}px"><span>Era 1</span><b>${esc(ERA1_NAME)}</b></div>
        <div class="it-era ghost" style="left:${nx}px;width:${NW + 70}px"><span>Era 2 · later</span><b>${esc(ERA2_NAME)}</b></div>
        <div class="it-divider" style="left:${nx - 14}px"></div>
        <svg class="it-lines" width="${nx + NW + 80}" height="420">${lines}<path d="M${X0 + 2 * CW + NW} ${Y0 + RH + NH / 2} L${nx + 30} ${Y0 + RH + NH / 2}" class="ghost"/></svg>
        ${nodes}${era2}</div>
      <div class="ax-foot">ideas come from doing · the glowing one is closest · era 2 comes with a later update</div>`;
    // ---- the chosen idea ----
    const s = IDEA[this.sel ?? ""] ?? IDEA[rec ?? "r_fire"] ?? IDEAS[0];
    const st = this.state(s), opens = OPENS[s.id] ? BUILDING[OPENS[s.id]]?.name : undefined, lead = IDEAS.filter((i) => i.needs.includes(s.id));
    document.getElementById("itselname")!.textContent = `${s.icon} ${s.name}`;
    document.getElementById("itseltab")!.textContent = st === "had" ? "Had" : st === "open" ? (s.id === rec ? "Next" : "Coming") : "Later";
    document.getElementById("itsel")!.innerHTML = `<p>${esc(s.does)}</p>
      <div class="ax-sec">How it comes</div>
      <div class="ax-goal"><span>${esc(s.how)}</span><i>${esc(this.progressText(s))}</i></div>${st === "had" ? "" : `<span class="ax-bar"><em style="width:${Math.round(ideaProgress(g, s) * 100)}%"></em></span>`}
      ${s.needs.length ? `<div class="ax-sec">After</div><ul class="ax-list">${s.needs.map((n) => `<li><button type="button" data-idea="${n}">${IDEA[n].icon} ${esc(IDEA[n].name)}</button><i class="${g.has(n) ? "ok" : ""}">${g.has(n) ? "had" : "not yet"}</i></li>`).join("")}</ul>` : ""}
      ${opens ? `<div class="ax-sec">Opens</div><p>The ${esc(opens.toLowerCase())}, on the build bar.</p>` : ""}
      ${lead.length ? `<div class="ax-sec">Leads to</div><ul class="ax-list">${lead.map((n) => `<li><button type="button" data-idea="${n.id}">${n.icon} ${esc(n.name)}</button><i class="${g.has(n.id) ? "ok" : ""}">${g.has(n.id) ? "had" : ""}</i></li>`).join("")}</ul>` : ""}
      ${st === "had" ? `<p class="it-dim">Had since day ${Math.floor((g.s.techs[s.id] ?? 0) / DAY) + 1}.</p>` : ""}`;
    void this.colony;
  }
}
