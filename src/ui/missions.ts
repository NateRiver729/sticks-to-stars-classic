// Mission control: every flight in the air, with a live scene, telemetry, phases and a flight log.
// The colony keeps running while you watch.
import { BODY } from "../data/bodies";
import { MISSION, MISSIONS } from "../data/missions";
import type { MissionDef } from "../data/types";
import type { ActiveMission, Game } from "../game/game";
import { TOUR_DAYS, airSource, berths, scienceDay, useKg, type Station } from "../science/station";
import { altOf } from "../science/orbit";
import { DAY } from "../core/calendar";
import { daysToWindow, phaseError, windowPenalty } from "../science/transfer";
import { PARTS, PART } from "../data/parts";
import { craftCost, flightTime, problems, stats } from "../game/craft";
import { drawCraft } from "../render/craft";
import { drawRocket } from "../render/sprites";
import { drawWorld, drawRings } from "../render/planets";
import type { Colony } from "../world/colony";
import { costHTML } from "./hud";

interface Phase { name: string; until: number; note: string }

const KM_PER_AU = 149.6e6;
/** real-ish distance from Earth, km */
function distanceKm(def: MissionDef) {
  if (def.target === "earth") return def.crew ? 400 : 120;
  if (def.target === "moon") return 384_400;
  const b = BODY[def.target];
  const au = b.parent === "sun" ? b.orbit : BODY[b.parent!].orbit;
  return Math.abs(au - 1) * KM_PER_AU * 1.3;
}

function phases(def: MissionDef): Phase[] {
  if (def.target === "earth") return def.crew
    ? [{ name: "Liftoff", until: 0.08, note: "Engines at full thrust" }, { name: "Ascent", until: 0.2, note: "Max-Q, then staging" }, { name: "In orbit", until: 0.8, note: "Circling the Earth every 90 minutes" }, { name: "Re-entry", until: 0.93, note: "Heat shield at 1,600 °C" }, { name: "Splashdown", until: 1, note: "Parachutes out" }]
    : [{ name: "Liftoff", until: 0.15, note: "Solid motor burning" }, { name: "Coast to apogee", until: 0.55, note: "Instruments sampling" }, { name: "Descent", until: 0.9, note: "Falling back" }, { name: "Recovery", until: 1, note: "Payload under parachute" }];
  const lands = def.effect === "moonLanding" || def.effect === "moonCrew" || def.effect === "win" || def.id === "titan_probe" || def.id === "venus_probe";
  return [
    { name: "Liftoff", until: 0.05, note: "Clearing the tower" },
    { name: "Ascent to orbit", until: 0.13, note: "Staging and parking orbit" },
    { name: "Transfer burn", until: 0.2, note: `Leaving Earth for ${BODY[def.target].name}` },
    { name: "Coast", until: 0.82, note: "Long quiet cruise, small course corrections" },
    { name: "Approach", until: 0.9, note: "Braking burn into orbit" },
    { name: lands ? (def.target === "venus" ? "Entry" : "Landing") : "Science orbit", until: 1, note: lands ? "Powered descent to the surface" : "Mapping from orbit" },
  ];
}

const EVENTS = [
  "Course correction burn: {n} m/s.", "Star tracker re-aligned.", "Minor thruster leak isolated.", "Micrometeoroid pinged the hull. No damage.",
  "Solar panels at full output.", "Downlink switched to the high-gain antenna.", "Cabin pressure nominal.", "Radiation spike from a solar flare. Crew in the shelter for 2 hours.",
  "Guidance computer reboot. All good.", "Photos of Earth sent home.", "Fuel slosh damped.", "Heater fault on battery 2 fixed.",
];
const CREW_EVENTS = ["{c} reports everyone is well.", "{c} sends a message home.", "{c} fixes a stuck valve.", "{c} films the view out the window.", "{c} beats {d} at cards."];

function seeded(seed: number) { let s = Math.floor(seed * 1e9) || 1; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

/** The flight log: phase changes plus a few random happenings, each at a fixed fraction of the flight. */
function flightLog(m: ActiveMission, def: MissionDef) {
  const r = seeded(m.seed);
  const out: { at: number; text: string; kind?: string }[] = [{ at: 0, text: `T-0. ${def.name} lifts off${m.crew.length ? ` with ${m.crew.join(", ")}` : ""}.`, kind: "hi" }];
  let prev = 0;
  for (const p of phases(def)) { if (prev > 0) out.push({ at: prev, text: `${p.name}. ${p.note}.`, kind: "good" }); prev = p.until; }
  const n = 3 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const crew = m.crew.length && r() < 0.45;
    const t = (crew ? CREW_EVENTS : EVENTS)[Math.floor(r() * (crew ? CREW_EVENTS : EVENTS).length)];
    out.push({ at: 0.1 + r() * 0.8, text: t.replace("{n}", (0.4 + r() * 6).toFixed(1)).replace("{c}", m.crew[0] ?? "").replace("{d}", m.crew[1] ?? m.crew[0] ?? "") });
  }
  return out.sort((a, b) => a.at - b.at);
}

export class MissionsView {
  private ctx: CanvasRenderingContext2D;
  private sel: number | null = null;
  private listKey = "";
  private logKey = "";
  private builderKey = "";
  /** the craft being designed, if the hangar is open */
  builder: { id: string; design: string[] } | null = null;
  done: { name: string; text: string }[] = [];

  constructor(private canvas: HTMLCanvasElement, private colony: Colony) {
    this.ctx = canvas.getContext("2d")!;
    document.getElementById("view-missions")!.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest("button");
      if (!el) return;
      const d = el.dataset;
      if (d.flight) { this.sel = Number(d.flight); this.builder = null; this.listKey = ""; this.logKey = ""; }
      if (d.design) this.openBuilder(d.design);
      if (d.launch && this.colony.launch(d.launch)) this.launched();
      const b = this.builder;
      if (b) {
        if (d.add) b.design.splice(this.insertAt(b.design, d.add), 0, d.add);
        if (d.remove) b.design.splice(Number(d.remove), 1);
        if (d.up) { const i = Number(d.up); if (i > 0) [b.design[i - 1], b.design[i]] = [b.design[i], b.design[i - 1]]; }
        if (d.auto) b.design = [...this.colony.design(b.id)];
        if (d.closeb) this.builder = null;
        if (d.fly && this.colony.launch(b.id, b.design)) { this.builder = null; this.launched(); }
        this.builderKey = "";
      }
      this.refresh();
    });
  }

  openBuilder(id: string) {
    this.builder = { id, design: [...this.colony.design(id)] };
    this.builderKey = ""; this.listKey = "";
  }

  private launched() { this.sel = this.colony.game.s.missions.at(-1)!.uid; this.listKey = ""; this.logKey = ""; }

  /** New parts go in a sensible place: modules on top, tanks in the middle, engines and boosters at the bottom. */
  private insertAt(design: string[], id: string) {
    const order = { core: 0, module: 1, extra: 1, tank: 2, engine: 3, booster: 4 };
    const k = order[PART[id].kind];
    let i = 0;
    while (i < design.length && order[PART[design[i]].kind] <= k) i++;
    return i;
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.round(r.width * devicePixelRatio);
    this.canvas.height = Math.round(r.height * devicePixelRatio);
  }

  private current() {
    const ms = this.colony.game.s.missions;
    return ms.find((m) => m.uid === this.sel) ?? ms[0];
  }

  refresh() {
    const c = this.colony, g = c.game, cur = this.current();
    const avail = MISSIONS.filter((m) => g.has(m.requires) && !(m.once && (g.s.flown[m.id] || g.s.missions.some((x) => x.id === m.id))));
    const key = g.s.missions.map((m) => m.uid).join() + "|" + cur?.uid + "|" + avail.map((m) => c.blocker(m.id) ?? "go").join() + Object.values(g.s.flown).join() + this.builder?.id + "|" + Math.round(c.launchRisk() * 100) + "|" + g.techVersion + "|" + stationKey(g.s.station) + "|" + (g.s.boosters?.join() ?? "") + "|" + Math.floor(g.s.t / DAY);
    if (key !== this.listKey) {
      this.listKey = key;
      const flights = g.s.missions.map((m) => {
        const def = MISSION[m.id];
        return `<button type="button" class="flight ${m === cur ? "on" : ""}" data-flight="${m.uid}"><b>${def.name}</b><span class="tag">to ${BODY[def.target].name}${m.crew.length ? ` · ${m.crew.length} aboard` : ""}</span><span class="pbar"><i id="fp-${m.uid}"></i></span><span class="tag" id="fs-${m.uid}"></span></button>`;
      }).join("");
      const ready = avail.map((m) => {
        const why = c.blocker(m.id);
        const open = this.builder?.id === m.id;
        return `<div class="mcard ${open ? "on" : ""}"><div class="row-between"><b>${m.name}</b><span class="tag">${BODY[m.target].name} · ${m.crew ? `${m.crew} crew` : "uncrewed"}</span></div><div class="cost">${costHTML(g.s.r, c.totalCost(m.id))}</div>${g.has("reusable_boosters") ? `<div class="hint">${c.reuseReady ? `A recovered booster is ready (flown ${Math.max(...g.s.boosters!)} times): hardware at half price.` : "No recovered booster: this one flies new and tries to land."}</div>` : ""}${windowHTML(c, m.id)}<div class="hint">Chance it fails on the way up: ${Math.max(1, Math.round(c.launchRisk() * 100))}%${m.crew ? g.has("launch_escape") ? " (the escape tower saves the crew)" : " (with no escape tower the crew dies with it)" : ""}</div><div class="row-between"><span class="${why ? "short" : "good"}">${why ?? "Ready"}</span><span class="row-gap"><button type="button" data-design="${m.id}">Design craft</button><button type="button" class="primary" data-launch="${m.id}" ${why ? "disabled" : ""} title="Launch with the suggested craft">Launch</button></span></div></div>`;
      }).join("");
      const flown = Object.entries(g.s.flown).map(([id, n]) => `${MISSION[id].name}${n > 1 ? ` ×${n}` : ""}`).join(", ");
      document.getElementById("flightlist")!.innerHTML = `<h3>In flight</h3>${flights || `<div class="hint">Nothing in the air. Launch something below.</div>`}
        ${stationHTML(g)}
        <h3>Ready to fly</h3>${ready || `<div class="hint">Research rocketry to open the space program.</div>`}
        ${flown ? `<h3>Flown</h3><div class="hint">${flown}</div>` : ""}`;
    }
    for (const m of g.s.missions) {
      const def = MISSION[m.id], dur = m.duration ?? def.duration, k = Math.min(1, m.t / dur);
      const bar = document.getElementById("fp-" + m.uid); if (bar) bar.style.width = (k * 100).toFixed(1) + "%";
      const st = document.getElementById("fs-" + m.uid); if (st) st.textContent = `${phases(def).find((p) => k <= p.until)!.name} · ${Math.max(0, Math.ceil(dur - m.t))}s left`;
    }
    if (this.builder) this.renderBuilder(); else { this.builderKey = ""; this.renderDetail(cur); }
  }

  /** The hangar: add and remove parts, see whether the craft can do the job, then launch it. */
  private renderBuilder() {
    const b = this.builder!, c = this.colony, g = c.game, def = MISSION[b.id];
    const st = stats(b.design), bad = problems(b.design, c.flown(b.id));
    const total = c.totalCost(b.id, b.design);
    const why = c.blocker(b.id, b.design);
    const key = b.design.join() + "|" + (why ?? "") + g.canAfford(total);
    if (key === this.builderKey) return;
    this.builderKey = key;
    const avail = PARTS.filter((p) => g.has(p.requires));
    const counts: Record<string, number> = {};
    for (const id of b.design) counts[id] = (counts[id] ?? 0) + 1;
    const meter = (label: string, v: number, need: number, fmt: (x: number) => string) => {
      const ok = v >= need;
      return `<div class="meter"><span>${label}</span><span class="mbar"><i style="width:${Math.min(100, (v / Math.max(need, 0.01)) * 60).toFixed(0)}%" class="${ok ? "ok" : ""}"></i><b style="left:60%"></b></span><span class="${ok ? "good" : "short"}">${fmt(v)} / ${fmt(need)}</span></div>`;
    };
    document.getElementById("flightinfo")!.innerHTML = `<div class="row-between"><h2>Hangar: ${def.name}</h2><span class="row-gap"><button type="button" data-auto="1" title="Replace with the cheapest craft that works">Suggest a craft</button><button type="button" data-closeb="1">Close</button></span></div>
      <div class="hangar">
        <div><h3>Parts</h3><div class="palette">${avail.map((p) => `<button type="button" data-add="${p.id}" title="${p.description}"><span class="sw" style="background:${p.color}"></span><b>${p.name}</b><small>${p.mass} t${p.fuel && !p.solid ? ` · ${p.fuel} t fuel` : ""}${p.thrust ? ` · ${p.thrust} t thrust` : ""}${p.seats ? ` · ${p.seats} seats` : ""}</small></button>`).join("")}</div></div>
        <div><h3>Your craft, top to bottom</h3><div class="stack">${b.design.map((id, i) => `<div class="srow"><span class="sw" style="background:${PART[id].color}"></span><span>${PART[id].name}</span><button type="button" data-up="${i}" aria-label="Move up" ${i ? "" : "disabled"}>▲</button><button type="button" data-remove="${i}" aria-label="Remove">✕</button></div>`).join("") || `<div class="hint">Empty. Add a probe core or a capsule first.</div>`}</div></div>
        <div><h3>Can it fly?</h3>
          ${meter("Range", st.dv, def.needs.dv, (x) => x.toFixed(1) + " km/s")}
          ${meter("Liftoff", st.twr, 1.2, (x) => x.toFixed(2) + "×")}
          ${def.crew ? meter("Seats", st.seats, def.crew, (x) => String(x)) : ""}
          <div class="checks">${bad.length ? bad.map((x) => `<div class="short">✕ ${x}</div>`).join("") : `<div class="good">✓ This craft can fly the mission</div>`}</div>
          <div class="facts"><span>Mass</span><b>${st.mass.toFixed(1)} t</b><span>Flight time</span><b>${flightTime(b.design, def)} s</b><span>Science</span><b>${st.science ? `+${st.science * 30}% knowledge` : "none"}</b></div>
          <div class="cost">${costHTML(g.s.r, total)}</div>
          <div class="hint">Craft: ${Object.entries(craftCost(b.design)).map(([k, v]) => `${v} ${k}`).join(", ")}${Object.keys(def.cost).length ? ` · supplies: ${Object.entries(def.cost).map(([k, v]) => `${v} ${k}`).join(", ")}` : ""}</div>
          <button type="button" class="primary" data-fly="1" ${why ? "disabled" : ""}>${why && why !== "Not enough materials" && !bad.length ? why : why === "Not enough materials" ? "Not enough materials" : bad.length ? "Fix the craft first" : "Launch"}</button>
        </div>
      </div>`;
  }

  private renderDetail(m: ActiveMission | undefined) {
    const box = document.getElementById("flightinfo")!;
    if (!m) {
      box.innerHTML = this.done.length ? `<h3>Recent</h3>${this.done.slice(-5).reverse().map((d) => `<div class="good">${d.name}: ${d.text}</div>`).join("")}` : `<div class="hint">When a rocket is in the air you can follow it here, step by step, while the colony keeps working.</div>`;
      this.logKey = "";
      return;
    }
    const def = MISSION[m.id], dur = m.duration ?? def.duration, k = Math.min(1, m.t / dur), ph = phases(def), cur = ph.find((p) => k <= p.until)!;
    const tel = telemetry(def, k, m.t);
    const log = flightLog(m, def).filter((e) => e.at <= k);
    const logKey = m.uid + ":" + log.length;
    if (logKey !== this.logKey) {
      this.logKey = logKey;
      box.innerHTML = `<div class="row-between"><h2>${def.name}</h2><span class="tag">to ${BODY[def.target].name}</span></div>
        <div class="phases">${ph.map((p, i) => `<span class="${k > p.until ? "past" : p === cur ? "now" : ""}" style="flex:${(p.until - (i ? ph[i - 1].until : 0)).toFixed(3)}">${p.name}</span>`).join("")}</div>
        <div class="tele" id="tele"></div>
        ${m.crew.length ? `<div class="crew">${m.crew.map((n, i) => `<span><b>${n}</b> <i id="hr-${i}"></i></span>`).join("")}</div>` : ""}
        <div class="flog">${log.slice().reverse().map((e) => `<div class="${e.kind ?? ""}"><span>T+${fmtT((e.at * dur))}</span> ${e.text}</div>`).join("")}</div>`;
    }
    document.getElementById("tele")!.innerHTML = [
      ["Mission time", `T+${fmtT(m.t)}`], ["Arrives in", `${Math.max(0, Math.ceil(dur - m.t))} s`],
      ["Phase", cur.name], ["Speed", `${tel.v.toFixed(2)} km/s`],
      [def.target === "earth" ? "Altitude" : "From Earth", `${fmtKm(tel.d)}`], ["Fuel", `${tel.fuel.toFixed(0)}%`],
      ["Signal delay", tel.delay < 1 ? `${(tel.delay * 1000).toFixed(0)} ms` : tel.delay < 120 ? `${tel.delay.toFixed(1)} s` : `${(tel.delay / 60).toFixed(1)} min`], ["Craft", `${(m.craft ?? []).length} parts, ${stats(m.craft ?? []).mass.toFixed(0)} t`],
    ].map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join("");
    m.crew.forEach((_, i) => { const el = document.getElementById("hr-" + i); if (el) el.textContent = `♥ ${Math.round(68 + (k < 0.1 || cur.name.includes("Land") || cur.name === "Re-entry" ? 40 : 0) + Math.sin(m.t * 0.7 + i * 2) * 6)}`; });
  }

  /** The live picture of the selected flight. */
  draw(now: number) {
    const c = this.ctx, W = this.canvas.width, H = this.canvas.height, dpr = devicePixelRatio;
    const w = W / dpr, h = H / dpr, t = now / 1000;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.builder) { this.drawHangar(c, w, h, t); return; }
    const m = this.current();
    if (!m) { c.fillStyle = "#05060b"; c.fillRect(0, 0, w, h); stars(c, w, h, 0); c.fillStyle = "#9aa0b4"; c.font = "13px 'IBM Plex Sans'"; c.textAlign = "center"; c.fillText("No flights in the air", w / 2, h / 2); return; }
    const def = MISSION[m.id], k = Math.min(1, m.t / (m.duration ?? def.duration)), ph = phases(def);
    const iw = m.craft?.length ? Math.min(220, w * 0.26) + 10 : 0;
    c.save(); c.translate(iw, 0); c.beginPath(); c.rect(0, 0, w - iw, h); c.clip();
    this.drawScene(c, w - iw, h, t, m, def, k, ph);
    c.restore();
    this.drawInside(c, w, h, t, m, def, k, ph);
  }

  /** The craft standing in the hangar while you design it. */
  private drawHangar(c: CanvasRenderingContext2D, w: number, h: number, t: number) {
    const b = this.builder!;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1a1e29"); g.addColorStop(1, "#0d0f15");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(120,130,160,.12)"; c.lineWidth = 1;
    for (let x = 0; x < w; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = "#2a2f3c"; c.fillRect(0, h - 30, w, 30);
    c.fillStyle = "#e9a23b"; for (let x = 0; x < w; x += 60) c.fillRect(x, h - 30, 30, 4);
    const { unit } = drawCraft(c, b.design, w / 2, h - 34, h - 80, w * 0.7, { fuel: 1, crew: [], t });
    // gantry
    c.fillStyle = "#3b4150"; c.fillRect(w / 2 + Math.max(60, unit * 2.2), 30, 10, h - 60);
    c.fillStyle = "rgba(230,228,220,.7)"; c.font = "12px 'IBM Plex Mono', monospace"; c.textAlign = "left";
    const st = stats(b.design);
    c.fillText(`${st.mass.toFixed(1)} t · ${st.dv.toFixed(1)} km/s · ${st.twr.toFixed(2)}× thrust`, 14, 22);
  }

  /** A cutaway of the craft beside the flight picture: fuel draining, boosters gone, the crew inside. */
  private drawInside(c: CanvasRenderingContext2D, w: number, h: number, t: number, m: ActiveMission, def: MissionDef, k: number, ph: Phase[]) {
    if (!m.craft?.length) return;
    const pw = Math.min(220, w * 0.26), px = 10, py = 10, phh = h - 20;
    c.fillStyle = "rgba(14,16,24,.82)"; c.strokeStyle = "#333a50"; c.lineWidth = 1;
    c.beginPath(); c.roundRect(px, py, pw, phh, 8); c.fill(); c.stroke();
    c.fillStyle = "#9aa0b4"; c.font = "11px 'IBM Plex Sans', sans-serif"; c.textAlign = "left";
    c.fillText("Inside the craft", px + 10, py + 18);
    const tel = telemetry(def, k, m.t);
    const burning = k < ph[1].until || (def.target !== "earth" && ((k > ph[1].until && k < ph[2].until) || (k > ph[3].until && k < ph[4].until)));
    let top = py + 28;
    if (m.crew.length) {
      // close-up of the cabin: the crew floating at their stations
      const ch = Math.min(130, phh * 0.3), cx0 = px + 10, cw = pw - 20;
      c.fillStyle = "#151a28"; c.beginPath(); c.roundRect(cx0, top, cw, ch, 10); c.fill();
      c.strokeStyle = "#5c6270"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#222a3d"; for (let i = 0; i < 4; i++) c.fillRect(cx0 + 8 + i * (cw - 16) / 4, top + 8, (cw - 16) / 4 - 6, 10);
      c.fillStyle = Math.sin(t * 3) > 0 ? "#7cc98a" : "#e9a23b"; c.fillRect(cx0 + 12, top + 11, 4, 4);
      const n = m.crew.length;
      m.crew.forEach((name, i) => {
        const x = cx0 + cw * ((i + 0.5) / n), y = top + ch * 0.55 + Math.sin(t * 1.3 + i * 1.7) * 5;
        const r = Math.min(14, cw / n * 0.22);
        c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.7 + i) * 0.25);
        c.fillStyle = "#e9a23b"; c.beginPath(); c.roundRect(-r * 0.8, r * 0.7, r * 1.6, r * 1.8, 3); c.fill();
        c.strokeStyle = "#e9a23b"; c.lineWidth = r * 0.35; c.lineCap = "round";
        c.beginPath(); c.moveTo(-r * 0.7, r * 1.1); c.lineTo(-r * 1.4, r * 0.4 + Math.sin(t * 2 + i) * r * 0.4); c.moveTo(r * 0.7, r * 1.1); c.lineTo(r * 1.4, r * 1.6); c.stroke();
        c.fillStyle = "#eef0f5"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
        c.fillStyle = "#d9a83a"; c.beginPath(); c.ellipse(r * 0.15, 0, r * 0.62, r * 0.48, 0, 0, 7); c.fill();
        c.restore();
        c.fillStyle = "#e6e4dc"; c.font = "10px 'IBM Plex Sans', sans-serif"; c.textAlign = "center";
        c.fillText(name, x, top + ch - 8);
      });
      top += ch + 10;
    }
    drawCraft(c, m.craft, px + pw / 2, py + phh - 16, py + phh - 16 - top, pw - 30, { fuel: tel.fuel / 100, crew: m.crew, noBoosters: k > ph[0].until, thrust: burning ? 0.7 : 0, t });
  }

  private drawScene(c: CanvasRenderingContext2D, w: number, h: number, t: number, m: ActiveMission, def: MissionDef, k: number, ph: Phase[]) {
    const target = BODY[def.target];
    const ascentEnd = def.target === "earth" ? ph[1].until : ph[1].until;
    if (k < ascentEnd) {
      // launch: the ground falls away and the sky goes black
      const a = k / ascentEnd;
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, mix("#4f8fd0", "#05060b", Math.min(1, a * 1.6))); sky.addColorStop(1, mix("#a9d3f0", "#0b1020", Math.min(1, a * 1.3)));
      c.fillStyle = sky; c.fillRect(0, 0, w, h);
      if (a > 0.4) stars(c, w, h, (a - 0.4) * 1.6);
      const groundY = h * 0.82 + a * a * h * 1.4;
      c.fillStyle = "#5f8f4a"; c.fillRect(0, groundY, w, h);
      c.fillStyle = "#8d9099"; c.fillRect(w / 2 - 50, groundY - 6, 100, 8);
      c.fillStyle = "#59606e"; c.fillRect(w / 2 + 26, groundY - 90, 8, 86);
      const ry = Math.min(h * 0.55, groundY - 8 - a * a * h * 3) ;
      for (let i = 0; i < 14; i++) { const age = (t * 1.5 + i / 14) % 1; c.fillStyle = `rgba(230,230,235,${0.35 * (1 - age)})`; c.beginPath(); c.arc(w / 2 + Math.sin(i * 7) * age * 50, ry + 20 + age * 140, 8 + age * 30, 0, 7); c.fill(); }
      if (m.craft?.length) drawCraft(c, m.craft, w / 2 + Math.sin(t * 30) * 0.6, ry + 10, h * 0.35, w * 0.2, { fuel: 1, crew: [], thrust: 1, noBoosters: k > ph[0].until, t });
      else drawRocket(c, w / 2 + Math.sin(t * 30) * 0.6, ry, 2.2, 1, t);
      return;
    }
    c.fillStyle = "#04050a"; c.fillRect(0, 0, w, h);
    stars(c, w, h, 1);
    if (def.target === "earth") {
      // orbit or sub-orbital arc over the curve of the Earth
      const R = w * 1.4;
      const eg = c.createRadialGradient(w / 2, h + R * 0.75, R * 0.9, w / 2, h + R * 0.75, R * 1.02);
      eg.addColorStop(0, "#2f6fae"); eg.addColorStop(0.97, "#6fa8dc"); eg.addColorStop(1, "rgba(130,190,255,0)");
      c.fillStyle = eg; c.beginPath(); c.arc(w / 2, h + R * 0.75, R * 1.02, 0, 7); c.fill();
      c.fillStyle = "rgba(90,150,80,.55)"; for (let i = 0; i < 5; i++) { const x = ((i * 260 - t * 30) % (w + 300)) - 150; c.beginPath(); c.ellipse(x, h * 0.92, 90, 18, 0, 0, 7); c.fill(); }
      const reentry = ph[ph.length - 2].name === "Re-entry" && k > ph[ph.length - 3].until && k < ph[ph.length - 2].until;
      const y = h * (0.35 + (k > 0.8 ? (k - 0.8) * 2 : 0));
      c.save(); c.translate(w / 2, y); c.rotate(reentry ? 2.6 : 1.57);
      if (reentry) { c.fillStyle = `rgba(255,${120 + Math.sin(t * 30) * 40},60,.7)`; c.beginPath(); c.ellipse(0, -10, 14, 30, 0, 0, 7); c.fill(); }
      drawRocket(c, 0, 20, 1.2, reentry ? 0 : 0.2, t);
      c.restore();
      return;
    }
    // cruise: Earth falls behind on the left, the target grows on the right
    const cruise = Math.max(0, Math.min(1, (k - ph[2].until) / (ph[3].until - ph[2].until)));
    const ex = w * 0.12 - cruise * w * 0.1, er = Math.max(6, 60 * (1 - cruise * 0.9));
    drawWorld(c, "earth", "#6fa8dc", ex, h * 0.55, er, 0.4, Date.now() * 600);
    const arrive = Math.max(0, (k - ph[3].until) / (1 - ph[3].until));
    const tr = 8 + cruise * 40 + arrive * h * 0.5;
    const tx = w * 0.88 + arrive * w * 0.05, ty = h * 0.5 + arrive * h * 0.35;
    if (def.target === "titan") { const sat = BODY.saturn, sx = tx - tr * 3, sy = ty - tr * 1.5; drawRings(c, sx, sy, tr * 1.6, -0.3, false); drawWorld(c, "saturn", sat.color, sx, sy, tr * 1.6, Math.PI, Date.now() * 600); drawRings(c, sx, sy, tr * 1.6, -0.3, true); }
    if (target.rings) drawRings(c, tx, ty, tr, -0.3, false);
    drawWorld(c, def.target, target.color, tx, ty, tr, Math.PI, Date.now() * 600);
    if (target.rings) drawRings(c, tx, ty, tr, -0.3, true);
    // dotted path and the craft
    c.strokeStyle = "rgba(233,162,59,.4)"; c.setLineDash([5, 7]); c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(ex + er, h * 0.55); c.quadraticCurveTo(w / 2, h * 0.18, tx - tr, ty); c.stroke(); c.setLineDash([]);
    const p = arrive > 0 ? 1 : cruise;
    const sx = (1 - p) ** 2 * (ex + er) + 2 * (1 - p) * p * (w / 2) + p * p * (tx - tr - 30);
    const sy = (1 - p) ** 2 * (h * 0.55) + 2 * (1 - p) * p * (h * 0.18) + p * p * (ty - (arrive > 0 ? tr * 0.2 + 30 : 0));
    const burning = (k > ph[1].until && k < ph[2].until) || (k > ph[3].until && k < ph[4].until);
    const lands = ph[5].name !== "Science orbit";
    let x = sx, y = sy, ang = Math.atan2(h * 0.18 - sy, w / 2 - sx) + (p > 0.5 ? 0.6 : 0);
    if (arrive > 0) {
      if (lands && k > ph[4].until) { const d = (k - ph[4].until) / (1 - ph[4].until); x = tx - tr * 0.3; y = ty - tr - 60 * (1 - d); ang = Math.PI / 2; }
      else { const oa = t * 0.8; x = tx + Math.cos(oa) * (tr + 22); y = ty + Math.sin(oa) * (tr * 0.35 + 10); ang = oa + Math.PI; }
    }
    c.save(); c.translate(x, y); c.rotate(ang + Math.PI / 2);
    drawRocket(c, 0, 0, 0.8, burning || (lands && k > ph[4].until) ? 0.8 : 0, t);
    c.restore();
    c.fillStyle = "rgba(230,228,220,.7)"; c.font = "11px 'IBM Plex Sans'"; c.textAlign = "center";
    c.fillText("Earth", ex, h * 0.55 + er + 16); c.fillText(target.name, tx, Math.min(h - 6, ty + tr + 16));
  }
}

function telemetry(def: MissionDef, k: number, tsec: number) {
  const ph = phases(def), D = distanceKm(def);
  let v: number, d: number, fuel: number;
  if (def.target === "earth") {
    const up = ph[1].until;
    v = k < up ? 7.8 * (k / up) ** 1.5 : k < ph[ph.length - 2].until ? 7.8 : 7.8 * (1 - (k - ph[ph.length - 2].until) / (1 - ph[ph.length - 2].until));
    d = k < up ? D * (k / up) : k > 0.9 ? D * (1 - (k - 0.9) * 10) : D;
    fuel = k < up ? 100 - 85 * (k / up) : 15;
  } else {
    const [l, a, b, co, ap] = ph.map((p) => p.until);
    if (k < a) { v = 7.8 * (k / a) ** 1.4; d = 200 * (k / a); fuel = 100 - 55 * (k / a); }
    else if (k < b) { v = 7.8 + 3.4 * ((k - a) / (b - a)); d = 200 + 20000 * ((k - a) / (b - a)); fuel = 45 - 20 * ((k - a) / (b - a)); }
    else if (k < co) { const f = (k - b) / (co - b); v = 11.2 - 8 * Math.sqrt(f) + 0.02 * Math.sin(tsec); d = 20200 + (D - 20200) * (1 - (1 - f) ** 1.6) * 0.98; fuel = 25 - 2 * f; }
    else if (k < ap) { const f = (k - co) / (ap - co); v = 3.2 - 1.5 * f; d = D * (0.98 + 0.02 * f); fuel = 23 - 12 * f; }
    else { const f = (k - ap) / (1 - ap); v = 1.7 * (1 - f); d = D; fuel = 11 - 8 * f; }
    void l;
  }
  return { v: Math.max(0, v), d: Math.max(0, d), fuel: Math.max(0, fuel), delay: d / 299_792 };
}

/** v0.117: the transfer window for a mission to another planet, worked out once a game day */
const windowCache = new Map<string, { day: number; days: number }>();
function windowHTML(c: Colony, id: string) {
  const def = MISSION[id], extra = windowPenalty(def.target, c.env.skyMs);
  if (phaseError(def.target, c.env.skyMs) === null) return "";
  const day = Math.floor(c.game.s.t / DAY);
  let w = windowCache.get(def.target);
  if (!w || w.day !== day) { w = { day, days: daysToWindow(def.target, c.env.skyMs) }; windowCache.set(def.target, w); }
  return w.days === 0 ? `<div class="hint good">Transfer window to ${BODY[def.target].name} is open: ${def.needs.dv} km/s${extra >= 0.05 ? ` (+${extra.toFixed(1)})` : ""}.</div>` : `<div class="hint">Next window to ${BODY[def.target].name} in ${w.days} days. Leaving now needs ${extra.toFixed(1)} km/s more (${(def.needs.dv + extra).toFixed(1)} in all).</div>`;
}
/** v0.107: what the station has aboard, rounded so the list redraws only when it changes visibly */
function stationKey(st?: Station) { return st ? `${st.modules}.${st.crew.length}.${Math.round(st.kg / 50)}.${Math.round(st.life * 50)}` : "-"; }
function stationHTML(g: Game) {
  const st = g.s.station;
  if (!st) return g.s.stationsLost ? `<div class="hint">The last station came down. Fly a new core module to start again.</div>` : "";
  const use = st.crew.length * useKg(g.has), left = use ? st.kg / use : Infinity;
  const months = st.life * 12, alt = altOf(Math.max(0.01, st.life));
  const crew = st.crew.length ? st.crew.map((c) => `<div class="row-between"><span>${c.name}</span><span class="tag">day ${Math.floor((g.s.t - c.t) / DAY)} of ${TOUR_DAYS} · ${Math.round(g.s.dose?.[c.name] ?? 0)} mSv · bone −${(c.bone ?? 0).toFixed(1)}%</span></div>`).join("") : `<div class="hint">Nobody aboard.</div>`;
  return `<h3>Space station</h3><div class="mcard"><div class="row-between"><b>${st.modules} module${st.modules > 1 ? "s" : ""} at about ${alt} km</b><span class="tag">${st.crew.length} of ${berths(st.modules)} berths</span></div>
    ${crew}
    <div class="hint">Supplies: ${Math.round(st.kg).toLocaleString("en-US")} kg of water, food and air${use ? `, ${use.toFixed(1)} kg a day: <span class="${left < 30 ? "short" : ""}">${left < 1e4 ? `${Math.floor(left)} days left` : ""}</span>` : ""}. Science ${scienceDay(st).toFixed(0)} knowledge a day.</div>
    <div class="hint">Air: ${airSource(g.has)}.</div>
    <div class="hint">Orbit: <span class="${months < 2 ? "short" : ""}">about ${months < 24 ? `${Math.max(0, months).toFixed(1)} months` : `${(months / 12).toFixed(1)} years`}</span> before the air drags it down; each cargo ship boosts it back up.</div></div>`;
}
function fmtT(s: number) { const m = Math.floor(s / 60), x = Math.floor(s % 60); return `${m}:${x.toString().padStart(2, "0")}`; }
function fmtKm(km: number) { return km >= 1e6 ? `${(km / 1e6).toFixed(1)} million km` : `${Math.round(km).toLocaleString("en-US")} km`; }
function stars(c: CanvasRenderingContext2D, w: number, h: number, a: number) {
  for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${a * (0.2 + ((i * 53) % 10) / 14)})`; c.fillRect((i * 997) % w, (i * 389) % h, 1.3, 1.3); }
}
function mix(a: string, b: string, k: number) {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(",")})`;
}
