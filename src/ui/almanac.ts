// The almanac window: today's date, weather and daylight, a week's forecast, what's coming up
// (moon phases, solstices, first frost, missions, launch windows), why fast time last stopped,
// and a live chart of the real sky over the camp.
import { knownBody, skyMapOpen } from "../game/sky";
import { DAY, dateText, moment, timeText, WEATHER_NAME, MONTHS, type Moment } from "../core/calendar";
import { esc, rate } from "../core/format";
import { helio } from "../data/ephemeris";
import { MISSION } from "../data/missions";
import { FIGURES, nextPhase, phaseName, skyAt, type SkyNow } from "../science/sky";
import { feelsLike, tempText } from "../science/measure";
import type { Colony } from "../world/colony";
import { EAT_ORDER, POT_HOLDS } from "../game/game";
import { forecastSkill, forecastWeather } from "../game/forecast";

const ICON: Record<string, string> = { clear: "☀", cloudy: "☁", rain: "☂", storm: "⚡", snow: "❄", fog: "≋" };
const DIRS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
const dir = (az: number) => DIRS[Math.round(az / 45) % 8];
const hm = (f: number) => { const m = Math.round(f * 1440); return `${Math.floor(m / 60)} h ${m % 60} min`; };

export class Almanac {
  tab: "cal" | "sky" = "cal";
  private keyCal = "";
  private sky: SkyNow | null = null;
  private skyAtMs = 0;
  constructor(private body: HTMLElement, private c: () => Colony, private warpLog: () => { when: string; why: string }[]) {
    body.innerHTML = `<div class="alm"><div class="alm-cal"></div><div class="alm-sky" hidden><canvas class="sky-cv"></canvas><div class="sky-info"></div></div></div>`;
  }
  show(tab: "cal" | "sky") {
    this.tab = tab;
    (this.body.querySelector(".alm-cal") as HTMLElement).hidden = tab !== "cal";
    (this.body.querySelector(".alm-sky") as HTMLElement).hidden = tab !== "sky";
    this.keyCal = "";
    this.refresh();
  }

  refresh() {
    if (this.tab === "cal") this.renderCal();
    else this.renderSky();
  }

  private renderCal() {
    const col = this.c(), g = col.game, e = col.env;
    // most of this only changes every game hour; redraw then (or when warp stops are added)
    const key = `${Math.floor(g.s.t / 60)}|${this.warpLog().length}|${g.s.missions.length}|${g.s.deaths.length}|${g.has("thermometer")}|${forecastSkill(g).name}`;
    if (key === this.keyCal) return;
    this.keyCal = key;
    const seed = col.earth.seed, loc = g.s.loc;
    const at = (t: number) => moment({ t, seed, loc });
    const dayStart = g.s.t - e.timeOfDay * DAY + (7 / 24) * DAY * 0;
    const ph = nextPhase(e.skyMs, 0.5), nw = nextPhase(e.skyMs, 0);
    const gameDate = (daysAhead: number) => { const m = at(g.s.t + daysAhead * DAY); return `${m.dayOfMonth} ${MONTHS[m.month].slice(0, 3)}${m.year !== e.year ? ` (year ${m.year + 1})` : ""}`; };
    const inDays = (d: number) => (d < 1 ? `in ${Math.max(1, Math.round(d * 24))} h` : `in ${Math.round(d)} days`);

    // forecast: noon-ish weather, afternoon high, dawn low
    // v0.64: how far ahead you can see depends on what you know
    const skill = forecastSkill(g), days: string[] = [];
    for (let d = 0; d < 7; d++) {
      const base = dayStart + d * DAY;
      const hi = at(base + 0.62 * DAY), lo = at(base + 0.2 * DAY), mid = at(base + 0.5 * DAY);
      const label = d === 0 ? "Today" : MONTHS[mid.month].slice(0, 3) + " " + mid.dayOfMonth;
      if (d > skill.days) { days.push(`<div class="fc unknown"><span>${label}</span><b data-tip="text:Too far ahead to tell">?</b><small>&nbsp;</small><small class="lo">&nbsp;</small></div>`); continue; }
      const wx = forecastWeather(seed, mid.day, d, mid.weather, skill.acc);
      days.push(`<div class="fc ${d === 0 ? "today" : ""}"><span>${label}</span><b data-tip="text:${WEATHER_NAME[wx]}${d ? ` (forecast)` : ""}">${ICON[wx]}</b><small>${esc(short(g, hi.kelvin))}</small><small class="lo">${esc(short(g, lo.kelvin))}</small></div>`);
    }

    // coming up
    const ev: [number, string][] = [];
    ev.push([(ph - e.skyMs) / 864e5, `Full moon`]);
    ev.push([(nw - e.skyMs) / 864e5, `New moon`]);
    for (const [doy, name] of [[78, "March equinox"], [171, "June solstice"], [264, "September equinox"], [354, "December solstice"]] as [number, string][]) {
      let d = doy - e.dayOfYear - e.timeOfDay; if (d < 0) d += 365;
      ev.push([d, `${name}${name.includes("solstice") ? (((doy === 171) === (e.lat >= 0)) ? ": longest day" : ": shortest day") : ""}`]);
    }
    let frost = -1, thaw = -1, growEnd = -1;
    for (let d = 1; d < 200; d++) {
      const m = at(dayStart + d * DAY + DAY / 2);
      if (frost < 0 && m.meanC < 1 && e.meanC >= 1) frost = d;
      if (thaw < 0 && m.meanC >= 3 && e.meanC < 1) thaw = d;
      if (growEnd < 0 && m.growth < 0.1 && e.growth >= 0.1) growEnd = d;
    }
    if (frost > 0) ev.push([frost, "First hard frost likely"]);
    if (thaw > 0) ev.push([thaw, "The thaw: plants start growing again"]);
    if (growEnd > 0) ev.push([growEnd, "Growing season ends: berries stop coming back"]);
    for (const m of g.s.missions) ev.push([((m.duration ?? MISSION[m.id].duration) - m.t) / DAY, `${MISSION[m.id].name} arrives`]);
    const win = skyMapOpen(g) ? marsWindow(e.skyMs) : -1;
    if (win >= 0) ev.push([win, "Mars launch window opens (Hohmann transfer)"]);
    const net = g.foodNet(col.earth.rates);
    if (net < 0 && g.hasFood) ev.push([g.foodUnits / -net / DAY, "Food runs out at this rate"]);
    ev.sort((a, b) => a[0] - b[0]);

    const m = phaseName(phaseOf(e.skyMs));
    const today = `<div class="alm-today"><div class="alm-date"><b>${e.dayOfMonth} ${MONTHS[e.month]}</b><span>Year ${e.year + 1} · ${esc(e.seasonName)}</span></div>
      <div class="alm-grid">
        <span>Weather</span><b>${ICON[e.weather]} ${WEATHER_NAME[e.weather]}, ${esc(tempText(g, e.kelvin))}</b>
        <span>Sunrise · sunset</span><b>${timeText(e.sunrise)} · ${timeText(e.sunset)}</b>
        <span>Daylight</span><b>${hm(e.daylight)}</b>
        <span>Plants growing</span><b>${Math.round(e.growth * 100)}%</b>
        <span>Moon</span><b>${m}</b>
        <span>Firewood</span><b>${col.fuelUse > 0 ? `${rate(col.fuelUse)} burning` : "Not needed"}</b>
        <span>Food rotting</span><b>${g.spoiling > 0.001 ? rate(g.spoiling) : "None"}</b>
        ${g.s.r.pots > 0.5 ? `<span>In sealed jars</span><b>${Math.round(Math.min(1, (g.s.r.pots * POT_HOLDS) / Math.max(1, EAT_ORDER.reduce((a, k) => a + Math.max(0, g.s.r[k]), 0))) * 100)}% of food</b>` : ""}
      </div></div>`;
    const log = this.warpLog();
    this.body.querySelector(".alm-cal")!.innerHTML = `${today}
      <h4>Next 7 days</h4><div class="forecast">${days.join("")}</div><p class="hint">${esc(skill.name)}: ${esc(skill.how)}.${skill.days ? ` ${skill.days} day${skill.days > 1 ? "s" : ""} ahead, right about ${Math.round(skill.acc * 100)}% of the time for tomorrow.` : ""}</p>
      <h4>Coming up</h4><ul class="alm-events">${ev.slice(0, 9).map(([d, t]) => `<li><span>${gameDate(d)}</span><b>${esc(t)}</b><small>${inDays(d)}</small></li>`).join("")}</ul>
      <h4>Why fast time stopped</h4>${log.length ? `<ul class="alm-log">${log.slice(0, 8).map((l) => `<li><small>${esc(l.when)}</small> ${esc(l.why)}</li>`).join("")}</ul>` : `<p class="hint">Nothing yet. Choose what stops it in Settings › Gameplay.</p>`}
      ${g.s.deaths.length ? `<h4>Remembered</h4><ul class="alm-log">${g.s.deaths.slice(0, 10).map((d) => `<li><b>${esc(d.name)}</b> <small>${esc(d.cause)}, ${dateText(at(d.t))} year ${at(d.t).year + 1}</small></li>`).join("")}</ul>` : ""}`;
  }

  private renderSky() {
    const col = this.c(), e = col.env, g = col.game;
    const cv = this.body.querySelector<HTMLCanvasElement>(".sky-cv")!;
    const side = Math.max(160, Math.min(this.body.clientWidth - 16, this.body.clientHeight - 120));
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(side * dpr)) { cv.width = cv.height = Math.round(side * dpr); cv.style.width = cv.style.height = side + "px"; }
    if (!this.sky || Math.abs(e.skyMs - this.skyAtMs) > 60_000) { this.sky = skyAt(e.skyMs, e.lat, e.lon); this.skyAtMs = e.skyMs; }
    drawSky(cv, this.sky, e, (name) => knownBody(g, name.toLowerCase()));
    const s = this.sky;
    const up = s.planets.filter((p) => p.alt > 0);
    this.body.querySelector(".sky-info")!.innerHTML = `<div class="alm-grid">
      <span>Sun</span><b>${s.sun.alt > 0 ? `${Math.round(s.sun.alt)}° up in the ${dir(s.sun.az)}` : `${Math.round(-s.sun.alt)}° below the horizon`}</b>
      <span>Moon</span><b>${phaseName(s.moon.age)}, ${Math.round(s.moon.lit * 100)}% lit, ${s.moon.alt > 0 ? `${Math.round(s.moon.alt)}° up in the ${dir(s.moon.az)}` : "below the horizon"}</b>
      <span>${g.has("sky_watching") ? "Planets up" : "Wandering lights"}</span><b>${up.length ? up.map((p) => `${knownBody(g, p.name.toLowerCase()) ? p.name : "an unknown light"} (${dir(p.az)})`).join(", ") : "None right now"}</b>
    </div><p class="hint">The real sky over ${Math.abs(e.lat).toFixed(1)}° ${e.lat >= 0 ? "N" : "S"}: Sun, Moon and planets from orbital elements, the 60 brightest stars from the Yale Bright Star Catalogue. North is up, east is left, as if you lay on your back.</p>`;
  }
}

function short(g: import("../game/game").Game, k: number) { const t = tempText(g, k); return t.includes("°") || t.endsWith("K") ? t : feelsLike(k - 273.15); }
function phaseOf(ms: number) { return skyAt(ms, 0, 0).moon.age; }

/** Days until Mars leads Earth by about 44° around the Sun, the angle for a Hohmann transfer. */
function marsWindow(ms: number) {
  const angle = (t: number) => {
    const e = helio("earth", t)!, m = helio("mars", t)!;
    let d = (Math.atan2(m.y, m.x) - Math.atan2(e.y, e.x)) * 180 / Math.PI;
    d = ((d % 360) + 360) % 360;
    return d;
  };
  let prev = angle(ms);
  for (let d = 1; d < 900; d++) {
    const a = angle(ms + d * 864e5);
    if (prev > 44 && a <= 44) return d;
    prev = a;
  }
  return -1;
}

/** A dome chart: zenith in the middle, horizon round the edge. */
function drawSky(cv: HTMLCanvasElement, s: SkyNow, e: Moment, known: (name: string) => boolean = () => true) {
  const c = cv.getContext("2d")!, W = cv.width, R = W / 2 - W * 0.06, cx = W / 2, cy = W / 2;
  c.clearRect(0, 0, W, W);
  const sunAlt = s.sun.alt;
  const day = Math.max(0, Math.min(1, (sunAlt + 6) / 12));
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
  const top = mix([8, 12, 30], [70, 130, 205], day), edge = mix([22, 30, 58], [150, 190, 230], day);
  g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgb(${edge})`);
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill();
  const pos = (alt: number, az: number) => { const r = ((90 - alt) / 90) * R, a = (az * Math.PI) / 180; return { x: cx - r * Math.sin(a), y: cy - r * Math.cos(a) }; };
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
  // altitude rings
  c.strokeStyle = `rgba(255,255,255,${0.08 + 0.04 * (1 - day)})`; c.lineWidth = 1;
  for (const a of [30, 60]) { c.beginPath(); c.arc(cx, cy, ((90 - a) / 90) * R, 0, 7); c.stroke(); }
  const starVis = Math.max(0, Math.min(1, (-sunAlt - 2) / 10));
  if (starVis > 0) {
    const byName = new Map(s.stars.map((x) => [x.name, x]));
    c.strokeStyle = `rgba(150,180,255,${0.22 * starVis})`; c.lineWidth = W / 500;
    for (const [a, b] of FIGURES) {
      const p = byName.get(a)!, q = byName.get(b)!;
      if (p.alt < 0 && q.alt < 0) continue;
      const pa = pos(p.alt, p.az), pb = pos(q.alt, q.az);
      c.beginPath(); c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); c.stroke();
    }
    for (const st of s.stars) {
      if (st.alt < 0) continue;
      const p = pos(st.alt, st.az), r = Math.max(0.6, (2.8 - st.mag * 0.7)) * W / 400;
      c.globalAlpha = starVis; c.fillStyle = st.color; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill();
      if (st.mag < 0.9) { c.globalAlpha = starVis * 0.7; c.fillStyle = "#cfd8ff"; c.font = `${Math.round(W / 42)}px system-ui`; c.fillText(st.name, p.x + r + 2, p.y + 3); }
    }
    c.globalAlpha = 1;
  }
  for (const pl of s.planets) {
    if (pl.alt < 0) continue;
    const vis = pl.mag < -1 ? Math.max(starVis, day < 0.6 ? 0.7 : 0) : starVis;
    if (vis <= 0) continue;
    const p = pos(pl.alt, pl.az), r = Math.max(1.4, 3 - pl.mag * 0.5) * W / 400;
    c.globalAlpha = vis; c.fillStyle = pl.color; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill();
    if (known(pl.name)) { c.fillStyle = "#ffe9b0"; c.font = `600 ${Math.round(W / 38)}px system-ui`; c.fillText(pl.name, p.x + r + 3, p.y - 3); }
    c.globalAlpha = 1;
  }
  if (s.moon.alt > -1) {
    const p = pos(Math.max(0, s.moon.alt), s.moon.az), r = W / 30;
    c.fillStyle = "#2a2d36"; c.beginPath(); c.arc(p.x, p.y, r, 0, 7); c.fill();
    // lit part: the terminator is an ellipse whose width follows the phase
    const k = Math.cos(s.moon.age * 2 * Math.PI); // 1 new, -1 full
    c.fillStyle = "#f2efe4"; c.beginPath();
    const right = s.moon.waxing === (e.lat >= 0); // from the south the Moon is flipped
    c.arc(p.x, p.y, r, -Math.PI / 2, Math.PI / 2, !right);
    c.ellipse(p.x, p.y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === right);
    c.fill();
  }
  if (sunAlt > -1) {
    const p = pos(Math.max(0, sunAlt), s.sun.az), r = W / 26;
    const sg = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
    sg.addColorStop(0, "rgba(255,240,190,1)"); sg.addColorStop(0.3, "rgba(255,210,120,.7)"); sg.addColorStop(1, "rgba(255,200,100,0)");
    c.fillStyle = sg; c.beginPath(); c.arc(p.x, p.y, r * 3, 0, 7); c.fill();
  }
  c.restore();
  c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = W / 300; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
  c.fillStyle = "rgba(255,255,255,.75)"; c.font = `600 ${Math.round(W / 30)}px system-ui`; c.textAlign = "center"; c.textBaseline = "middle";
  const o = R + W * 0.03;
  c.fillText("N", cx, cy - o); c.fillText("S", cx, cy + o); c.fillText("E", cx - o, cy); c.fillText("W", cx + o, cy);
  c.textAlign = "start"; c.textBaseline = "alphabetic";
}
function mix(a: number[], b: number[], k: number) { return a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(","); }
