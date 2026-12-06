// The solar system at real scale and in real time. Every planet, dwarf planet, asteroid and comet sits where it
// really is on the current date (JPL elements, see data/ephemeris.ts), moons at their real distances and periods.
// One continuous zoom goes from the whole system (~100 AU) down to a single moon's orbit. The clock runs in
// real time by default, with warps from a minute to a year per second.
import { drawWorld, drawRings, drawFaintRing, warmMaps } from "../render/planets";
import { BODIES, BODY } from "../data/bodies";
import { knownBody } from "../game/sky";
import { MISSION, MISSIONS } from "../data/missions";
import type { Colony } from "../world/colony";
import { costHTML } from "./hud";
import { AU_KM, LIGHT_KM_S, RADIUS_KM, MOONS, helio, moonOffset, orbitPath, dist, type Vec } from "../data/ephemeris";
import { dpr, motionOK } from "../core/settings";
import { esc } from "../core/format";

const ZMIN = 1e-8, ZMAX = 2e-2; // px per km
const FIT: Record<string, number> = { inner: 1.8, belt: 6, outer: 32, all: 52 }; // AU from the Sun to the edge

function hash(s: string) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 10000) / 10000; }
export function fmtKm(km: number) {
  if (km >= 0.1 * AU_KM) return `${(km / AU_KM).toLocaleString("en-US", { maximumFractionDigits: km > 10 * AU_KM ? 1 : 2 })} AU`;
  if (km >= 1e6) return `${(km / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 })} million km`;
  return `${Math.round(km).toLocaleString("en-US")} km`;
}
export function fmtLight(km: number) {
  const s = km / LIGHT_KM_S;
  if (s < 60) return `${s.toFixed(s < 10 ? 2 : 1)} light-seconds`;
  if (s < 3600) return `${(s / 60).toFixed(1)} light-minutes`;
  return `${(s / 3600).toFixed(2)} light-hours`;
}

export class SolarView {
  private ctx: CanvasRenderingContext2D;
  /** camera centre in km (ecliptic x, y) and scale in px per km */
  private cam = { x: 0, y: 0, z: 3e-6 };
  private zoomGoal = 3e-6;
  private fitted = false;
  private zoomAnchor: { x: number; y: number } | null = null;
  /** the solar-system clock, UTC ms */
  date = Date.now();
  speed = 1;
  /** locked to the real clock until the player warps */
  live = true;
  private sel = "earth";
  private follow: string | null = null;
  private belt: { a: number; e: number; w: number; m0: number; s: number }[] = [];
  private stars: { x: number; y: number; b: number }[] = [];
  private screen: Record<string, { x: number; y: number; r: number }> = {};
  private pos: Record<string, Vec> = {};
  private orbits = new Map<string, { at: number; pts: Vec[] }>();
  private panelKey = "";
  private hover: string | null = null;
  trueSize = false; showOrbits = true; showLabels = true;
  onVisit: (surface: "earth" | "moon") => void = () => {};
  onOpenMission: () => void = () => {};
  onDesign: (missionId: string) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private panel: HTMLElement, private colony: Colony) {
    this.ctx = canvas.getContext("2d")!;
    warmMaps(BODIES.filter((b) => b.type !== "star").map((b) => ({ id: b.id, color: b.color })));
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    // main belt: Kirkwood gaps at 2.5 and 2.82 AU left a little thinner
    for (let i = 0; i < 1600; i++) {
      let a = 2.1 + rnd() * 1.2;
      if ((Math.abs(a - 2.5) < 0.03 || Math.abs(a - 2.82) < 0.02) && rnd() < 0.8) a += 0.06;
      this.belt.push({ a, e: rnd() * 0.15, w: rnd() * 6.283, m0: rnd() * 6.283, s: rnd() });
    }
    for (let i = 0; i < 420; i++) this.belt.push({ a: 5.2, e: 0.05 + rnd() * 0.1, w: (i % 2 ? 60 : -60) * Math.PI / 180 + (rnd() - 0.5) * 0.7, m0: -999, s: rnd() }); // Jupiter's Trojans
    for (let i = 0; i < 360; i++) this.stars.push({ x: rnd(), y: rnd(), b: rnd() });

    let down: { x: number; y: number; cx: number; cy: number; moved: boolean } | null = null;
    canvas.addEventListener("mousedown", (e) => { down = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: false }; });
    addEventListener("mousemove", (e) => {
      if (e.target === canvas) this.hover = this.pick(e.clientX, e.clientY);
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 4) { down.moved = true; this.follow = null; canvas.classList.add("dragging"); }
      if (down.moved) { this.cam.x = down.cx - dx / this.cam.z; this.cam.y = down.cy + dy / this.cam.z; }
    });
    addEventListener("mouseup", (e) => {
      if (!down) return;
      const moved = down.moved; down = null; canvas.classList.remove("dragging");
      if (moved || e.target !== canvas) return;
      const best = this.pick(e.clientX, e.clientY);
      if (best) this.select(best);
    });
    canvas.addEventListener("dblclick", (e) => { const b = this.pick(e.clientX, e.clientY); if (b) { this.select(b); this.focus(b); } });
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      this.zoomAnchor = this.follow ? null : { x: e.clientX - r.left, y: e.clientY - r.top };
      this.zoomGoal = clamp((this.zoomGoal || this.cam.z) * Math.exp(-e.deltaY * 0.002), ZMIN, ZMAX);
      if (!motionOK()) this.stepZoom(1);
    }, { passive: false });

    panel.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest("button");
      if (!el) return;
      const d = el.dataset;
      if (d.launch) { this.colony.launch(d.launch); this.panelKey = ""; }
      if (d.design) { this.onDesign(d.design); return; }
      if (d.visit) this.onVisit(d.visit as "earth" | "moon");
      if (d.focus) this.focus(this.sel);
      if (d.flights) this.onOpenMission();
      if (d.body) { this.select(d.body); this.focus(d.body); }
      this.refreshPanel(true);
    });
    const bar = canvas.parentElement!.querySelector(".solar-bar")!;
    bar.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("button");
      if (!el) return;
      if (el.dataset.spd) { this.speed = Number(el.dataset.spd); this.live = false; bar.querySelectorAll("[data-spd]").forEach((b) => b.classList.toggle("on", b === el)); }
      if (el.dataset.now) { this.date = Date.now(); this.speed = 1; this.live = true; bar.querySelectorAll("[data-spd]").forEach((b) => b.classList.toggle("on", (b as HTMLElement).dataset.spd === "1")); }
      if (el.dataset.fit) this.fit(FIT[el.dataset.fit]);
    });
    const tg = (id: string, f: (v: boolean) => void) => { const i = document.getElementById(id) as HTMLInputElement; i.addEventListener("change", () => f(i.checked)); };
    tg("truesize", (v) => (this.trueSize = v)); tg("showorbits", (v) => (this.showOrbits = v)); tg("showlabels", (v) => (this.showLabels = v));
  }

  /** Zoom so `au` from the Sun fits the shorter side of the screen. */
  fit(au: number) {
    const r = this.canvas.getBoundingClientRect();
    this.follow = "sun"; this.sel = this.sel || "sun";
    this.zoomGoal = clamp((Math.min(r.width - 380, r.height) / 2) / (au * AU_KM), ZMIN, ZMAX);
    this.zoomAnchor = null;
  }
  /** Zoom in on a body: a moon system for planets, the body itself for moons and small worlds. */
  focus(id: string) {
    const b = BODY[id], r = this.canvas.getBoundingClientRect();
    this.follow = id;
    const kids = BODIES.filter((x) => x.parent === id && MOONS[x.id] && this.knows(x.id));
    const span = id === "sun" ? 1.8 * AU_KM : kids.length ? Math.max(...kids.map((k) => MOONS[k.id].a)) * 1.3 : b.type === "moon" ? RADIUS_KM[id] * 12 : RADIUS_KM[id] * 40;
    this.zoomGoal = clamp((Math.min(r.width - 380, r.height) / 2) / span, ZMIN, ZMAX);
    this.zoomAnchor = null;
  }

  /** A big close-up of the selected world at the top of the side panel, lit from the Sun's real direction. */
  private drawGlobe() {
    const cv = this.panel.querySelector<HTMLCanvasElement>(".sp-globe");
    if (!cv || this.panel.hidden) return;
    const b = BODY[this.sel]; if (!b) return;
    const c = cv.getContext("2d")!, W = cv.width, p = this.pos[b.id];
    c.clearRect(0, 0, W, W);
    const light = b.type === "star" || !p ? 0 : Math.atan2(p.y, -p.x);
    const R = W * (b.rings ? 0.2 : 0.36), x = W / 2, y = W / 2;
    if (b.type === "star") { const g = c.createRadialGradient(x, y, R * 0.8, x, y, R * 1.6); g.addColorStop(0, "rgba(255,190,90,.55)"); g.addColorStop(1, "rgba(255,160,60,0)"); c.fillStyle = g; c.fillRect(0, 0, W, W); }
    if (b.rings) drawRings(c, x, y, R, -0.35, false, 0.4);
    drawWorld(c, b.id, b.color, x, y, R, light, this.date, { minRefreshMs: 50, slot: "panel" });
    if (b.rings) drawRings(c, x, y, R, -0.35, true, 0.4);
  }

  select(id: string) { this.sel = id; this.follow = id; this.panelKey = ""; this.refreshPanel(true); }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.round(r.width * dpr());
    this.canvas.height = Math.round(r.height * dpr());
  }

  /** horizontal screen centre: the middle of the part not covered by the side panel */
  private cx0() { const r = this.canvas.getBoundingClientRect(); const pw = this.panel.hidden ? 0 : this.panel.getBoundingClientRect().width + 20; return (r.width - pw) / 2; }

  private pick(cx: number, cy: number) {
    const r = this.canvas.getBoundingClientRect();
    const mx = cx - r.left, my = cy - r.top;
    let best: string | null = null, bd = Infinity;
    for (const [id, p] of Object.entries(this.screen)) { const d = Math.hypot(p.x - mx, p.y - my); if (d < Math.max(9, p.r + 4) && d < bd) { bd = d; best = id; } }
    return best;
  }

  /** Where everything is at the current date, km from the Sun. */
  private place() {
    const ms = this.date;
    this.pos = { sun: { x: 0, y: 0, z: 0 } };
    for (const b of BODIES) {
      if (b.parent === "sun") { const p = helio(b.id, ms); if (p) this.pos[b.id] = p; }
    }
    for (const b of BODIES) {
      if (b.type !== "moon" || !b.parent) continue;
      const p = this.pos[b.parent], o = moonOffset(b.id, ms);
      if (p && o) this.pos[b.id] = { x: p.x + o.x, y: p.y + o.y, z: p.z };
    }
  }
  /** only what has been found is on the map */
  knows(id: string) { return knownBody(this.colony.game, id); }
  positionOf(id: string) { this.place(); return this.pos[id]; }

  private stepZoom(k: number) {
    if (!this.zoomGoal) return;
    const r = this.canvas.getBoundingClientRect();
    const a = this.zoomAnchor;
    const c0 = this.cx0();
    const before = a ? { x: (a.x - c0) / this.cam.z + this.cam.x, y: -(a.y - r.height / 2) / this.cam.z + this.cam.y } : null;
    this.cam.z = Math.exp(Math.log(this.cam.z) + (Math.log(this.zoomGoal) - Math.log(this.cam.z)) * k);
    if (Math.abs(Math.log(this.cam.z / this.zoomGoal)) < 0.002) { this.cam.z = this.zoomGoal; }
    if (a && before) { this.cam.x = before.x - (a.x - c0) / this.cam.z; this.cam.y = before.y + (a.y - r.height / 2) / this.cam.z; }
  }

  draw(dt: number, now: number) {
    // the solar system keeps real time whatever the colony is doing
    if (this.live) this.date = Date.now(); else this.date += dt * 1000 * this.speed;
    this.place();
    this.drawGlobe();
    if (!this.fitted && this.canvas.getBoundingClientRect().width > 0) { this.fitted = true; this.fit(1.8); this.cam.z = this.zoomGoal; this.cam.x = this.cam.y = 0; }
    const c = this.ctx, W = this.canvas.width, H = this.canvas.height, d = W / Math.max(1, this.canvas.getBoundingClientRect().width) || 1;
    const k = motionOK() ? 1 - Math.exp(-dt * 8) : 1;
    this.stepZoom(k);
    if (this.follow && this.pos[this.follow]) { const p = this.pos[this.follow]; this.cam.x += (p.x - this.cam.x) * k; this.cam.y += (p.y - this.cam.y) * k; }
    const z = this.cam.z, w = W / d, h = H / d, cx0 = this.cx0();
    const S = (p: Vec) => ({ x: (p.x - this.cam.x) * z + cx0, y: -(p.y - this.cam.y) * z + h / 2 });
    c.setTransform(d, 0, 0, d, 0, 0);
    c.fillStyle = "#03040a"; c.fillRect(0, 0, w, h);
    // distant stars drift a little with the camera for depth
    const px = (this.cam.x * z * 0.00002) % w, py = (this.cam.y * z * 0.00002) % h;
    for (const st of this.stars) { c.fillStyle = `rgba(255,255,255,${0.12 + st.b * 0.55})`; const sx = ((st.x * w - px * st.b) % w + w) % w, sy = ((st.y * h + py * st.b) % h + h) % h; c.fillRect(sx, sy, st.b > 0.92 ? 1.6 : 1, st.b > 0.92 ? 1.6 : 1); }

    const sun = S(this.pos.sun);
    // orbits
    if (this.showOrbits) {
      c.lineWidth = 1;
      for (const b of BODIES) {
        if (!b.parent || !this.knows(b.id)) continue;
        const sel = b.id === this.sel;
        if (b.parent === "sun") {
          let o = this.orbits.get(b.id);
          if (!o || Math.abs(o.at - this.date) > 365.25 * 864e5 * 5) { o = { at: this.date, pts: orbitPath(b.id, this.date) }; this.orbits.set(b.id, o); }
          c.strokeStyle = sel ? "rgba(233,162,59,.7)" : b.type === "comet" ? "rgba(160,200,255,.22)" : b.type === "planet" ? "rgba(140,155,190,.3)" : "rgba(140,155,190,.18)";
          c.beginPath();
          o.pts.forEach((p, i) => { const q = S(p); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
          c.stroke();
        } else if (MOONS[b.id] && this.pos[b.parent]) {
          const R = MOONS[b.id].a * z;
          if (R < 6) continue;
          const pp = S(this.pos[b.parent]);
          c.strokeStyle = sel ? "rgba(233,162,59,.6)" : "rgba(140,155,190,.22)";
          c.beginPath(); c.arc(pp.x, pp.y, R, 0, 7); c.stroke();
        }
      }
    }

    // asteroid belt and Trojans, on real Kepler orbits
    const yrs = (this.date - Date.UTC(2000, 0, 1)) / (365.25 * 864e5);
    const jup = this.pos.jupiter, jAng = jup ? Math.atan2(jup.y, jup.x) : 0;
    for (const a of this.belt) {
      let x: number, y: number;
      if (a.m0 === -999) { const ang = jAng + a.w, R = a.a * AU_KM * (1 + (a.s - 0.5) * a.e); x = Math.cos(ang) * R; y = Math.sin(ang) * R; }
      else {
        const M = a.m0 + (2 * Math.PI * yrs) / Math.pow(a.a, 1.5);
        const R = a.a * (1 - a.e * Math.cos(M)) * AU_KM, ang = M + a.w + 2 * a.e * Math.sin(M);
        x = Math.cos(ang) * R; y = Math.sin(ang) * R;
      }
      const q = S({ x, y, z: 0 });
      if (q.x < 0 || q.y < 0 || q.x > w || q.y > h) continue;
      c.fillStyle = a.m0 === -999 ? `rgba(160,180,140,${0.2 + a.s * 0.3})` : `rgba(180,170,150,${0.2 + a.s * 0.35})`;
      c.fillRect(q.x, q.y, a.s > 0.85 ? 1.5 : 1, a.s > 0.85 ? 1.5 : 1);
    }

    // missions in flight: a transfer arc from Earth to the target
    const g = this.colony.game;
    g.s.missions.forEach((m, mi) => {
      const def = MISSION[m.id];
      const dur = m.duration ?? def.duration;
      const kk = Math.min(1, m.t / dur);
      const e = this.pos.earth, t = this.pos[def.target] ?? e;
      const A = S(e), B = S(t);
      let x: number, y: number;
      if (def.target === "earth") { const ang = now / 600 + m.seed * 6; const r = Math.max(10, RADIUS_KM.earth * 1.4 * z); x = A.x + Math.cos(ang) * r; y = A.y + Math.sin(ang) * r; }
      else {
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        const ox = mx - sun.x, oy = my - sun.y, ol = Math.hypot(ox, oy) || 1;
        const bow = Math.hypot(B.x - A.x, B.y - A.y) * 0.25;
        const cx = mx + (ox / ol) * bow, cy = my + (oy / ol) * bow;
        c.strokeStyle = "rgba(233,162,59,.4)"; c.setLineDash([4, 5]);
        c.beginPath(); c.moveTo(A.x, A.y); c.quadraticCurveTo(cx, cy, B.x, B.y); c.stroke(); c.setLineDash([]);
        x = (1 - kk) ** 2 * A.x + 2 * (1 - kk) * kk * cx + kk * kk * B.x;
        y = (1 - kk) ** 2 * A.y + 2 * (1 - kk) * kk * cy + kk * kk * B.y;
      }
      c.fillStyle = "#ffd27a"; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill();
      c.fillStyle = "rgba(255,210,122,.25)"; c.beginPath(); c.arc(x, y, 6 + Math.sin(now / 150) * 1.5, 0, 7); c.fill();
      c.font = "10px 'IBM Plex Mono', monospace"; c.fillStyle = "#e9a23b"; c.textAlign = "left"; c.fillText(def.name, x + 8, y - 6 - mi * 11);
    });

    // bodies: big ones last so they sit on top
    this.screen = {};
    const labels: { x: number; y: number; text: string; pri: number; sel: boolean }[] = [];
    const order = [...BODIES].sort((a, b) => (RADIUS_KM[a.id] ?? 0) - (RADIUS_KM[b.id] ?? 0));
    for (const b of order) {
      const p = this.pos[b.id];
      if (!p || !this.knows(b.id)) continue;
      const s = S(p);
      const real = (RADIUS_KM[b.id] ?? 1) * z;
      // in true-size mode tiny worlds stay tiny; otherwise everything gets a visible dot
      const minR = this.trueSize ? 0.6 : b.type === "star" ? 4 : b.type === "planet" ? 2.6 : b.type === "moon" ? 1.6 : 1.8;
      const r = Math.max(minR, real);
      if (b.type === "moon" && b.parent && this.pos[b.parent]) {
        const pp = S(this.pos[b.parent]);
        if (Math.hypot(pp.x - s.x, pp.y - s.y) < Math.max(3, (RADIUS_KM[b.parent] ?? 0) * z + 1.5)) continue; // hidden inside its planet's dot at this zoom
      }
      this.screen[b.id] = { x: s.x, y: s.y, r };
      if (s.x < -r - 60 || s.y < -r - 60 || s.x > w + r + 60 || s.y > h + r + 60) continue;
      if (b.type === "star") {
        const gr = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, r * 5 + 10);
        gr.addColorStop(0, "rgba(255,225,150,.95)"); gr.addColorStop(0.25, "rgba(255,185,90,.3)"); gr.addColorStop(1, "rgba(255,160,60,0)");
        c.fillStyle = gr; c.beginPath(); c.arc(s.x, s.y, r * 5 + 10, 0, 7); c.fill();
      }
      if (b.type === "comet") {
        const rAU = Math.hypot(p.x, p.y) / AU_KM;
        if (rAU < 5) {
          const dd = Math.hypot(s.x - sun.x, s.y - sun.y) || 1;
          const len = Math.min(220, (0.2 * AU_KM * z) / Math.max(0.3, rAU) + 8);
          const tx = s.x + ((s.x - sun.x) / dd) * len, ty = s.y + ((s.y - sun.y) / dd) * len;
          const tgr = c.createLinearGradient(s.x, s.y, tx, ty);
          tgr.addColorStop(0, "rgba(200,230,255,.65)"); tgr.addColorStop(1, "rgba(200,230,255,0)");
          c.strokeStyle = tgr; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(tx, ty); c.stroke();
        }
      }
      // lit from the Sun, with a night side
      const ang = Math.atan2(sun.y - s.y, sun.x - s.x);
      if (r > 3.5) {
        // a detailed, turning world
        if (b.rings) drawRings(c, s.x, s.y, r, -0.35, false);
        if (b.id === "jupiter") drawFaintRing(c, s.x, s.y, r, 1.8, -0.1, 0.12, "rgba(200,170,140,.18)");
        if (b.id === "uranus") drawFaintRing(c, s.x, s.y, r, 2.0, 1.3, 0.9, "rgba(190,220,230,.3)");
        if (b.id === "neptune") drawFaintRing(c, s.x, s.y, r, 2.4, -0.2, 0.3, "rgba(170,190,230,.18)");
        drawWorld(c, b.id, b.color, s.x, s.y, r, ang, this.date, { minRefreshMs: b.id === this.sel ? 40 : 120 });
        if (b.rings) drawRings(c, s.x, s.y, r, -0.35, true);
      } else {
        if (b.rings && r > 1.5) { c.strokeStyle = "rgba(220,200,150,.6)"; c.lineWidth = Math.max(1, r * 0.3); c.beginPath(); c.ellipse(s.x, s.y, r * 2.2, r * 0.75, -0.35, 0, 7); c.stroke(); }
        if (r > 1.2) {
          const gr = c.createRadialGradient(s.x + Math.cos(ang) * r * 0.45, s.y + Math.sin(ang) * r * 0.45, r * 0.05, s.x, s.y, r);
          gr.addColorStop(0, b.color); gr.addColorStop(1, b.type === "star" ? "#ffb347" : shade(b.color, 0.28));
          c.fillStyle = gr;
        } else c.fillStyle = b.color;
        c.beginPath(); c.arc(s.x, s.y, r, 0, 7); c.fill();
      }
      if (b.id === this.sel || b.id === this.hover) { c.strokeStyle = b.id === this.sel ? "#e9a23b" : "rgba(233,162,59,.5)"; c.lineWidth = 1.5; c.beginPath(); c.arc(s.x, s.y, r + 5 + (b.id === this.sel && motionOK() ? Math.sin(now / 300) * 1.2 : 0), 0, 7); c.stroke(); }
      if (this.showLabels || b.id === this.sel) {
        const parentGap = b.type === "moon" && b.parent ? MOONS[b.id].a * z : Infinity;
        const show = b.type === "star" || b.type === "planet" || b.id === this.sel || b.id === this.hover || (b.type === "moon" ? parentGap > 26 : b.type === "dwarf" || b.type === "comet" ? true : z * AU_KM > 120);
        if (show) labels.push({ x: s.x, y: s.y + r + 13, text: b.name, pri: b.id === this.sel ? 10 : b.type === "planet" || b.type === "star" ? 5 : b.type === "dwarf" ? 3 : 1, sel: b.id === this.sel });
      }
      if (b.id === "moon" && this.colony.moon) { c.fillStyle = "#7cc98a"; c.beginPath(); c.arc(s.x + r * 0.6 + 2, s.y - r * 0.6 - 2, 2.2, 0, 7); c.fill(); }
      if (b.id === "earth") { const sats = g.s.builds.satellite ?? 0; for (let i = 0; i < sats; i++) { const a2 = now / 900 + i * 2.1; c.fillStyle = "#cfd3dc"; c.fillRect(s.x + Math.cos(a2) * (r + 4) - 1, s.y + Math.sin(a2) * (r + 4) - 1, 2, 2); } }
    }
    // labels that don't pile on top of each other
    labels.sort((a, b) => b.pri - a.pri);
    const placed: { x: number; y: number; w: number }[] = [];
    c.textAlign = "center";
    for (const L of labels) {
      c.font = `${L.pri >= 5 ? 600 : 400} 11px 'IBM Plex Sans', sans-serif`;
      const tw = c.measureText(L.text).width;
      if (placed.some((p) => Math.abs(p.x - L.x) < (p.w + tw) / 2 + 4 && Math.abs(p.y - L.y) < 13)) continue;
      placed.push({ x: L.x, y: L.y, w: tw });
      c.fillStyle = "rgba(3,4,10,.65)"; c.fillText(L.text, L.x + 1, L.y + 1);
      c.fillStyle = L.sel ? "#e9a23b" : "rgba(230,228,220,.85)"; c.fillText(L.text, L.x, L.y);
    }

    // date, live tag and scale bar
    const dt0 = new Date(this.date);
    const el = document.getElementById("solardate");
    if (el) el.textContent = dt0.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: this.speed <= 60 ? "2-digit" : undefined });
    const live = document.getElementById("solarlive");
    if (live) { const isLive = this.live; live.textContent = isLive ? "● LIVE" : this.speed === 0 ? "PAUSED" : this.speed === 1 ? "real time" : "warp"; live.className = "live" + (isLive ? " on" : ""); }
    const sb = document.getElementById("scalebar");
    if (sb) {
      const targetPx = 110, km = targetPx / z;
      const pow = Math.pow(10, Math.floor(Math.log10(km))), nice = [1, 2, 5, 10].map((m) => m * pow).filter((v) => v <= km).pop() ?? pow;
      const auNice = km > 0.2 * AU_KM ? [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].filter((v) => v * AU_KM <= km).pop() : undefined;
      const val = auNice ? auNice * AU_KM : nice;
      (sb.firstElementChild as HTMLElement).style.width = (val * z).toFixed(1) + "px";
      sb.lastElementChild!.textContent = auNice ? `${auNice} AU` : fmtKm(val);
    }
  }

  refreshPanel(force = false) {
    const b = BODY[this.sel], c = this.colony, g = c.game;
    const missions = MISSIONS.filter((m) => m.target === b.id || (b.id === "vesta" && m.target === "ceres"));
    const key = missions.map((m) => (c.blocker(m.id) ?? "go") + (g.s.flown[m.id] ?? 0)).join("|") + b.id + g.s.missions.length;
    if (!force && key === this.panelKey) return;
    this.panelKey = key;
    const parent = b.parent && b.parent !== "sun" ? BODY[b.parent] : null;
    this.place();
    const p = this.pos[b.id], e = this.pos.earth, sunD = p ? Math.hypot(p.x, p.y, p.z) : 0;
    const dist = b.parent === "sun" ? `${fmtKm(sunD)} from the Sun now` : parent ? `${fmtKm(MOONS[b.id]?.a ?? 0)} from ${parent.name}` : "The centre";
    const fromEarth = p && e && b.id !== "earth" ? `<span>From Earth</span><b>${fmtKm(dist2(p, e))} · ${fmtLight(dist2(p, e))}</b>` : "";
    const radius = RADIUS_KM[b.id] ? `<span>Radius</span><b>${Math.round(RADIUS_KM[b.id]).toLocaleString("en-US")} km</b>` : "";
    const kids = BODIES.filter((x) => x.parent === b.id && this.knows(x.id));
    const mHTML = missions.map((m) => {
      const why = c.blocker(m.id);
      const flown = g.s.flown[m.id] ?? 0;
      const unlocked = g.has(m.requires);
      return `<div class="mcard"><div class="row-between"><b>${m.name}</b><span class="tag">${m.crew ? `${m.crew} crew` : "uncrewed"} · ${m.duration}s</span></div>
        <div class="desc">${m.description}</div>
        ${unlocked ? `<div class="cost">${costHTML(g.s.r, c.totalCost(m.id))}</div>` : ""}
        <div class="row-between"><span class="${why && why !== "Done" ? "short" : "good"}">${why ?? "Ready to launch"}${flown && why !== "Done" ? ` · flown ${flown}×` : ""}</span>${unlocked && why !== "Done" ? `<span class="row-gap"><button type="button" data-design="${m.id}">Design craft</button><button type="button" class="primary" data-launch="${m.id}" ${why ? "disabled" : ""}>Launch</button></span>` : ""}</div></div>`;
    }).join("");
    this.panel.innerHTML = `<div class="sp-globe-wrap"><canvas class="sp-globe" width="440" height="440" aria-hidden="true"></canvas></div><div class="row-between"><h2>${b.name}</h2><span class="tag">${b.type}</span></div>
      <div class="facts"><span>Gravity</span><b>${b.gravity}</b><span>Day</span><b>${b.day}</b><span>Orbit</span><b>${dist}</b>${radius}${fromEarth}${b.parent && b.period ? `<span>Year</span><b>${Math.abs(b.period) >= 1 ? Math.abs(b.period).toFixed(1) + " Earth years" : Math.round(Math.abs(b.period) * 365.25 * 10) / 10 + " days"}${b.period < 0 ? " (backwards)" : ""}</b>` : ""}</div>
      <p>${b.facts}</p>
      <div class="hint">Resources: ${b.resources.join(", ")}</div>
      ${kids.length ? `<div class="kids">${kids.map((k) => `<button type="button" data-body="${k.id}">${k.name}</button>`).join("")}</div>` : ""}
      <div class="row-gap"><button type="button" data-focus="1">Zoom to ${esc(b.name)}</button>${b.id === "earth" ? `<button type="button" data-visit="earth">Go to Earth</button>` : ""}${b.id === "moon" && c.moon ? `<button type="button" data-visit="moon">Go to Moon base</button>` : ""}${g.s.missions.length ? `<button type="button" data-flights="1">Flights (${g.s.missions.length})</button>` : ""}</div>
      ${mHTML ? `<h3>Missions</h3>${mHTML}` : g.has("rocketry") ? `<div class="hint">No missions here yet. Later versions will reach further.</div>` : ""}`;
  }
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }
const dist2 = dist;
void hash;

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgb(${r * k | 0},${g * k | 0},${b * k | 0})`;
}
