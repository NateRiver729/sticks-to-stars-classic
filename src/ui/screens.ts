import { CLASSIC, EMPTY } from "../core/mode";
// Full-screen pages: main menu, pause menu, settings, saves, statistics, shortcuts and credits,
// plus a small confirm dialog. They draw into one overlay element and talk to the game through hooks.
import { clayOf } from "../science/ceramics";
import { FLASH_DENSITY } from "../science/lightning";
import { MONTHS, REGIME } from "../data/rivers";
import { woodsOf } from "../data/woods";
import pkg from "../../package.json";
import { LOCATIONS, type Location } from "../data/locations";
import { CROPS } from "../data/crops";
import { faunaOf, floraOf, herdOf, hutOf } from "../data/fauna";
import { FIRE_PER_YEAR, QUAKE_PER_YEAR } from "../data/quakes";
import { MEDIA } from "../data/writing";
const pkgVersion = pkg.version;
import { ui as uiSound, musicPlayer } from "../audio/audio";
import { TRACKS, SITUATION_NAME, ERA_STYLE } from "../audio/tracks";
import { SEASONS } from "../core/calendar";
import { duration, esc, num, when } from "../core/format";
import { ACTIONS, chordOf, keyFor, pretty, rebind } from "../core/keys";
import type { SaveMeta, SaveStore } from "../core/saves";
import { DEFAULTS, resetSettings, set, setIn, settings, type Settings } from "../core/settings";
import { MenuSky } from "./fx";
import { GlobePicker } from "./globe";
import { FLASH_MIN, BINARY_MIN, reservoirOf } from "../science/geothermal";

export interface ScreenHooks {
  hasGame: () => boolean;
  canContinue: () => boolean;
  continueGame: () => void;
  newGame: (loc: string) => void;
  loadSave: (id: string) => void;
  saveAs: (name: string) => void;
  /** restart #11: save into one of the three slots */
  saveSlot: (n: number) => void;
  resume: () => void;
  quit: () => void;
  stats: () => string;
  layouts: { names: () => string[]; save: (n: string) => void; load: (n: string) => void; remove: (n: string) => void; reset: () => void };
  resetHints: () => void;
  system: { checkUpdate: () => Promise<string>; debugInfo: () => string; savesFolder: () => Promise<string | null>; version: string };
}

type Field =
  | { key: keyof Settings; label: string; type: "toggle"; help?: string }
  | { key: keyof Settings; label: string; type: "range"; min: number; max: number; step: number; fmt?: (v: number) => string; help?: string }
  | { key: keyof Settings; label: string; type: "select"; options: [string | number, string][]; help?: string };

const pct = (v: number) => Math.round(v * 100) + "%";
const TABS: { id: string; label: string; fields: Field[] }[] = [
  { id: "graphics", label: "Graphics", fields: [
    { key: "fullscreen", label: "Fullscreen", type: "toggle" },
    { key: "windowSize", label: "Window size", type: "select", options: [["max", "Fill the screen (maximized)"], ["1280x720", "1280 × 720"], ["1280x800", "1280 × 800"], ["1366x768", "1366 × 768"], ["1440x900", "1440 × 900"], ["1536x864", "1536 × 864"], ["1600x900", "1600 × 900"], ["1920x1080", "1920 × 1080"], ["2560x1440", "2560 × 1440"]], help: "Sizes bigger than your screen are shrunk to fit it" },
    { key: "renderScale", label: "Render resolution", type: "range", min: 0.5, max: 1.5, step: 0.25, fmt: pct, help: "Lower is faster on slow computers" },
    { key: "frameCap", label: "Frame cap", type: "select", options: [[30, "30 fps"], [60, "60 fps"], [120, "120 fps"], [144, "144 fps"], [0, "Match the screen"]] },
    { key: "quality", label: "Effects quality", type: "select", options: [["low", "Low"], ["medium", "Medium"], ["high", "High"]] },
    { key: "animations", label: "Animations", type: "toggle" },
    { key: "weather", label: "Weather effects", type: "toggle", help: "Rain, snow, fog, leaves and lightning" },
    { key: "dayNight", label: "Day and night", type: "toggle" },
    { key: "detailedGround", label: "Detailed ground", type: "toggle" },
  ] },
  { id: "interface", label: "Interface", fields: [
    { key: "uiScale", label: "Interface scale", type: "range", min: 0.75, max: 1.75, step: 0.05, fmt: pct },
    { key: "textSize", label: "Text size", type: "range", min: 11, max: 18, step: 1, fmt: (v) => v + " px" },
    { key: "theme", label: "Theme", type: "select", options: [["dark", "Dark"], ["light", "Light"], ["auto", "Match Windows"]] },
    { key: "tooltipDelay", label: "Tooltip delay", type: "range", min: 0, max: 1200, step: 50, fmt: (v) => v + " ms" },
    { key: "numberFormat", label: "Numbers", type: "select", options: [["short", "Short (1.23M)"], ["full", "Full (1,234,567)"], ["scientific", "Scientific (1.23e6)"], ["engineering", "Engineering (1.23E6)"]] },
    { key: "rateUnit", label: "Show rates per", type: "select", options: [["s", "Game second"], ["min", "Game minute"], ["h", "Game hour"], ["day", "Game day"]] },
    { key: "amounts", label: "Show stock as", type: "select", options: [["count", "Counts (12 stones)"], ["mass", "Real mass (12 kg)"]], help: "Masses are guesses until you learn the balance scale" },
    { key: "unitSystem", label: "Units", type: "select", options: [["metric", "Metric (kg, m)"], ["imperial", "Imperial (lb, ft)"]] },
    { key: "tempUnit", label: "Temperature", type: "select", options: [["C", "Celsius"], ["K", "Kelvin"], ["F", "Fahrenheit"]], help: "Shown as words until you invent the thermometer" },
    { key: "dateStyle", label: "Date format", type: "select", options: [["year", "Year 1,234"], ["ce", "Year 1,234 of the colony"]] },
    { key: "showMinimap", label: "Minimap", type: "toggle" },
    { key: "showHotbar", label: "Hotbar", type: "toggle" },
    { key: "showTracker", label: "Tracker", type: "toggle" },
    { key: "showNames", label: "Always show names over people", type: "toggle", help: "Or hold Alt to see them" },
  ] },
  { id: "audio", label: "Audio", fields: [
    { key: "master", label: "Master volume", type: "range", min: 0, max: 1, step: 0.05, fmt: pct },
    { key: "music", label: "Music", type: "range", min: 0, max: 1, step: 0.05, fmt: pct },
    { key: "effects", label: "Sound effects", type: "range", min: 0, max: 1, step: 0.05, fmt: pct },
    { key: "ambience", label: "Ambience", type: "range", min: 0, max: 1, step: 0.05, fmt: pct, help: "Wind, rain, birds, crickets" },
    { key: "ui", label: "Interface sounds", type: "range", min: 0, max: 1, step: 0.05, fmt: pct },
    { key: "musicVariety", label: "Music variety", type: "range", min: 0, max: 1, step: 0.05, fmt: pct, help: "Higher changes tracks more often" },
    { key: "muteInBackground", label: "Mute when the window is in the background", type: "toggle" },
  ] },
  { id: "gameplay", label: "Gameplay", fields: [
    { key: "pace", label: "Pace", type: "select", options: [[0.02, "Glacial (50× slower)"], [0.05, "Very slow (20× slower)"], [0.1, "Slow (10× slower)"], [0.2, "Steady (5× slower)"], [0.5, "Brisk (2× slower)"], [1, "Quick (the old pace)"]], help: "How fast gathering, crafting, research and levelling go. Food, water and air always come at full speed." },
    { key: "autosaveMinutes", label: "Autosave every", type: "select", options: [[0, "Never"], [1, "1 minute"], [2, "2 minutes"], [5, "5 minutes"], [10, "10 minutes"], [15, "15 minutes"]] },
    { key: "autosaveSlots", label: "Autosave slots", type: "range", min: 1, max: 10, step: 1, fmt: String },
    { key: "edgeScroll", label: "Move the camera at the screen edge", type: "toggle" },
    { key: "confirmPrompts", label: "Ask before deleting or quitting", type: "toggle" },
    { key: "hints", label: "Show hints", type: "toggle" },
    { key: "pauseOnBlur", label: "Pause when you switch to another window", type: "toggle" },
  ] },
  { id: "controls", label: "Controls", fields: [
    { key: "panSpeed", label: "Camera speed", type: "range", min: 0.25, max: 3, step: 0.05, fmt: pct },
    { key: "zoomSpeed", label: "Zoom speed", type: "range", min: 0.25, max: 3, step: 0.05, fmt: pct },
    { key: "invertZoom", label: "Invert zoom", type: "toggle" },
  ] },
  { id: "system", label: "System", fields: [
    { key: "autoUpdate", label: "Update automatically", type: "toggle", help: "Checks for a new version when the game starts" },
    { key: "perfOverlay", label: "Performance overlay", type: "toggle", help: "Frame rate and simulation cost in the corner (F8)" },
  ] },
  { id: "access", label: "Accessibility", fields: [
    { key: "colorblind", label: "Colorblind mode", type: "select", options: [["none", "Off"], ["protan", "Protanopia (red)"], ["deutan", "Deuteranopia (green)"], ["tritan", "Tritanopia (blue)"]] },
    { key: "highContrast", label: "High contrast", type: "toggle" },
    { key: "reducedMotion", label: "Reduce motion", type: "toggle", help: "No camera easing, fewer particles, no flashes" },
    { key: "bigCursor", label: "Larger cursor", type: "toggle" },
    { key: "captions", label: "Subtitles for sounds", type: "toggle" },
  ] },
];
const PAUSE_LABELS: Record<string, string> = { disaster: "A disaster", death: "Someone dies", injury: "Someone gets hurt", hungry: "Food is about to run out", cold: "People are getting cold", storage: "Storage fills up", arrival: "A mission arrives", era: "A new era", idle: "Someone is idle", sample: "A sample is identified", dawn: "Morning comes", find: "A prospector finds ore", sick: "Someone falls sick", flood: "A flood", ripe: "A crop is ripe" };

export class Screens {
  page: string | null = null;
  private tab = "graphics";
  private saveSort: "updated" | "name" | "playtime" | "year" = "updated";
  private saveQ = "";
  private renaming: string | null = null;
  private listening: string | null = null;
  private stack: string[] = [];
  private confirmCb: (() => void) | null = null;

  constructor(private el: HTMLElement, private saves: SaveStore, private h: ScreenHooks) {
    el.addEventListener("click", (e) => this.click(e));
    el.addEventListener("input", (e) => this.input(e));
    el.addEventListener("change", (e) => this.change(e));
    el.addEventListener("keydown", (e) => {
      if (this.renaming && e.key === "Enter") { (e.target as HTMLElement).blur(); }
    });
    addEventListener("keydown", (e) => {
      if (!this.listening) return;
      e.preventDefault(); e.stopPropagation();
      if (["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
      if (e.code !== "Escape") rebind(this.listening, chordOf(e));
      this.listening = null;
      this.render();
    }, true);
  }

  get open() { return this.page !== null; }
  get capturing() { return !!this.listening; }

  show(page: string) {
    if (this.page && this.page !== page) this.stack.push(this.page);
    this.page = page;
    this.el.hidden = false;
    this.el.classList.toggle("menu-bg", page === "main");
    uiSound("open");
    this.render();
    requestAnimationFrame(() => this.el.classList.add("in"));
  }
  /** Back one page, or close. Returns false if nothing was open. */
  back() {
    if (!this.page) return false;
    if (this.listening) { this.listening = null; this.render(); return true; }
    if (this.page === "confirm") { this.confirmCb = null; }
    if (this.page === "main" && !this.h.hasGame()) return true;
    const prev = this.stack.pop();
    if (prev) { this.page = prev; this.el.classList.toggle("menu-bg", prev === "main"); uiSound("close"); this.render(); return true; }
    this.close();
    return true;
  }
  close() {
    this.page = null; this.stack = []; this.el.hidden = true; this.el.classList.remove("in"); uiSound("close");
    this.h.resume();
  }

  confirm(text: string, yes: string, cb: () => void) {
    if (!settings.confirmPrompts) { cb(); return; }
    this.confirmCb = cb;
    this.confirmText = [text, yes];
    this.show("confirm");
  }
  private confirmText: [string, string] = ["", ""];

  render() {
    const p = this.page;
    if (!p) return;
    let html = "";
    if (p === "main") html = this.mainMenu();
    else if (p === "pause") html = this.pauseMenu();
    else if (p === "settings") html = this.settingsPage();
    else if (p === "saves" || p === "save") html = this.savesPage(p === "save");
    else if (p === "newgame") html = this.page_("Where on Earth do you begin?", this.locationPicker(), true);
    else if (p === "stats") html = this.page_(`Statistics`, this.h.stats());
    else if (p === "keys") html = this.page_(`Keyboard shortcuts`, this.cheatSheet());
    else if (p === "credits") html = this.page_(`Credits`, this.credits());
    else if (p === "confirm") html = `<div class="scr-dialog" role="alertdialog"><p>${esc(this.confirmText[0])}</p><div class="row-gap end"><button type="button" data-go="back">Cancel</button><button type="button" class="danger" data-confirm="1">${esc(this.confirmText[1])}</button></div></div>`;
    const keepScroll = this.el.querySelector(".scr-body")?.scrollTop ?? 0;
    this.el.innerHTML = html;
    const body = this.el.querySelector(".scr-body");
    if (body) body.scrollTop = keepScroll;
    if (this.renaming) { const i = this.el.querySelector<HTMLInputElement>(`[data-rename-input]`); i?.focus(); i?.select(); }
    const sky = this.el.querySelector<HTMLCanvasElement>(".mm-bg");
    if (sky) new MenuSky(sky).start();
    const gl = this.el.querySelector<HTMLCanvasElement>(".globe-cv");
    if (gl) new GlobePicker(gl, this.el.querySelector<HTMLElement>(".globe-info")!).start();
  }

  private page_(title: string, body: string, wide = false) {
    return `<div class="scr-page ${wide ? "wide" : ""}" role="dialog" aria-label="${esc(title)}"><header class="scr-head"><button type="button" class="icon" data-go="back" data-tip="text:Back (Esc)">‹</button><h2>${esc(title)}</h2></header><div class="scr-body">${body}</div></div>`;
  }

  /** v0.80: what lives and grows at a place, and what can go wrong there, so the choice of start means something. */
  private landOf(id: string) {
    const crops = CROPS.filter((c) => c.native?.includes(id)).map((c) => c.name.toLowerCase());
    const herd = herdOf(id, false), fa = faunaOf(id), fl = floraOf(id), med = MEDIA[id];
    const q = QUAKE_PER_YEAR[id] ?? 0, f = FIRE_PER_YEAR[id] ?? 0;
    const level = (x: number, lo: number, hi: number) => (x >= hi ? "often" : x >= lo ? "sometimes" : "rarely");
    const row = (k: string, v: string, bad = false) => `<div class="land-row${bad ? " bad" : ""}"><span>${k}</span><b>${esc(v)}</b></div>`;
    return `<div class="land">${row("Crops", crops.length ? crops.join(", ") : "none were ever tamed here: seed must come from afar", !crops.length)}${row("Herds", herd ? herd.name + (herd.wool ? " (wool, no milk)" : "") : "none were ever tamed here", !herd)}${row("Game", `${fa.grazerName}, and ${fl.name.toLowerCase()} to forage`)}${row("Timber", woodsOf(id).sort((a, b) => b[1] - a[1]).map(([w]) => `${w.name.toLowerCase().replace("scots", "Scots")}${w.durability <= 2 ? " (lasts)" : w.durability >= 4 ? " (rots)" : ""}`).join(", "))}${row("Homes", hutOf(id).name)}${med ? row("Writing", med.name) : ""}${row("Clay", clayOf(id).name.toLowerCase())}${row("River", riverYear(id))}${row("Heat below", heatBelow(id), reservoirOf(id).tC < FLASH_MIN)}${row("Lightning", level(FLASH_DENSITY[id] ?? 1, 1, 4), (FLASH_DENSITY[id] ?? 1) >= 4)}${row("Earthquakes", level(q, 0.008, 0.02), q >= 0.02)}${row("Wildfires", level(f, 0.3, 0.9), f >= 0.9)}</div>`;
  }

  /** Real places with real weather. The climate strip shows each month's mean temperature. */
  private locationPicker() {
    const cell = (c: number) => { const k = Math.max(0, Math.min(1, (c + 30) / 60)); return `hsl(${Math.round(230 - k * 230)} 70% ${Math.round(38 + 12 * Math.sin(k * Math.PI))}%)`; };
    const hemi = (l: Location) => `${Math.abs(l.lat).toFixed(1)}° ${l.lat >= 0 ? "N" : "S"}, ${Math.abs(l.lon).toFixed(1)}° ${l.lon >= 0 ? "E" : "W"}`;
    return `<p class="hint">${EMPTY ? "Every place has its real climate, day length and seasons. There is nothing to make yet: each piece of the game comes back one step at a time." : CLASSIC ? "Every place still has its real climate and seasons to look at, but in Classic nobody freezes and nothing rots." : "Every place uses its real climate: monthly temperatures, rain and day length. Winter matters. Food rots faster in the heat, and people freeze without firewood. If everyone dies, the colony is gone for good."}</p>
      ${EMPTY ? `<div class="globe-wrap"><canvas class="globe-cv" aria-label="The Earth: drag to turn, scroll to zoom, click to pick a spot"></canvas><div class="globe-info"></div></div><h3 class="quick-h">Or one of the ten old places</h3>` : ""}
      <div class="loc-grid">${LOCATIONS.map((l) => {
        const lo = Math.min(...l.tempC), hi = Math.max(...l.tempC), wet = l.wetDays.reduce((a, b) => a + b, 0);
        return `<button type="button" class="loc-card" data-act="startat" data-loc="${l.id}">
          <div class="loc-top"><b>${esc(l.name)}</b>${EMPTY ? "" : `<span class="loc-diff d-${l.difficulty.toLowerCase()}">${l.difficulty}</span>`}</div>
          <div class="loc-where">${esc(l.station)}, ${esc(l.country)} · ${hemi(l)} · ${l.elevation.toLocaleString("en-US")} m</div>
          <div class="loc-strip" aria-hidden="true">${l.tempC.map((c, i) => `<i style="background:${cell(c)}" title="${"JFMAMJJASOND"[i]} ${c.toFixed(0)} °C"></i>`).join("")}</div>
          <div class="loc-facts"><span>Coldest month ${lo.toFixed(0)} °C</span><span>Warmest ${hi.toFixed(0)} °C</span><span>${wet} wet days a year</span><span>Köppen ${l.koppen}</span></div>
          <p>${esc(l.blurb)}</p>${EMPTY ? "" : this.landOf(l.id)}</button>`;
      }).join("")}</div><p class="hint">Climate: ${esc(LOCATIONS[0].source.replace(/"[^"]+"/, "each city's"))}.${EMPTY ? " Spots you pick on the globe use NASA POWER (MERRA-2) monthly climate, AWS Terrain Tiles heights and ESA WorldCover 2021 land cover." : ""}</p>`;
  }

  private mainMenu() {
    const latest = this.saves.latest();
    const cont = this.h.canContinue();
    return `<canvas class="mm-bg" aria-hidden="true"></canvas><div class="main-menu"><div class="mm-title"><h1>${[..."STICKS"].map((ch, i) => `<b style="--i:${i}">${ch}</b>`).join("")}<span>to</span>${[..."STARS"].map((ch, i) => `<b style="--i:${i + 7}">${ch}</b>`).join("")}</h1><p>From one person with nothing to the stars. v${pkgVersion}</p></div>
      <nav class="mm-list">
        <button type="button" class="mm-btn primary" data-act="continue" ${cont ? "" : "disabled"}>Continue${latest && cont ? `<small>${esc(latest.name)} · ${esc(latest.era)} · year ${num(latest.year, "full")}</small>` : ""}</button>
        <button type="button" class="mm-btn" data-act="new">New game</button>
        <button type="button" class="mm-btn" data-go="saves" ${this.saves.list().length ? "" : "disabled"}>Load</button>
        <button type="button" class="mm-btn" data-go="settings">Settings</button>
        <button type="button" class="mm-btn" data-go="credits">Credits</button>
        <button type="button" class="mm-btn" data-act="quit">Quit</button>
      </nav></div>`;
  }

  private pauseMenu() {
    return `<div class="scr-dialog pause" role="dialog" aria-label="Paused"><h2>Paused</h2><nav class="mm-list">
      <button type="button" class="mm-btn primary" data-act="resume">Resume</button>
      <button type="button" class="mm-btn" data-go="save">Save game</button>
      <button type="button" class="mm-btn" data-go="saves">Load game</button>
      <button type="button" class="mm-btn" data-go="settings">Settings</button>
      <button type="button" class="mm-btn" data-go="stats">Statistics</button>
      <button type="button" class="mm-btn" data-go="keys">Keyboard shortcuts</button>
      <button type="button" class="mm-btn" data-act="mainmenu">Main menu</button>
      <button type="button" class="mm-btn" data-act="quit">Quit</button></nav></div>`;
  }

  private field(f: Field) {
    const v = settings[f.key] as unknown;
    const help = f.help ? `<small>${esc(f.help)}</small>` : "";
    const changed = JSON.stringify(v) !== JSON.stringify(DEFAULTS[f.key]);
    const label = `<span class="set-l">${esc(f.label)}${changed ? `<button type="button" class="reset1" data-reset="${f.key}" data-tip="text:Back to default">↺</button>` : ""}${help}</span>`;
    if (f.type === "toggle") return `<label class="set-row">${label}<input type="checkbox" class="switch" data-set="${f.key}" ${v ? "checked" : ""}></label>`;
    if (f.type === "range") return `<label class="set-row">${label}<span class="set-range"><input type="range" data-set="${f.key}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}"><output>${f.fmt ? f.fmt(v as number) : v}</output></span></label>`;
    return `<label class="set-row">${label}<select data-set="${f.key}">${f.options.map(([val, l]) => `<option value="${val}" ${String(val) === String(v) ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
  }

  private settingsPage() {
    const tab = TABS.find((t) => t.id === this.tab) ?? TABS[0];
    let extra = "";
    if (tab.id === "audio") extra = this.musicPlayer();
    if (tab.id === "gameplay") extra = `<h3>Pause the game when…</h3>${Object.entries(PAUSE_LABELS).map(([k, l]) => `<label class="set-row"><span class="set-l">${l}</span><input type="checkbox" class="switch" data-pause="${k}" ${settings.pauseOn[k] ? "checked" : ""}></label>`).join("")}
      <h3>Stop fast time when…</h3>${Object.entries(PAUSE_LABELS).map(([k, l]) => `<label class="set-row"><span class="set-l">${l}</span><input type="checkbox" class="switch" data-warp="${k}" ${settings.warpStopOn[k] ? "checked" : ""}></label>`).join("")}
      <div class="row-gap"><button type="button" data-act="hints">Show the first-run hints again</button></div>`;
    if (tab.id === "interface") {
      const names = this.h.layouts.names();
      extra = `<h3>Panel layouts</h3><p class="hint">Panels remember where you put them. Save an arrangement to switch back to it later.</p>
        <div class="row-gap"><input type="text" class="layout-name" placeholder="Layout name" maxlength="30"><button type="button" data-act="savelayout">Save current layout</button><button type="button" data-act="resetlayout">Reset to default</button></div>
        <div class="layouts">${names.map((n) => `<span class="lay"><button type="button" data-loadlayout="${esc(n)}">${esc(n)}</button><button type="button" class="icon" data-dellayout="${esc(n)}" aria-label="Delete">✕</button></span>`).join("") || `<span class="hint">No saved layouts yet.</span>`}</div>`;
    }
    if (tab.id === "system") {
      extra = `<h3>Version</h3><p class="hint">You're running v${this.h.system.version}.</p><div class="row-gap"><button type="button" data-act="checkupdate">Check for updates</button><span class="tag" id="updstatus"></span></div>
        <h3>Saves folder</h3><p class="hint" id="savesfolder">Every save is also kept as a file, with the previous copy as a backup.</p>
        <h3>Problems</h3><p class="hint">If something goes wrong, this copies what the game knows about it (version, settings, recent errors) so you can paste it to me.</p><div class="row-gap"><button type="button" data-act="debuginfo">Copy debug info</button></div>`;
      void this.h.system.savesFolder().then((p) => { const el = this.el.querySelector("#savesfolder"); if (el && p) el.innerHTML = `Every save is also kept as a file here, with the previous copy as a backup:<br><code>${esc(p)}</code>`; });
    }
    if (tab.id === "controls") extra = `<h3>Keys</h3><p class="hint">Click a key, then press the new one. Esc cancels. Each key can only do one thing.</p>${this.keyTable(true)}`;
    return this.page_("Settings", `<div class="set-wrap"><nav class="set-tabs" role="tablist">${TABS.map((t) => `<button type="button" role="tab" class="${t.id === tab.id ? "on" : ""}" data-settab="${t.id}">${t.label}</button>`).join("")}<span class="grow"></span><button type="button" data-act="resettab">Reset this tab</button></nav>
      <div class="set-list">${tab.fields.map((f) => this.field(f)).join("")}${extra}</div></div>`, true);
  }

  private musicPlayer() {
    const cur = musicPlayer.current(), pin = musicPlayer.pinned();
    const opts = TRACKS.map((t) => `<option value="${t.id}" ${pin === t.id ? "selected" : ""}>${esc(t.name)} · ${SITUATION_NAME[t.situation]} · ${ERA_STYLE[t.era] ?? ""}${t.season >= 0 ? " · " + SEASONS[t.season] : ""}</option>`).join("");
    return `<h3>Music player</h3><p class="hint">${TRACKS.length} pieces, written live by the game so they never play the same way twice. Normally the game picks music for what is happening.</p>
      <div class="player"><div class="now"><span class="k">Now playing</span><b>${cur ? esc(cur.name) : musicPlayer.ready() ? "Silence between pieces" : "Starts after your first click"}</b>${cur ? `<small>${SITUATION_NAME[cur.situation]} · ${ERA_STYLE[cur.era] ?? ""}</small>` : ""}</div>
      <div class="row-gap"><button type="button" data-act="skip">Skip</button><select data-track="1"><option value="">Let the game choose</option>${opts}</select></div></div>`;
  }

  private keyTable(edit: boolean) {
    const groups = [...new Set(ACTIONS.map((a) => a.group))];
    return `<div class="keys">${groups.map((g) => `<section><h4>${g}</h4>${ACTIONS.filter((a) => a.group === g).map((a) => `<div class="key-row"><span>${esc(a.label)}</span>${edit ? `<button type="button" class="kbd ${this.listening === a.id ? "listen" : ""}" data-bind="${a.id}">${this.listening === a.id ? "Press a key…" : esc(pretty(keyFor(a.id)))}</button>${settings.keys[a.id] !== undefined ? `<button type="button" class="icon" data-unbind="${a.id}" data-tip="text:Back to default">↺</button>` : ""}` : `<kbd>${esc(pretty(keyFor(a.id)))}</kbd>`}</div>`).join("")}</section>`).join("")}</div>`;
  }
  private cheatSheet() {
    return `<p class="hint">Mouse: click a resource to send the next free person · click a building to staff it · drag to pan · Shift + drag to select many people · scroll to zoom toward the cursor · right-click to cancel. Change any key in Settings › Controls.</p>${this.keyTable(false)}`;
  }

  private credits() {
    return `<div class="credits"><h3>Sticks to Stars</h3><p>Designed by Z. Built with Claude.</p>
      <p>The orchestra: recordings from the Musyng Kite soundfont, via gleitz/midi-js-soundfonts (CC BY-SA 3.0). The score is composed live as you play.</p>
      <p>Sound effects and the older music are generated live in code with the Web Audio API: ${TRACKS.length} pieces across ${Object.keys(SITUATION_NAME).length} situations, 9 eras and 4 seasons.</p>
      <p>Fonts: Chakra Petch, IBM Plex Sans and IBM Plex Mono (SIL Open Font License).</p>
      <p>The Earth: heights from AWS Terrain Tiles (Mapzen; SRTM, GMTED2010, ETOPO1 and others), land cover and water from ESA WorldCover 2021 (© ESA WorldCover project, CC BY 4.0), climate from NASA POWER (MERRA-2 monthly means). Detail below 10 km is generated.</p>
      <p>Made with Tauri, Vite and TypeScript.</p></div>`;
  }

  private savesPage(saving: boolean) {
    const q = this.saveQ.toLowerCase();
    let list = this.saves.list().filter((m) => !q || m.name.toLowerCase().includes(q) || m.era.toLowerCase().includes(q));
    const by = this.saveSort;
    list = list.sort((a, b) => by === "name" ? a.name.localeCompare(b.name) : by === "playtime" ? b.playtime - a.playtime : by === "year" ? b.year - a.year : b.updated - a.updated);
    const groups: [string, SaveMeta[]][] = [["Your saves", list.filter((m) => m.kind === "manual")], ["Quicksave", list.filter((m) => m.kind === "quick")], ["Autosaves", list.filter((m) => m.kind === "auto")]];
    const card = (m: SaveMeta) => `<div class="save ${m.kind}">
      <div class="thumb">${m.thumb ? `<img src="${m.thumb}" alt="">` : `<span>No picture</span>`}</div>
      <div class="save-info">${this.renaming === m.id ? `<input type="text" data-rename-input="${m.id}" value="${esc(m.name)}" maxlength="60">` : `<b>${esc(m.name)}</b>`}
        <span>${EMPTY && m.place ? `${esc(m.place)} · day ${num(m.day ?? 1, "full")}` : `${esc(m.era)} era · year ${num(m.year, "full")}`} · ${m.people} ${m.people === 1 ? "person" : "people"} · level ${m.level}</span>
        <small>${when(m.updated)} · played ${duration(m.playtime)} · ${Math.ceil(m.bytes / 1024)} KB</small></div>
      <div class="save-acts">${saving && m.kind === "manual" ? `<button type="button" class="primary" data-overwrite="${m.id}">Save here</button>` : `<button type="button" class="primary" data-load="${m.id}">Load</button>`}
        <button type="button" class="icon" data-renamebtn="${m.id}" data-tip="text:Rename">✎</button>
        <button type="button" class="icon" data-dup="${m.id}" data-tip="text:Duplicate">⧉</button>
        <button type="button" class="icon" data-export="${m.id}" data-tip="text:Export to a file">⤓</button>
        <button type="button" class="icon danger" data-del="${m.id}" data-tip="text:Delete">✕</button></div></div>`;
    if (EMPTY) { // restart #11: three slots of your own, then the autosaves (one a game day) and the quicksave
      const mine = list.filter((m) => m.kind === "manual" && !!m.classic === CLASSIC);
      const slots = [1, 2, 3].map((n) => { const m = mine.find((x) => x.slot === n); return m ? card(m).replace(saving ? `data-overwrite="${m.id}"` : "", saving ? `data-slot="${n}"` : "") : `<div class="save empty-slot"><div class="thumb"><span>Empty</span></div><div class="save-info"><b>Slot ${n}</b><span>Nothing saved here yet</span></div><div class="save-acts">${saving ? `<button type="button" class="primary" data-slot="${n}">Save here</button>` : ""}</div></div>`; }).join("");
      const other = mine.filter((m) => !m.slot);
      return this.page_(saving ? "Save game" : "Load game", `
        <p class="hint">Three slots of your own. The game also saves itself every game day, and when you quit.</p>
        <h3>Your slots</h3><div class="saves">${slots}</div>
        ${other.length ? `<h3>Older saves <small>${other.length}</small></h3><div class="saves">${other.map(card).join("")}</div>` : ""}
        ${groups.slice(1).map(([t, g]) => g.length ? `<h3>${t === "Autosaves" ? "Autosaves (every game day)" : t} <small>${g.length}</small></h3><div class="saves">${g.map(card).join("")}</div>` : "").join("")}
        <div class="row-gap"><span class="grow"></span><label class="btn-like">Import a save file<input type="file" accept=".json,.sts,application/json" class="import" hidden></label></div>`, true);
    }
    return this.page_(saving ? "Save game" : "Load game", `
      ${saving ? `<div class="row-gap save-new"><input type="text" class="new-save-name" placeholder="Name this save" maxlength="60" value="${esc(defaultName())}"><button type="button" class="primary" data-act="savenew">Save</button></div>` : ""}
      <div class="row-gap"><input type="search" class="save-search" placeholder="Search saves" value="${esc(this.saveQ)}"><select class="save-sort">${[["updated", "Newest first"], ["name", "Name"], ["playtime", "Longest played"], ["year", "Furthest year"]].map(([v, l]) => `<option value="${v}" ${by === v ? "selected" : ""}>${l}</option>`).join("")}</select>
      <span class="grow"></span><label class="btn-like">Import a save file<input type="file" accept=".json,.sts,application/json" class="import" hidden></label></div>
      <p class="hint">Saves are kept inside the game. Export one to keep a copy as a file, or to move it to another computer.</p>
      ${groups.map(([t, g]) => g.length ? `<h3>${t} <small>${g.length}</small></h3><div class="saves">${g.map(card).join("")}</div>` : "").join("") || `<p class="hint">No saves yet.</p>`}`, true);
  }

  private click(e: MouseEvent) {
    const t = e.target as HTMLElement;
    if (t === this.el && this.page !== "main") { this.back(); return; }
    const b = t.closest<HTMLElement>("button");
    if (!b) return;
    const d = b.dataset;
    uiSound("click");
    if (d.go === "back") { this.back(); return; }
    if (d.go) { this.renaming = null; this.show(d.go); return; }
    if (d.settab) { this.tab = d.settab; this.listening = null; this.render(); return; }
    if (d.confirm) { const cb = this.confirmCb; this.confirmCb = null; this.back(); cb?.(); return; }
    if (d.reset) { resetSettings([d.reset as keyof Settings]); this.render(); return; }
    if (d.bind) { this.listening = d.bind; this.render(); return; }
    if (d.unbind) { rebind(d.unbind, null); this.render(); return; }
    if (d.loadlayout) { this.h.layouts.load(d.loadlayout); return; }
    if (d.dellayout) { this.h.layouts.remove(d.dellayout); this.render(); return; }
    if (d.load) { const id = d.load; this.close(); this.h.loadSave(id); return; }
    if (d.slot) { const n = Number(d.slot), m = this.saves.slot(n); const go = () => { this.h.saveSlot(n); this.render(); }; if (m) this.confirm(`Save over slot ${n} (day ${m.day ?? "?"})?`, "Save here", go); else go(); return; }
    if (d.overwrite) { const m = this.saves.get(d.overwrite); if (m) this.confirm(`Overwrite “${m.name}”?`, "Overwrite", () => { this.h.saveAs(m.name); this.saves.remove(m.id); this.render(); }); return; }
    if (d.renamebtn) { this.renaming = d.renamebtn; this.render(); return; }
    if (d.dup) { this.saves.duplicate(d.dup); this.render(); return; }
    if (d.export) { const txt = this.saves.exportText(d.export), m = this.saves.get(d.export); if (txt && m) download(`${m.name.replace(/[^\w -]+/g, "")}.sts.json`, txt); return; }
    if (d.del) { const m = this.saves.get(d.del); if (m) this.confirm(`Delete “${m.name}”? This can't be undone.`, "Delete", () => { this.saves.remove(m.id); this.render(); }); return; }
    switch (d.act) {
      case "continue": this.close(); this.h.continueGame(); break;
      case "new": this.show("newgame"); break;
      case "startat": { const loc = b.dataset.loc!; const go = () => { this.stack = []; this.close(); this.h.newGame(loc); }; if (this.h.hasGame()) this.confirm("Start a new game? Your current colony stays in its autosaves.", "Start here", go); else go(); break; }
      case "resume": this.close(); break;
      case "mainmenu": this.stack = []; this.show("main"); this.stack = []; break;
      case "quit": this.confirm("Quit the game? It saves first.", "Quit", () => this.h.quit()); break;
      case "skip": musicPlayer.skip(); setTimeout(() => this.render(), 300); break;
      case "checkupdate": { const s = this.el.querySelector("#updstatus"); if (s) s.textContent = "Checking…"; void this.h.system.checkUpdate().then((m) => { if (s) s.textContent = m; }); break; }
      case "debuginfo": { void navigator.clipboard?.writeText(this.h.system.debugInfo()).then(() => { b.textContent = "Copied"; }, () => { b.textContent = "Couldn't copy"; }); break; }
      case "hints": this.h.resetHints(); b.textContent = "Hints will show again"; break;
      case "resettab": { const tab = TABS.find((x) => x.id === this.tab)!; resetSettings(tab.fields.map((f) => f.key)); if (tab.id === "controls") for (const a of ACTIONS) rebind(a.id, null); this.render(); break; }
      case "savelayout": { const n = this.el.querySelector<HTMLInputElement>(".layout-name")?.value.trim(); if (n) { this.h.layouts.save(n); this.render(); } break; }
      case "resetlayout": this.h.layouts.reset(); break;
      case "savenew": { const n = this.el.querySelector<HTMLInputElement>(".new-save-name")?.value.trim() || defaultName(); this.h.saveAs(n); this.render(); break; }
    }
  }

  private input(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.dataset.set && t.type === "range") {
      const k = t.dataset.set as keyof Settings;
      set(k, Number(t.value) as never);
      const f = TABS.flatMap((x) => x.fields).find((x) => x.key === k);
      const out = t.parentElement!.querySelector("output");
      if (out && f && f.type === "range") out.textContent = f.fmt ? f.fmt(Number(t.value)) : t.value;
    }
    if (t.classList.contains("save-search")) { this.saveQ = t.value; this.render(); const s = this.el.querySelector<HTMLInputElement>(".save-search")!; s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }

  private change(e: Event) {
    const t = e.target as HTMLInputElement;
    const d = t.dataset;
    if (d.set) {
      const k = d.set as keyof Settings, def = DEFAULTS[k];
      const v = t.type === "checkbox" ? t.checked : typeof def === "number" ? Number(t.value) : t.value;
      set(k, v as never);
      if (t.type !== "range") this.render();
    }
    if (d.pause) setIn("pauseOn", d.pause, t.checked);
    if (d.warp) setIn("warpStopOn", d.warp, t.checked);
    if (d.track !== undefined) { if (t.value) musicPlayer.choose(t.value); else musicPlayer.unpin(); setTimeout(() => this.render(), 300); }
    if (d.renameInput) { this.saves.rename(d.renameInput, t.value); this.renaming = null; this.render(); }
    if (t.classList.contains("save-sort")) { this.saveSort = t.value as typeof this.saveSort; this.render(); }
    if (t.classList.contains("import") && t.files?.[0]) {
      t.files[0].text().then((txt) => { const m = this.saves.importText(txt); if (!m) alertBox(this.el, "That file isn't a Sticks to Stars save."); this.render(); });
    }
  }
}

function defaultName() { return `Colony ${new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" })}`; }
function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function alertBox(root: HTMLElement, msg: string) {
  const p = document.createElement("p"); p.className = "hint bad"; p.textContent = msg;
  root.querySelector(".scr-body")?.prepend(p);
}

/** v0.103: the river's year in a few words: when it runs high and low */
/** v0.113: what the rock underneath could give for geothermal power */
function heatBelow(id: string) { const r = reservoirOf(id); return `${r.tC} °C at ${r.depthKm} km: ${r.tC >= FLASH_MIN ? "steam for power" : r.tC >= BINARY_MIN ? "power only with a binary plant" : "warm water, no power"}`; }
function riverYear(id: string) {
  const r = REGIME[id];
  if (!r) return "steady";
  const hi = r.indexOf(Math.max(...r)), lo = r.indexOf(Math.min(...r));
  return `high in ${MONTHS[hi]}, low in ${MONTHS[lo]}${id === "outback" ? " (dry sand most of the year)" : id === "taiga" ? " (under ice all winter)" : ""}`;
}
