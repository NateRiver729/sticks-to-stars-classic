import { LEAF_KG, LOAD_OF, XP } from "../world/gather";
import { SHELTER } from "../world/shelter";
import { CLASSIC, EMPTY } from "../core/mode";
import { BURN_KGH, FIRE_COST, KINDLING, LAY_MIN, STICK_KG, STIFF_SLOW } from "../world/fire";
// The interface over the surface views, built on dockable panels:
//   Colony (stock, people, build), Selection, Tracker, Build queue, Chronicle, Notifications, Encyclopedia,
// plus the hotbar, minimap and hover info. rebuild() redraws lists when unlocks change; refresh() updates
// numbers a few times a second and only touches the page where something changed.
import { PASTURE_HEAD } from "../science/herd";
import { MATERIAL } from "../science/materials";
import { KWH_PER_KG, PLANT_KW, SWU_KWH, feedPerKg, swuPerKg } from "../science/fission";
import { absorption, clayOf, kilnC, potLife, ware } from "../science/ceramics";
import { cokeQuality, rankOf } from "../science/coal";
import { cutRate, FIRE_WOOD_PER_M } from "../science/rocks";
import { nutsOf, floraOf, herdOf, hutOf } from "../data/fauna";
import { mediumOf } from "../data/writing";
import { coldSpell, daysLong, daysText, toneOf, type Tone } from "../game/outlook";
import { forecastSkill, forecastWeather } from "../game/forecast";
import { lunarDaysToTurn } from "../world/world";
import { KNAP, knapName } from "../science/rocks";
import { DISEASE, DISEASES, DOSE } from "../science/disease";
import { HALL, KROLL } from "../science/lightmetals";
import { ARC, DIE_CM2, SIEMENS, WAFER_YIELD, nines } from "../science/semiconductors";
import { TUBE_KG, addTime, computeKnowledge, downtime, effectiveAdds } from "../science/electronics";
import { VEHICLE, VEHICLES } from "../data/vehicles";
import { CRR, topSpeed } from "../science/vehicles";
import { MINING } from "../data/mining";
import { BATTERY, POWER_USE, REACH } from "../data/power";
import { DESIGNS, LESSON, WORN, partOf } from "../data/machines";
import { BUILD_MATERIAL, STRUCTURE, STRUCTURE_NAME } from "../data/construction";
import { CROP, CROPS, cropKnown, saltFactor } from "../data/crops";
import { HYV, canSow, expectedYield, nutrientFactor, reapWork, tillWork, waterFactor } from "../world/farming";
import { aquiferOf } from "../data/water";
import { oreGradeText, KIND_NAME } from "../science/rocks";
import { MINERAL } from "../science/minerals";
import { BUILDING, BUILDINGS } from "../data/buildings";
import { iconFor } from "./questtree";
import { NODE_KIND } from "../data/nodes";
import { ERAS, RESOURCES, RESOURCE_NAME } from "../data/resources";
import { TECHS } from "../data/techs";
import { ROAD_BY_KEY } from "../data/roads";
import type { Amounts, Job, ResourceId } from "../data/types";
const amountsText = (a: Partial<Record<string, number>>) => Object.entries(a).map(([k, v]) => `${num(v!)} ${lower(k as ResourceId)}`).join(", ");
const TECH_NAME = Object.fromEntries(TECHS.map((t) => [t.id, t.name.toLowerCase()])) as Record<string, string>;
import { EARTH_RECOVERY, FOOD_PER_PERSON, POLLUTION_DAMAGE } from "../game/game";
import { RESOURCE_COLOR } from "../render/sprites";
import type { Renderer } from "../render/renderer";
import type { Colony } from "../world/colony";
import { JOB, BUFFER, VACCINATE_MIN, type PlacedBuilding, type Unit } from "../world/world";
import { aAn, esc, num, rate } from "../core/format";
import { keyFor, pretty } from "../core/keys";
import { settings } from "../core/settings";
import { VirtualTable } from "../core/table";
import { PanelManager, type Panel } from "./panels";
import type { Notifier } from "./notify";
import { Codex } from "./codex";
import { Almanac } from "./almanac";
import { Planner, type PlannerTab } from "./planner";
import { nextGoal } from "../game/mainline";
import { QUEST, QUESTS, isDone, isOpen, progress } from "../game/questbook";
import { MAIN_LINE } from "../game/firsthour";
import { IDEAS, ideaProgress, nextIdea } from "../world/ideas";
import { currentPage, prestigeOf } from "../game/questpages";
import { PeriodicTable } from "./ptable";
import { DAY, growthAt, locationOf, moment, MONTHS } from "../core/calendar";
import { iceLoss } from "../science/ice";
import { SOLAR_PEAK, sunSine } from "../science/renewables";
import { BINARY_MIN, reservoirOf } from "../science/geothermal";
import { ICE, iceBears } from "../science/ice";
import { lampFor } from "../data/lighting";
import { COLD_SHORT_P, acidYield, thomasMeal } from "../science/steel";
import { SMOG, STACK_H, TALL_STACK_M, airWord, compass } from "../science/air";
import { FLASH_DENSITY } from "../science/lightning";

const $ = (id: string) => document.getElementById(id)!;
export const fmt = (n: number) => num(n);
export const fmtYear = (y: number) => Math.floor(y).toLocaleString("en-US");
const lower = (k: string) => RESOURCE_NAME[k as ResourceId].toLowerCase();
const perSec = (a: Amounts) => Object.entries(a).map(([k, v]) => `${v} ${lower(k)}`).join(" + ");

export function costHTML(r: Record<ResourceId, number>, c: Amounts) {
  return Object.entries(c)
    .map(([k, v]) => `<span class="${r[k as ResourceId] >= v! ? "" : "short"}" data-tip="res:${k}">${RESOURCE_NAME[k as ResourceId]} ${num(r[k as ResourceId])}/${num(v!)}</span>`)
    .join(" · ");
}

export function doing(u: Unit) {
  const job = u.job ? JOB[u.job] : undefined;
  if (u.state === "sleep") return (u.sick ?? 0) > 0 ? "Sick in bed" : (u.injured ?? 0) > 0 ? "Resting an injury" : u.ailing === "cold" ? "Asleep, shivering" : "Asleep";
  if (u.then === "sleep") return (u.injured ?? 0) > 0 ? "Hurt: going to rest" : "Going to bed";
  if (u.chore) { const c = { lay: ["Going to lay the campfire", "Laying the campfire"], light: ["Going to light the fire", "Spinning the hand drill"], feed: ["Fetching sticks for the fire", "Putting sticks on the fire"], build: ["Going to build", "Building"] }[u.chore]; return c[u.state === "chore" ? 1 : 0]; } // restart #6/#7
  const stiff = (u.stiff ?? 0) > 0.1 ? " (stiff from the cold night)" : "";
  if (!job) return (u.state === "walk" ? "Walking" : "Idle") + stiff;
  if (u.stranded) return `Needs a ${BUILDING[job.stations![0]].name.toLowerCase()}`;
  if (u.carry) return `${u.carry.hauled ? "Hauling" : "Carrying"} ${num(u.carry.amt)} ${lower(u.carry.res)}`;
  if (job.hauls) return u.state === "walk" ? "Going to pick up goods" : "Looking for goods to haul";
  if (u.state === "work") return "Working";
  if (u.state === "repair") return u.timer > 0 ? "Mending a building" : "Waiting for materials to mend with";
  if (u.state === "station") return u.waiting === "full" ? "Output full: needs a hauler" : u.waiting === "heat" ? "Furnace not hot enough" : u.waiting === "season" ? (u.job === "beekeeper" ? "The bees aren't flying: too cold, too wet or nothing in flower" : u.job === "aeronaut" ? "Grounded: too windy, foggy or stormy to go up" : "Waiting for sowing weather") : u.waiting === "flooded" ? "Bailing out the flooded mine" : u.waiting === "exhausted" ? "The mine is worked out" : u.waiting === "inputs" && u.job === "engineman" ? "No fuel for the boiler" : u.waiting === "fitting" ? "Fitting a new part" : u.waiting === "power" ? "No power for the machines" : u.waiting === "debugging" ? "Finding a failed part" : u.waiting === "tubes" ? "A tube failed: none in stock" : u.waiting === "noherd" ? "No animals: none were tamed here" : u.job === "engineman" ? "Firing the boiler" : u.waiting === "growing" ? "Watching the crop grow" : u.timer > 0 ? "Working" : "Waiting for materials";
  return "Walking";
}

const AIL: Record<string, string> = { hungry: "Starving", cold: "Freezing", injured: "Injured", breathless: "No air!", thirsty: "Thirsty", scurvy: "Scurvy", sick: "Dysentery" };
/** A small health bar with what is wrong, for lists and the selection panel. */
export function healthHTML(u: Unit) {
  const hp = Math.max(0, u.hp), col = hp > 60 ? "var(--good)" : hp > 30 ? "var(--warn)" : "var(--bad)";
  const why = [u.ailing ? AIL[u.ailing] : "", u.rest < 0.2 ? "Exhausted" : "", u.warm < 0.4 && u.ailing !== "cold" ? "Cold" : ""].filter(Boolean).join(", ");
  return `<span class="hpbar" data-tip="text:Health ${Math.round(hp)}%${why ? ` · ${why}` : ""} · Rest ${Math.round(u.rest * 100)}% · Warmth ${Math.round(u.warm * 100)}%"><i style="width:${hp}%;background:${col}"></i></span>${why ? `<small class="ail">${why}</small>` : ""}`;
}

/** What the HUD asks the game to do. main.ts supplies these so every order can be undone. */
export interface HudActions {
  select(u: Unit | null): void;
  selectMany(us: Unit[]): void;
  openBuilding(b: PlacedBuilding): void;
  place(kind: string): void;
  /** start laying roads ("gravel", "paved") or digging them up ("remove"); null stops */
  road(kind: string | null): void;
  setJob(u: Unit, job: string | null): void;
  assign(u: Unit, b: PlacedBuilding): void;
  demolish(b: PlacedBuilding): void;
  copyStaff(b: PlacedBuilding): void;
  pasteStaff(b: PlacedBuilding): void;
  fillAll(kind: string): void;
  lookAt(x: number, y: number): void;
  nextIdle(): void;
  /** open the quest book at a quest */
  quest(id: string): void;
  selectIdle(): void;
  nextStalled(): void;
  codex(key: string): void;
  queueMove(from: number, to: number): void;
  queueRemove(i: number): void;
  queueClear(): void;
  /** open the tech tree on a technology */
  tech(id: string): void;
}

export interface Pin { kind: "res" | "bld" | "tech"; id: string }
export interface QueueItem { kind: string; x: number; y: number; surface: "earth" | "moon" }

/** v0.326: lines in "What now"; more than this reads as a wall */
export const GOALS_MAX = 4;
export class Hud {
  /** the building whose panel is open, if any */
  building: PlacedBuilding | null = null;
  panels: PanelManager;
  colonyP: Panel; selP: Panel; trackP: Panel; queueP: Panel; logP: Panel; alertsP: Panel; codexP: Panel; mapP: Panel; goalsP: Panel; almanacP: Panel; tableP: Panel; plannerP: Panel;
  codex: Codex;
  almanac: Almanac;
  planner: Planner;
  table: PeriodicTable;
  /** why fast time stopped (filled by main) */
  warpLog: { when: string; why: string }[] = [];
  pins: Pin[] = [];
  favorites: string[] = [];
  queue: QueueItem[] = [];
  clipboard: string | null = null;
  /** resource → samples every few seconds, for trend arrows and small graphs */
  hist: Partial<Record<ResourceId, number[]>> = {};
  private people: VirtualTable<Unit>;
  private keys: Record<string, string> = {};
  private stockQ = "";
  private buildQ = "";

  constructor(private c: Colony, private r: Renderer, private act: HudActions, private notes: Notifier) {
    this.panels = new PanelManager($("dock-left"), $("dock-right"), $("floating"), $("dock-preview"));
    const P = this.panels;
    this.colonyP = P.add({ id: "colony", title: "Colony", tabs: [{ id: "stock", label: "Stock" }, { id: "people", label: "People" }, { id: "build", label: "Build" }], initial: { dock: "right", order: 0, weight: 1.6 }, closable: false });
    this.selP = P.add({ id: "sel", title: "Selected", initial: { dock: "right", order: 1, weight: 1 } });
    this.trackP = P.add({ id: "tracker", title: "Tracker", initial: { dock: "left", order: 1, weight: 0.5 } });
    this.queueP = P.add({ id: "queue", title: "Build queue", initial: { dock: "left", order: 1, weight: 0.8, open: false } });
    this.logP = P.add({ id: "log", title: "Chronicle", initial: { dock: "right", order: 2, weight: 0.6 } });
    this.goalsP = P.add({ id: "goals", title: "What now", initial: { dock: "left", order: 0, weight: 1.2 } });
    this.mapP = P.add({ id: "minimap", title: "Map", initial: { dock: "left", order: 3, weight: 0.85 }, minW: 180, minH: 180 });
    this.alertsP = P.add({ id: "alerts", title: "Notifications", initial: { dock: "float", x: 380, y: 70, w: 380, h: 480, open: false } });
    this.codexP = P.add({ id: "codex", title: "Encyclopedia", initial: { dock: "float", x: 300, y: 80, w: 720, h: 560, open: false }, minW: 480, minH: 320 });
    this.almanacP = P.add({ id: "almanac", title: "Almanac", tabs: [{ id: "cal", label: "Calendar" }, { id: "sky", label: "Sky" }], initial: { dock: "float", x: 420, y: 70, w: 380, h: 600, open: false }, minW: 300, minH: 360 });
    this.tableP = P.add({ id: "ptable", title: "Periodic table", initial: { dock: "float", x: 160, y: 90, w: 940, h: 560, open: false }, minW: 620, minH: 380 });

    this.colonyP.body.innerHTML = `<div class="tabpane" data-pane="stock"><div class="pane-tools"><input type="search" class="stock-q" placeholder="Filter resources" aria-label="Filter resources"><span class="tag" data-tip="text:Change this in Settings › Interface">per ${settings.rateUnit === "s" ? "second" : settings.rateUnit === "min" ? "minute" : settings.rateUnit === "h" ? "hour" : "day"}</span></div><div class="warn" id="warn"></div><div class="stock" id="res"></div></div>
      <div class="tabpane" data-pane="people"><div class="pane-tools"><button type="button" data-act="nextIdle" data-tip="text:Jump to the next person without a job (${pretty(keyFor("nextIdle"))})">Next idle</button><button type="button" data-act="selectIdle" data-tip="text:Select everyone without a job (${pretty(keyFor("selectIdle"))})">Select idle</button><span class="tag" id="idlecount"></span></div><div class="dayband" id="dayband" hidden></div><div class="dayband gearband" id="gearband" hidden></div><div class="people-table"></div><div class="dayband nextband" id="nextband"></div></div>
      <div class="tabpane" data-pane="build"><div class="pane-tools"><input type="search" class="build-q" placeholder="Filter buildings" aria-label="Filter buildings"></div><p class="hint">Pick a building, then click the map. Shift keeps placing. If you can't afford it yet, it joins the build queue and goes up when the materials arrive. ☆ adds it to the hotbar.</p><div class="list" id="builds"></div></div>`;
    this.people = new VirtualTable<Unit>([
      { key: "name", label: "Name", width: "minmax(0,1fr)", value: (u) => u.name, html: (u) => `<span class="dot" style="background:${u.job ? JOB[u.job].color : "#5d6070"}"></span> ${esc(u.name)}` },
      { key: "job", label: "Job", width: "minmax(0,1fr)", value: (u) => (u.job ? JOB[u.job].name : "Free"), html: (u) => (u.job ? `<span data-tip="job:${u.job}">${JOB[u.job].name}</span>` : `<span class="idle">Free</span>`) },
      { key: "hp", label: "Health", width: "70px", value: (u) => u.hp, html: (u) => healthHTML(u) },
      { key: "doing", label: "Doing", width: "minmax(0,1.2fr)", value: (u) => doing(u) },
    ], [], { placeholder: "Search people", sort: "name" });
    this.people.rowClass = (u) => (this.r.selected === u || this.r.multi.has(u) ? "on" : "");
    this.people.onRowClick = (u) => { this.act.select(u); this.act.lookAt(u.x, u.y); };
    this.colonyP.body.querySelector(".people-table")!.appendChild(this.people.el);
    this.colonyP.onTab = (t) => this.showTab(t);
    this.alertsP.body.innerHTML = `<div class="ncenter"></div>`;
    this.notes.bind(this.alertsP.body.querySelector(".ncenter")!);
    this.alertsP.onOpen = () => { this.notes.render(this.alertsP.body.querySelector(".ncenter")!); };
    this.codex = new Codex(this.codexP.body, () => this.c.game);
    this.plannerP = P.add({ id: "planner", title: "Planner", tabs: [{ id: "plan", label: "Plan" }, { id: "flows", label: "Flows" }, { id: "bottle", label: "Bottlenecks" }, { id: "stats", label: "Statistics" }, { id: "atlas", label: "Atlas" }], initial: { dock: "float", x: 260, y: 80, w: 620, h: 520, open: false }, minW: 380, minH: 300 });
    this.planner = new Planner(this.plannerP.body, () => this.c, (k) => this.act.codex(k));
    this.plannerP.onTab = (t) => this.planner.show(t as PlannerTab);
    this.almanac = new Almanac(this.almanacP.body, () => this.c, () => this.warpLog);
    this.almanacP.onTab = (t) => this.almanac.show(t as "cal" | "sky");
    this.table = new PeriodicTable(this.tableP.body, () => this.c.game, (key: string) => this.act.codex(key));
    this.codex.onTable = () => this.tableP.open();
    this.logP.body.innerHTML = `<div class="chron" id="log"></div>`;
    this.queueP.body.innerHTML = `<div class="queue" id="queue"></div>`;
    this.trackP.body.innerHTML = `<div class="tracker" id="tracker"></div>`;
    this.selP.body.innerHTML = `<div class="selected" id="selected"></div>`;
    this.goalsP.body.innerHTML = `<div class="goals" id="goals"></div>`;
    document.getElementById("nextgoal")?.addEventListener("click", (e) => {
      const [k, id] = ((e.currentTarget as HTMLElement).dataset.go ?? "").split(":");
      if (k === "tech") this.act.tech(id); else if (k === "mission") document.getElementById("vt-missions")?.click();
    });
    this.goalsP.body.addEventListener("click", (e) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-goal]"); if (!el) return;
      const [k, id] = el.dataset.goal!.split(":");
      if (k === "qa") { this.questAct(el.dataset.goal!.slice(3)); return; }
      if (k === "ideas") { this.act.tech(""); return; }
      if (k === "fire") { const b = this.w.fireSpot; if (b) this.act.lookAt(b.x + 0.5, b.y + 0.5); return; }
      if (k === "quest") this.act.quest(el.dataset.goal!.slice(6));
      else if (k === "tech") this.act.tech(id);
      else if (k === "build") this.act.place(id);
      else if (k === "idle") this.act.nextIdle();
      else if (k === "job") { const st = JOB[id]?.stations, b = st && this.w.buildings.find((x) => st.includes(x.kind)); if (b) { this.act.openBuilding(b); this.act.lookAt(b.x + 1, b.y + 1); } else this.act.codex(`job:${id}`); } // v0.152: open the floor to staff it
      else if (k === "node") this.act.codex(`node:${id}`);
      else if (k === "inq") { this.g.holdInquiry(Number(id)); this.renderGoals(); }
    });
    // the minimap lives in a window like everything else, so it goes wherever the layout puts it
    const box = $("minimapbox"), cv = $("minimap") as HTMLCanvasElement;
    this.mapP.body.classList.add("map-body");
    this.mapP.body.appendChild(box);
    box.classList.remove("ui"); // the window is already scaled: scaling again would double it
    const fit = () => {
      const b = this.mapP.body, bm = $("bookmarks").offsetHeight + 14;
      const side = Math.max(40, Math.floor(Math.min(b.clientWidth - 12, b.clientHeight - bm)));
      cv.style.width = cv.style.height = side + "px";
      box.style.maxHeight = b.clientHeight - 12 + "px";
      const px = Math.min(720, Math.round(side * Math.min(2, devicePixelRatio || 1)));
      if (cv.width !== px) { cv.width = px; cv.height = px; }
    };
    new ResizeObserver(() => requestAnimationFrame(fit)).observe(this.mapP.body);
    addEventListener("resize", () => requestAnimationFrame(fit));
    this.mapP.onOpen = () => requestAnimationFrame(fit);
    P.init();
    this.showTab(this.colonyP.tab);
    this.almanac.show((this.almanacP.tab as "cal" | "sky") ?? "cal");
    this.planner.show((this.plannerP.tab as PlannerTab) || "plan");
    try {
      const saved = JSON.parse(localStorage.getItem("sts-hud") ?? "{}");
      this.pins = saved.pins ?? (EMPTY ? [] : [{ kind: "res", id: "food" }, { kind: "res", id: "knowledge" }]);
      this.favorites = saved.favorites ?? [];
    } catch { this.pins = []; }

    this.colonyP.body.addEventListener("input", (e) => {
      const t = e.target as HTMLInputElement;
      if (t.classList.contains("stock-q")) { this.stockQ = t.value; this.keys.res = ""; this.refresh(); }
      if (t.classList.contains("build-q")) { this.buildQ = t.value; this.rebuild(); }
    });
    for (const p of [this.colonyP, this.selP, this.trackP, this.queueP]) p.body.addEventListener("click", (e) => this.click(e));
    this.codexP.body.addEventListener("click", (e) => { const pin = (e.target as HTMLElement).closest<HTMLElement>("[data-pinkey]"); if (pin) this.togglePin(pin.dataset.pinkey!); });
    this.dragQueue();
  }

  private get w() { return this.r.current; }
  private get g() { return this.c.game; }

  persist() { try { localStorage.setItem("sts-hud", JSON.stringify({ pins: this.pins, favorites: this.favorites })); } catch { /* ignore */ } }

  private showTab(t: string) {
    this.colonyP.body.querySelectorAll<HTMLElement>(".tabpane").forEach((p) => (p.hidden = p.dataset.pane !== t));
    if (t === "people") requestAnimationFrame(() => this.people.requery());
  }

  togglePin(key: string) {
    const [kind, id] = key.split(":") as [Pin["kind"], string];
    const i = this.pins.findIndex((p) => p.kind === kind && p.id === id);
    if (i >= 0) this.pins.splice(i, 1); else this.pins.push({ kind, id });
    this.persist(); this.keys.track = ""; this.keys.res = ""; this.refresh();
  }
  isPinned(kind: string, id: string) { return this.pins.some((p) => p.kind === kind && p.id === id); }
  toggleFavorite(id: string) {
    const i = this.favorites.indexOf(id);
    if (i >= 0) this.favorites.splice(i, 1); else if (this.favorites.length < 8) this.favorites.push(id);
    this.persist(); this.rebuild();
  }
  /** Hotbar slots: favourites first, then the newest unlocked buildings. */
  hotbarSlots() {
    const w = this.w, g = this.g;
    const ok = (id: string) => { const b = BUILDING[id]; return b && b.max !== 0 && b.surface === w.surface && g.has(b.requires); };
    const slots = this.favorites.filter(ok);
    const auto = BUILDINGS.filter((b) => ok(b.id) && !slots.includes(b.id)).reverse();
    while (slots.length < 8 && auto.length) slots.push(auto.shift()!.id);
    return slots;
  }

  private click(e: MouseEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>("button, [data-cx]");
    if (!el) return;
    const d = el.dataset, w = this.w;
    if (d.cx) { this.act.codex(d.cx); return; }
    if (d.pin) { e.stopPropagation(); this.togglePin(d.pin); return; }
    if (d.fav) { e.stopPropagation(); this.toggleFavorite(d.fav); return; }
    if (d.act === "nextIdle") return this.act.nextIdle();
    if (d.act === "selectIdle") return this.act.selectIdle();
    if (d.act === "qclear") return this.act.queueClear();
    if (d.qdel) return this.act.queueRemove(Number(d.qdel));
    if (d.close) { this.act.select(null); return; }
    if (d.track) { const [k, id] = d.track.split(":"); if (k === "bld") { const b = w.buildings.find((x) => x.kind === id); if (b) { this.act.openBuilding(b); this.act.lookAt(b.x + 1, b.y + 1); } } else this.act.codex(d.track); return; }
    if (d.u) { const u = w.units.find((x) => x.id === Number(d.u)); if (u) { this.act.select(u); this.act.lookAt(u.x, u.y); } return; }
    const b = this.building;
    if (d.keep) { const u = this.r.selected; if (u) w.keepAt(u); this.refresh(); return; }
    if (d.work !== undefined) {
      const many = this.r.multi.size ? [...this.r.multi] : this.r.selected ? [this.r.selected] : [];
      for (const u of many) if (w.units.includes(u)) this.act.setJob(u, d.work || null);
    } else if (b && d.unassign) {
      const u = w.units.find((x) => x.id === Number(d.unassign));
      if (u) this.act.setJob(u, null);
    } else if (b && (d.assign || d.addnext)) {
      const u = d.assign ? w.units.find((x) => x.id === Number(d.assign)) : w.workers.filter((x) => !x.job).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))[0];
      if (u) this.act.assign(u, b);
    } else if (b && d.part) { const [slot, opt] = d.part.split(":"); w.setPart(b, slot, opt); }
    else if (b && d.bact === "demolish") this.act.demolish(b);
    else if (b && d.bact === "copy") this.act.copyStaff(b);
    else if (b && d.bact === "paste") this.act.pasteStaff(b);
    else if (b && d.bact === "fillall") this.act.fillAll(b.kind);
    else if (d.road) { this.act.road(this.r.road === d.road ? null : d.road); this.rebuild(); return; }
    else if (b && d.recipe !== undefined) { b.recipe = d.recipe || undefined; w.autoPick.delete(b.uid); }
    else if (d.b) this.act.place(d.b);
    this.refresh();
  }

  /** Drag rows of the build queue to reorder them. */
  private dragQueue() {
    const box = this.queueP.body;
    let from = -1;
    box.addEventListener("dragstart", (e) => { const r = (e.target as HTMLElement).closest<HTMLElement>("[data-qi]"); if (r) { from = Number(r.dataset.qi); r.classList.add("dragging"); e.dataTransfer!.effectAllowed = "move"; } });
    box.addEventListener("dragover", (e) => { if (from >= 0) e.preventDefault(); });
    box.addEventListener("drop", (e) => {
      e.preventDefault();
      const r = (e.target as HTMLElement).closest<HTMLElement>("[data-qi]");
      if (r && from >= 0) this.act.queueMove(from, Number(r.dataset.qi));
      from = -1;
    });
    box.addEventListener("dragend", () => { from = -1; this.keys.queue = ""; this.renderQueue(); });
  }

  /** v0.136: new lines slide in at the top instead of the whole chronicle being redrawn */
  private logTop?: object;
  renderLog() {
    const el = document.getElementById("log");
    if (!el) return;
    const log = this.g.s.log, at = this.logTop ? log.indexOf(this.logTop as (typeof log)[number]) : -1;
    if (at < 0 || at > 20 || el.children.length === 0) el.innerHTML = log.slice(0, 40).map((e) => `<div class="${e.c}">${e.m}</div>`).join("");
    else if (at > 0) {
      el.insertAdjacentHTML("afterbegin", log.slice(0, at).map((e) => `<div class="${e.c} chron-in">${e.m}</div>`).join(""));
      while (el.children.length > 40) el.lastElementChild!.remove();
    }
    this.logTop = log[0];
  }

  rebuild() {
    const g = this.g, w = this.w, q = this.buildQ.toLowerCase();
    $("builds").innerHTML = BUILDINGS.filter((b) => b.max !== 0 && b.surface === w.surface && g.has(b.requires) && (!q || b.name.toLowerCase().includes(q) || b.description.toLowerCase().includes(q)))
      .map((b) => `<button type="button" class="card bcard" data-b="${b.id}" id="b-${b.id}"><img class="bico" alt="" src="${hotIcon(b.id)}"><div class="row"><b data-tip="bld:${b.id}">${b.name}</b><span class="row-gap"><span class="owned" id="bo-${b.id}"></span><span class="star ${this.favorites.includes(b.id) ? "on" : ""}" role="button" data-fav="${b.id}" data-tip="text:${this.favorites.includes(b.id) ? "Remove from" : "Add to"} the hotbar">${this.favorites.includes(b.id) ? "★" : "☆"}</span></span></div><div class="desc">${b.description}</div><div class="cost" id="bc-${b.id}"></div></button>`)
      .join("") || `<div class="hint">Nothing to build here yet.</div>`;
    if (w.surface === "earth" && (!q || "road".includes(q) || q.includes("road"))) $("builds").insertAdjacentHTML(this.g.has("timber_trackways") ? "afterbegin" : "beforeend", this.roadsHTML()); // v0.220: roads wait at the bottom until you can lay one
    $("vt-moon").hidden = !this.c.moon;
    $("vt-missions").hidden = !g.has("rocketry");
    this.keys = {};
    this.renderLog();
    this.renderHotbar();
    this.refresh();
  }

  /** Road tools at the top of the Build tab. */
  private roadsHTML() {
    const g = this.g;
    const btn = (key: string, label: string, sub: string, ok: boolean, tip: string) => `<button type="button" class="card road ${this.r.road === key ? "active" : ""}" data-road="${key}" ${ok ? "" : "disabled"} data-tip="text:${tip}"><div class="row"><b>${label}</b></div><div class="cost">${sub}</div></button>`;
    return `<div class="roads"><div class="row-between"><b>Roads</b><span class="hint">Click or drag on the map. Right-click to stop.</span></div><div class="roadbtns">
      ${btn("trackway", "Timber trackway", g.has("timber_trackways") ? "5 wood a tile · 20% faster, little mud" : "needs timber trackways", g.has("timber_trackways"), ROAD_BY_KEY.trackway.description)}
      ${btn("gravel", "Gravel road", g.has("road_building") ? "4 stones (or slag) a tile · 35% faster" : "needs road building", g.has("road_building"), ROAD_BY_KEY.gravel.description)}
      ${btn("paved", "Paved road", g.has("paving") ? "4 stones, 2 bricks a tile · 50% faster" : "needs paving", g.has("paving"), ROAD_BY_KEY.paved.description)}
      ${g.has("asphalt_roads") ? btn("asphalt", "Asphalt road", "3 stones, 2 fuel oil a tile · 60% faster", true, ROAD_BY_KEY.asphalt.description) : ""}
      ${g.has("concrete") ? btn("concrete", "Concrete road", "3 cement, 2 stones a tile · 60% faster", true, ROAD_BY_KEY.concrete.description) : ""}
      ${g.has("wagonways") ? btn("wagonway", "Wagonway", "300 wood a tile · horse wagons, 2.5 t", true, ROAD_BY_KEY.wagonway.description) : ""}
      ${g.has("railways") ? btn("rail", "Railway", "300 steel, 100 wood, 50 stones a tile · locomotives", true, ROAD_BY_KEY.rail.description) : ""}
      ${g.has("canals") ? btn("canal", "Canal", g.has("puddled_clay") ? "30 clay, 6 bricks, 4 stones a tile · from the river · 25 t boats" : "30 bricks, 6 lime, 4 stones a tile (puddled clay: 30 clay) · from the river · 25 t boats", true, ROAD_BY_KEY.canal.description) : ""}
      ${btn("bridge_timber", "Timber bridge", g.has("timber_bridges") ? "12 wood a tile · 3 tiles from a bank" : "needs timber bridges", g.has("timber_bridges"), ROAD_BY_KEY.bridge_timber.description)}
      ${btn("bridge_stone", "Stone arch", g.has("stone_arches") ? "12 stones, 3 lime a tile · 6 from a bank" : "needs stone arches", g.has("stone_arches"), ROAD_BY_KEY.bridge_stone.description)}
      ${btn("bridge_steel", "Steel bridge", g.has("steel_bridges") ? "5 steel a tile · any length" : "needs steel bridges", g.has("steel_bridges"), ROAD_BY_KEY.bridge_steel.description)}
      ${btn("remove", "Dig up", "half the stone back", true, "Remove roads, bridges and worn paths")}</div>
      <div class="hint">Footpaths wear in by themselves where people walk most. Rain turns open ground and footpaths to mud; roads stay firm.</div></div>`;
  }

  /** Called every few seconds: remember stock levels for trends and graphs. */
  sample() {
    for (const x of RESOURCES) {
      const v = this.g.s.r[x.id];
      const h = (this.hist[x.id] ??= []);
      h.push(v);
      if (h.length > 60) h.shift();
    }
  }

  private spark(id: ResourceId) {
    const h = this.hist[id];
    if (!h || h.length < 3) return "";
    const max = Math.max(...h), min = Math.min(...h), span = max - min || 1;
    const pts = h.map((v, i) => `${(i / (h.length - 1)) * 40},${12 - ((v - min) / span) * 11}`).join(" ");
    return `<svg class="spark" viewBox="0 0 40 13" aria-hidden="true"><polyline points="${pts}"/></svg>`;
  }

  refresh() {
    const w = this.w, g = this.g, s = g.s;
    $("band").textContent = ERAS[g.era].name;
    $("lvl").textContent = `Level ${s.level}`;
    if (EMPTY) $("lvl").parentElement!.dataset.tip = `text:Level ${s.level}: ${Math.floor(s.xp)} of ${this.g.xpFor(s.level)} XP. A new person walks in at every level, and each level needs 1.8 times as much as the last. XP: pick up an armful of sticks +${XP.pickSticks}, a few stones +${XP.pickStones}, an armful of leaves +${XP.pickLeaves}, bring a load home +${XP.home}, walk 100 m +${XP.per100m}, see a hectare of new land +${XP.perHectareSeen}, lay the fire +${XP.layFire}, each drill try +${XP.drillTry}, light it +${XP.fireLit}, each stick on the fire +${XP.feedStick}, each hour of building +${XP.buildHour}, finish a lean-to +${XP.builtLeanto} or a hut +${XP.builtHut}, a night under a roof +${XP.roofNight}.`;
    $("xpbar").style.width = ((100 * s.xp) / this.g.xpFor(s.level)).toFixed(1) + "%";
    $("pop").textContent = EMPTY ? (w.roofs ? `${g.population} · roofs for ${w.roofs}` : `${g.population}`) : `${g.population} / ${g.housing} beds`; // restart #7: roofs once there's shelter
    $("healthk").textContent = `Earth ${s.health.toFixed(0)}%`;
    const hb = $("healthbar");
    hb.style.width = s.health + "%";
    hb.style.background = s.health > 50 ? "var(--good)" : s.health > 20 ? "var(--warn)" : "var(--bad)";
    this.renderOutlook();
    this.renderGoals();
    this.renderNext();
    const affordable = TECHS.filter((t) => g.techAvailable(t.id) && g.canAfford(t.cost)).length;
    $("techbadge").textContent = EMPTY ? `${IDEAS.filter((i) => g.has(i.id)).length}/${IDEAS.length}` : affordable ? String(affordable) : "";
    $("missionbadge").textContent = s.missions.length ? String(s.missions.length) : "";
    const idleEarth = this.c.earth.idleWorkers, idleMoon = this.c.moon?.idleWorkers ?? 0;
    $("earthbadge").textContent = idleEarth ? String(idleEarth) : "";
    $("moonbadge").textContent = idleMoon ? String(idleMoon) : "";
    this.colonyP.badge("people", w.idleWorkers ? String(w.idleWorkers) : "");
    // v0.333: live counts on the hotbar cyclers; quiet when there is nothing to find
    this.hotCount("hc-idle", w.idleWorkers);
    this.hotCount("hc-stop", w.stalls().size);
    $("idlecount").textContent = w.idleWorkers ? `${w.idleWorkers} idle` : "everyone is busy";

    const warn: string[] = [];
    const fullNow = (Object.entries(g.full) as [ResourceId, number][]).filter(([, t]) => s.t - t < 8).map(([k]) => lower(k));
    if (fullNow.length) warn.push(`Storage full: ${fullNow.join(", ")}. Build a stockpile or storehouse.`);
    if (EMPTY) { /* 2026-12-07 restart: no food yet, so nothing to warn about */ }
    else if (!g.hasFood) warn.push("Out of food: people are starving and will die in a few days. Send someone to pick berries, herd cattle or farm.");
    else {
      // earth rates already count eating; rot comes on top
      const net = g.foodNet(this.c.earth.rates);
      const mins = net < 0 ? g.foodUnits / -net : Infinity;
      if (mins < 12 * 60) warn.push(`Food runs out in about ${Math.max(1, Math.round(mins / 60))} game hours at this rate${g.spoiling > 0.02 ? ` (${rate(g.spoiling)} is rotting)` : ""}.`);
    }
    const ill = w.workers.filter((u) => (u.sick ?? 0) > 0), sick = ill.length;
    if (sick) {
      const by = new Map<string, number>(); for (const u of ill) { const n = DISEASE[u.disease ?? "dysentery"].name.toLowerCase(); by.set(n, (by.get(n) ?? 0) + 1); }
      const room = w.careRoom(), untreated = ill.filter((u) => !u.treated).length;
      warn.push(`${sick} sick: ${[...by].map(([n, k]) => `${k} with ${n}`).join(", ")}.${w.cleanWater < 1 && by.has("dysentery") ? ` ${Math.round((1 - w.cleanWater) * 100)}% of people drink river water: dig wells.` : ""}${untreated && this.g.has("herbal_medicine") && room <= 0 ? ` ${untreated} with nobody to nurse them: more doctors.` : ""}`);
    }
    else if (w.surface === "earth" && w.cleanWater < 1 && w.workers.length >= 6) warn.push(`${Math.round((1 - w.cleanWater) * 100)}% of people drink from the river. Expect about ${Math.max(1, Math.round(w.sickRate * w.workers.length * 30))} bouts of dysentery a month${g.has("wells") ? ": dig more wells" : ""}.`);
    if (w.flooded.size) warn.push("The river is in flood: low ground is under water.");
    const crumbling = w.buildings.filter((b) => (b.wear ?? 0) > 0.7).length;
    if (crumbling) warn.push(`${crumbling} ${crumbling === 1 ? "building is" : "buildings are"} close to falling down${w.jobCount("builder") ? "" : ": give someone the Builder job"}.`);
    const sinking = w.buildings.filter((b) => w.loadRatio(b) > 1).length;
    if (sinking) warn.push(`${sinking} ${sinking === 1 ? "building is" : "buildings are"} sinking into soft ground and cracking.${g.has("foundations") ? "" : " Learn Foundations."}`);
    if (g.scurvy) warn.push("Scurvy: months without fresh food. Forage berries or keep milk coming in.");
    else if (s.vitC < 20 && g.freshShare < 0.08) warn.push(`Little fresh food: scurvy in about ${Math.ceil(s.vitC)} days unless people get berries or milk.`);
    if (w.surface === "earth" && g.has("cooking") && !g.cooked) warn.push("No sticks or wood for the cooking fire: raw food gives less, so people eat 13% more. Gather sticks.");
    if (w.surface === "earth" && !w.fireLit && !CLASSIC) warn.push(this.g.s.builds.campfire ? "The fire is out: no sticks or wood to burn. People get cold at night." : "Nothing to keep warm by: gather sticks to burn, or people get cold at night.");
    if (w.surface === "earth" && !g.has("hide_curing") && s.r.hides >= 3 && g.has("stone_tools")) warn.push("Green hides rot in a day or two in the warmth: learn hide curing to scrape, dry and smoke them.");
    if (w.surface === "earth" && g.has("sewn_clothing") && !w.clothed) warn.push("The clothes are worn through: people feel the cold as if they had none and work slower in frost. A hide worker can cure skins and sew clothing at a hide rack.");
    if (w.surface === "earth" && w.noAxes) warn.push("The woodcutters have no hafted axes and chop with hand-held stone: 20% slower. A knapper can haft axes at the knapping floor.");
    if (w.surface === "earth" && w.noPoints) warn.push("The hunters have no spears or darts left and hunt with sharpened sticks: a third slower. A weapon maker at a weapon bench makes them" + (g.has("spear_thrower") ? ", from points a knapper makes." : "."));
    if (w.surface === "earth" && w.grindTime >= 0.03) warn.push(`${Math.round(w.grindTime * 100)}% of the day goes on grinding grain at the quern. ${g.has("rotary_quern") ? "A water wheel would grind it for you" : "Rotary querns grind three times as fast"}.`);
    if (w.surface === "earth" && w.bluntEdges) warn.push(`No stone left to knap fresh edges: the tools are blunt and every job is slower. Gather stones${this.g.s.r.stonetools > 0 ? "" : ", or set a knapper to work at a knapping floor"}.`);
    if (w.surface === "earth" && w.waterTime >= 0.01 && g.s.t > 1440) { const carry = w.waterCarry; warn.push(`The water is ${w.distToWater(w.camp.x + 1, w.camp.y + 1)} tiles from camp: ${Math.round(w.waterTime * 100)}% of the day goes on fetching water${carry === "none" ? (g.has("water_skins") ? "" : ". Water skins carry 4 litres a trip") : carry === "skin" ? ". Jars from the potter carry 15 litres" : ". Learn to dig wells and the water is in camp"}.`); }
    const cold = w.workers.filter((u) => u.ailing === "cold").length;
    if (cold) warn.push(`${cold} ${cold === 1 ? "person is" : "people are"} freezing. Keep firewood in stock and build shelter.`);
    const hurt = w.workers.filter((u) => (u.injured ?? 0) > 0).length;
    if (hurt) warn.push(`${hurt} hurt and resting.`);
    if (g.population > g.housing && !EMPTY) warn.push(`Not enough beds: ${g.population} people, ${g.housing} beds.`);
    if (this.w.surface === "earth" && this.w.mud > 0.5) warn.push("The ground is muddy: people are slower off the roads.");
    if (w.surface === "earth" && w.pollution > 0.05) warn.push(`Industry is hurting Earth (-${(w.pollution * POLLUTION_DAMAGE * 60).toFixed(2)}%/h, it heals ${(EARTH_RECOVERY * 60).toFixed(1)}%/h).`);
    if (w.surface === "earth" && w.riverIce >= ICE.wheelStop) warn.push(`The river is frozen: ${w.riverIce.toFixed(0)} cm of ice${w.riverIce >= ICE.foot ? `, strong enough for ${iceBears(w.riverIce)}: people walk across` : ", too thin to walk on"}. Water wheels stand still and boats are iced in.`);
    if (w.surface === "earth" && w.worstAir > SMOG.threshold) { const bad = w.units.filter((u) => (u.smog ?? 0) > SMOG.threshold).length; warn.push(`${airWord(w.worstAir, 0) === "clean" ? "Smoky" : airWord(w.worstAir, 0)[0].toUpperCase() + airWord(w.worstAir, 0).slice(1)}: ${bad} ${bad === 1 ? "person breathes" : "people breathe"} up to ${num(w.worstAir)} µg/m³ of smoke and SO₂ (WHO guide ${SMOG.whoSmoke}). Bronchitis follows. The wind blows toward the ${compass(w.windDir)}: live upwind of the chimneys${this.g.has("tall_chimneys") ? "" : ", or learn Tall chimneys"}.`); }
    // v0.207: what electric light and motors are giving, against what they would at full power
    if (w.surface === "earth" && g.has("electricity") && g.gridShare < 0.95) {
      const gb = g.gridBonus, pct = (v: number) => Math.round(v * 100), ps = g.s.builds.powerstation ?? 0;
      warn.push(gb.got < 0.005 && !w.buildings.some((b) => ["steamengine", "powerstation", "fissionplant", "windturbine", "solarpark", "geothermal", "waterwheel", "windmill"].includes(b.kind))
        ? `No generators: the +${pct(gb.max)}% that electric light and motors give all work is lost until something feeds the wires. ${g.has("steam_turbine") ? "Build a power station and give it 2 engine men." : "Learn the Steam turbine for power stations."}`
        : `The generators meet ${pct(g.gridShare)}% of what the machines ask for: all work gets +${pct(gb.got)}% of a possible +${pct(gb.max)}%. ${ps ? "Build another power station, staff it fully, or add batteries." : "Build a power station, or more generators or batteries."}`);
    }
    if (w.surface === "moon" && (s.r.oxygen <= 0 || s.r.water <= 0)) warn.push("The base is short of oxygen or water: Moon crews work at half speed.");
    const wt = warn.join("\n");
    if (this.keys.warn !== wt) { this.keys.warn = wt; syncWarnings($("warn"), warn); }

    if (this.colonyP.visible && this.colonyP.tab === "stock") this.renderStock();
    if (this.colonyP.visible && this.colonyP.tab === "people") { this.people.setRowsIfChanged(w.workers); this.people.paint(); this.renderDay(); this.renderGear(); this.renderNextPerson(); }
    if (this.colonyP.visible && this.colonyP.tab === "build") this.renderBuildCosts();
    if (this.selP.visible) this.renderSelected();
    if (this.trackP.visible) this.renderTracker();
    if (this.queueP.st.open) this.renderQueue();
    if (this.codexP.visible) this.codex.refresh();
    if (this.almanacP.visible) this.almanac.refresh();
    if (this.plannerP.visible) this.planner.refresh();
    if (this.tableP.visible) this.table.refresh();
    if (this.alertsP.visible) this.notes.render(this.alertsP.body.querySelector(".ncenter")!);
    this.renderHotbarState();
    this.renderInfo();
  }

  /** v0.221: like the concept's "Next person in": how close the next newcomer is, and roughly when they'll come */
  private xpSeen?: { t: number; xp: number; lvl: number; rate: number };
  private renderNextPerson() {
    const g = this.g, need = g.xpFor(g.s.level), have = g.s.xp, k = Math.min(1, have / Math.max(1, need));
    const o = this.xpSeen;
    if (!o || o.lvl !== g.s.level || g.s.t - o.t > 240) {
      // experience per game minute, smoothed; a level-up resets the sample
      if (o && o.lvl === g.s.level && g.s.t > o.t) o.rate = o.rate ? o.rate * 0.6 + ((have - o.xp) / (g.s.t - o.t)) * 0.4 : (have - o.xp) / (g.s.t - o.t);
      this.xpSeen = { t: g.s.t, xp: have, lvl: g.s.level, rate: o?.lvl === g.s.level ? o.rate : o?.rate ?? 0 };
    }
    const rate = this.xpSeen!.rate, mins = rate > 1e-6 ? (need - have) / rate : Infinity;
    const eta = !isFinite(mins) ? "bring loads home to earn it" : mins < 90 ? `~${Math.max(1, Math.round(mins))} min` : mins < 2880 ? `~${Math.round(mins / 60)} h` : `~${Math.round(mins / 1440)} days`;
    const beds = !EMPTY && g.population >= g.housing ? `<span class="nb-warn">no free bed: they'll sleep cold</span>` : "";
    const key = `${Math.round(k * 200)}|${eta}|${beds ? 1 : 0}`;
    const el = $("nextband");
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.innerHTML = `<div class="row-between"><b>Next person in</b><span class="tag">${eta}</span></div><div class="dayband-bar"><i style="flex:${k};background:var(--good)"></i><i style="flex:${1 - k};background:color-mix(in srgb, var(--line) 70%, transparent)"></i></div><div class="dayband-keys"><span>Level ${g.s.level} → ${g.s.level + 1} · ${Math.floor(k * 100)}%</span>${beds}</div>`;
  }

  /** v0.144: where the working day goes before anyone starts their job */
  private renderDay() {
    const w = this.w, el = $("dayband");
    const parts = w.surface === "earth" ? [
      { k: "Fetching water", v: w.waterTime, c: "#5aa9e6", fix: this.g.has("wells") ? "" : "Wells end it" },
      { k: "Knapping stone", v: w.knapTime, c: "#a39a8c", fix: "A knapper at a knapping floor makes tools for everyone" },
      { k: "Grinding grain", v: w.grindTime, c: "#d8b46a", fix: this.g.has("rotary_quern") ? "Water wheels end it" : "Rotary querns cut it to a third" },
    ].filter((p) => p.v >= 0.005) : [];
    const key = parts.map((p) => `${p.k}${Math.round(p.v * 200)}`).join("|");
    if (this.keys.day === key) return;
    this.keys.day = key;
    el.hidden = !parts.length;
    if (!parts.length) { el.innerHTML = ""; return; }
    const work = 1 - parts.reduce((a, p) => a + p.v, 0);
    el.innerHTML = `<div class="row-between"><b>Where the day goes</b><span class="tag">${Math.round(work * 100)}% of the day left for work</span></div><div class="dayband-bar"><i style="flex:${work};background:var(--good)"></i>${parts.map((p) => `<i style="flex:${p.v};background:${p.c}"></i>`).join("")}</div><div class="dayband-keys">${parts.map((p) => `<span data-tip="text:${p.fix}"><i style="background:${p.c}"></i>${p.k} ${Math.max(1, Math.round(p.v * 100))}%</span>`).join("")}</div>`;
  }
  /** v0.172: what each trade has in hand */
  private renderGear() {
    const el = $("gearband"), rep = this.w.gearReport();
    const key = JSON.stringify(rep);
    if (this.keys.gear === key) return;
    this.keys.gear = key;
    el.hidden = !rep.length;
    const short = rep.reduce((a, r) => a + r.items.filter((i) => !i.ok).length, 0);
    el.innerHTML = rep.length ? `<div class="row-between"><b>Tools and gear</b><span class="tag ${short ? "warn" : ""}">${short ? `${short} running short` : "all in hand"}</span></div>` + rep.map((r) => `<div class="gear-row"><span class="gear-job">${esc(JOB[r.job].name)}s</span><span class="gear-items">${r.items.map((i) => `<span class="gear-item ${i.ok ? "ok" : "short"}" data-tip="text:${esc(i.ok ? `In hand: ${i.what}` : `Short: they lose ${i.what}`)}">${i.ok ? "✓" : "✗"} ${esc(i.name)}</span>`).join("")}</span></div>`).join("") : "";
  }
  private renderStock() {
    const w = this.w, s = this.g.s, q = this.stockQ.toLowerCase();
    const moonRes = new Set(["regolith", "ice", "oxygen", "water", "helium3"]);
    const rows = RESOURCES.filter((x) => (s.r[x.id] > 0.05 || w.rates[x.id]) && (w.surface === "moon" || !moonRes.has(x.id) || s.r[x.id] > 0.05) && (!q || x.name.toLowerCase().includes(q)));
    const key = rows.map((x) => x.id).join() + this.pins.length + settings.rateUnit + settings.numberFormat;
    if (this.keys.res !== key) {
      this.keys.res = key;
      $("res").innerHTML = rows.map((x) => `<div class="srow2" data-tip="res:${x.id}"><i class="sw" style="background:${RESOURCE_COLOR[x.id] ?? "#888"}"></i><a class="nm" data-cx="res:${x.id}">${x.name}</a><span class="amt" id="ra-${x.id}"></span><span class="rate" id="rr-${x.id}"></span><span class="sp" id="rs-${x.id}"></span><button type="button" class="icon pin ${this.isPinned("res", x.id) ? "on" : ""}" data-pin="res:${x.id}" data-tip="text:Pin to the tracker">${this.isPinned("res", x.id) ? "◆" : "◇"}</button></div>`).join("") || `<p class="hint">Nothing in stock yet.</p>`;
    }
    for (const x of rows) {
      const rr = w.rates[x.id] ?? 0;
      const amt = document.getElementById("ra-" + x.id);
      if (amt) { const tx = num(s.r[x.id]); if (amt.textContent !== tx) { const was = Number(amt.dataset.v ?? s.r[x.id]); amt.dataset.v = String(s.r[x.id]); if (amt.textContent && Math.floor(s.r[x.id]) > Math.floor(was)) { amt.classList.remove("flash-up"); void amt.offsetWidth; amt.classList.add("flash-up"); } amt.textContent = tx; } amt.classList.toggle("nearfull", s.r[x.id] >= this.g.cap(x.id) * 0.95); }
      const re = document.getElementById("rr-" + x.id);
      if (re) { const tx = Math.abs(rr) >= 0.005 ? (rr > 0 ? "▲ " : "▼ ") + rate(rr) : ""; if (re.textContent !== tx) { re.textContent = tx; re.className = "rate " + (rr < 0 ? "neg" : rr > 0 ? "pos" : ""); } }
      const sp = document.getElementById("rs-" + x.id); if (sp) { const h = this.spark(x.id); if (sp.dataset.k !== String(this.hist[x.id]?.length) + h.length) { sp.dataset.k = String(this.hist[x.id]?.length) + h.length; sp.innerHTML = h; } }
    }
  }

  private renderBuildCosts() {
    const s = this.g.s, w = this.w;
    for (const b of BUILDINGS) {
      const el = document.getElementById("bc-" + b.id);
      if (!el) continue;
      const n = s.builds[b.id] ?? 0, maxed = !!b.max && n >= b.max;
      const needs = b.needsBuilding && !s.builds[b.needsBuilding] ? `Needs a ${BUILDING[b.needsBuilding].name.toLowerCase()}` : "";
      const html = maxed ? "Built" : needs || costHTML(s.r, b.surface === w.surface ? w.buildCost(b.id) : b.cost);
      if (el.innerHTML !== html) el.innerHTML = html;
      $("bo-" + b.id).textContent = n ? `×${n}` : "";
      const card = $("b-" + b.id) as HTMLButtonElement;
      const can = w.canBuild(b.id);
      card.classList.toggle("short", !can && !maxed && !needs);
      card.disabled = maxed || !!needs;
      card.classList.toggle("active", this.r.placing === b.id);
    }
  }

  private renderTracker() {
    const g = this.g, s = g.s, w = this.w;
    const key = this.pins.map((p) => p.kind + p.id).join() + settings.rateUnit;
    const box = $("tracker");
    if (this.keys.track !== key) {
      this.keys.track = key;
      box.innerHTML = this.pins.map((p, i) => {
        const name = p.kind === "res" ? RESOURCE_NAME[p.id as ResourceId] : p.kind === "bld" ? BUILDING[p.id]?.name : TECHS.find((t) => t.id === p.id)?.name;
        return `<div class="trow" data-track="${p.kind}:${p.id}" role="button" tabindex="0"><span class="tk">${p.kind === "res" ? `<i class="sw" style="background:${RESOURCE_COLOR[p.id] ?? "#888"}"></i>` : p.kind === "bld" ? "▲" : "✦"}</span><span class="tn">${esc(name ?? p.id)}</span><span class="tv" id="tv-${i}"></span><button type="button" class="icon" data-pin="${p.kind}:${p.id}" aria-label="Unpin">✕</button><span class="tb" id="tb-${i}"></span></div>`;
      }).join("") || `<p class="hint">Pin resources, buildings or technologies here with ◇ in the stock list, the encyclopedia or the tech tree.</p>`;
    }
    this.pins.forEach((p, i) => {
      const v = document.getElementById("tv-" + i), b = document.getElementById("tb-" + i);
      if (!v || !b) return;
      if (p.kind === "res") { const rr = w.rates[p.id as ResourceId] ?? 0; v.innerHTML = `${num(s.r[p.id as ResourceId])} <small class="${rr < 0 ? "neg" : "pos"}">${Math.abs(rr) > 0.005 ? rate(rr) : ""}</small>`; b.innerHTML = this.spark(p.id as ResourceId); }
      else if (p.kind === "bld") { v.textContent = `×${s.builds[p.id] ?? 0}`; b.textContent = ""; }
      else {
        const t = TECHS.find((x) => x.id === p.id);
        if (!t) return;
        if (p.id in s.techs) { v.textContent = "Done"; b.innerHTML = ""; return; }
        const parts = Object.entries(t.cost).map(([k, c]) => Math.min(1, s.r[k as ResourceId] / c!));
        const f = parts.reduce((a, x) => a + x, 0) / parts.length;
        v.textContent = Math.floor(f * 100) + "%";
        b.innerHTML = `<span class="pbar"><i style="width:${(f * 100).toFixed(1)}%"></i></span>`;
      }
    });
  }

  private hotCount(id: string, n: number) {
    const el = document.getElementById(id); if (!el) return;
    const t = n ? String(n) : ""; if (el.textContent !== t) el.textContent = t;
    el.parentElement?.classList.toggle("quiet", !n);
  }
  /** v0.332: days of food, days to the cold season and days of firewood, always in view */
  private outlookKey = "";
  renderOutlook() {
    const w = this.w, g = this.g, s = g.s, box = $("outlook");
    const chips: [string, string, string, Tone, string][] = [];
    // the first day starts with nothing in store: say so calmly rather than flash red at minute one
    const early = (t: Tone): Tone => (t === "bad" && s.t < DAY ? "warn" : t);
    const food = g.foodDays;
    chips.push(["🍓", daysText(food), `Food in store: about ${daysLong(food)} for ${g.population} ${g.population === 1 ? "person" : "people"}${g.spoiling > 0.02 ? ", less as it rots" : ""}.`, early(toneOf(food)), "food"]);
    if (w.surface === "earth" && !CLASSIC) {
      const cs = coldSpell(s.loc, s.t);
      if (cs) chips.push(["❄️", cs.cold ? `${daysText(cs.days)}<span class="sfx"> left</span>` : daysText(cs.days), cs.cold ? `The cold season: the hearth burns for warmth for about ${daysLong(cs.days)} more.` : `The cold season comes in about ${daysLong(cs.days)}: from then the hearth burns for warmth every night. Lay in firewood and food.`, cs.cold ? "ok" : toneOf(cs.days, 20, 7), "cold"]);
      const fw = this.c.firewoodDays;
      if (isFinite(fw)) chips.push(["🔥", daysText(fw), `Firewood: sticks and wood last about ${daysLong(fw)} at today's burn (cooking${cs?.cold ? " and keeping warm" : ""}).`, early(toneOf(fw)), "fire"]);
    }
    const key = chips.map((c) => c.slice(0, 2).join("") + c[3]).join("|");
    if (key === this.outlookKey) return;
    this.outlookKey = key;
    box.innerHTML = chips.map(([i, v, tip, tone, kind]) => `<span class="oc ${tone} ${kind}" data-tip="text:${esc(tip)}"><i>${i}</i>${v}</span>`).join("");
  }

  renderQueue() {
    const q = this.queue;
    const key = q.map((x) => x.kind + x.x + x.y).join() + JSON.stringify(this.g.s.r).length;
    const box = $("queue");
    this.queueP.el.querySelector(".win-title")!.textContent = q.length ? `Build queue (${q.length})` : "Build queue";
    if (this.keys.queue === key) return;
    this.keys.queue = key;
    box.innerHTML = q.length ? `${q.map((it, i) => {
      const b = BUILDING[it.kind];
      return `<div class="qrow" draggable="true" data-qi="${i}"><span class="grip">⋮⋮</span><span><b>${b.name}</b>${it.surface === "moon" ? " <small>Moon</small>" : ""}<small class="cost">${costHTML(this.g.s.r, b.cost)}</small></span><button type="button" class="icon" data-qdel="${i}" aria-label="Remove">✕</button></div>`;
    }).join("")}<button type="button" data-act="qclear">Clear the queue</button>` : `<p class="hint">Place a building you can't afford yet and it waits here. The first one that can be paid for goes up. Drag to reorder.</p>`;
  }

  renderHotbar() {
    const slots = this.hotbarSlots();
    $("hotbar").innerHTML = slots.map((id, i) => `<button type="button" class="hot" data-hot="${id}" data-tip="bld:${id}"><kbd>${pretty(keyFor(`hot${i + 1}`)).replace("Shift ", "⇧")}</kbd><img class="hico" alt="" src="${hotIcon(id)}"><span>${BUILDING[id].name}</span><i class="hcost"></i></button>`).join("") + `<span class="hot-sep"></span><button type="button" class="hot act" data-hotact="nextIdle" data-tip="text:Next idle worker (${pretty(keyFor("nextIdle"))})"><b class="hsym">☺</b><span>Idle</span><i class="hcount" id="hc-idle"></i></button><button type="button" class="hot act" data-hotact="nextStalled" data-tip="text:Next stopped building: jumps to it and says why (${pretty(keyFor("nextStalled"))})"><b class="hsym">⏸</b><span>Stopped</span><i class="hcount" id="hc-stop"></i></button><button type="button" class="hot act" data-hotact="codex" data-tip="text:Encyclopedia (${pretty(keyFor("codex"))})"><b class="hsym">?</b><span>Codex</span></button>`;
    this.keys.hot = "";
  }
  private renderHotbarState() {
    const w = this.w;
    document.querySelectorAll<HTMLElement>("#hotbar [data-hot]").forEach((el) => {
      const id = el.dataset.hot!;
      el.classList.toggle("short", !w.canBuild(id));
      el.classList.toggle("on", this.r.placing === id);
    });
  }

  /** The selected person (with a Work button per job), several people, or the open building. */
  private renderSelected() {
    const box = $("selected");
    if (this.building && this.w.buildings.includes(this.building)) { this.selP.el.querySelector(".win-title")!.textContent = BUILDING[this.building.kind].name; return this.renderBuilding(box, this.building); }
    this.building = null;
    const w = this.w, g = this.g;
    const multi = [...this.r.multi].filter((u) => w.units.includes(u));
    if (multi.length > 1) {
      this.selP.el.querySelector(".win-title")!.textContent = `${multi.length} people`;
      const jobs = w.jobsHere();
      const key = `m${multi.map((u) => u.id + (u.job ?? "")).join()}:${jobs.length}`;
      if (box.dataset.key !== key) {
        box.dataset.key = key;
        box.innerHTML = `<div class="row-between"><span class="sub">Orders go to everyone selected.</span><span class="row-gap"><button type="button" data-work="">Stop all</button><button type="button" data-close="1" class="icon" aria-label="Clear selection">✕</button></span></div>
          <div class="chips">${multi.map((u) => `<button type="button" class="chip" data-u="${u.id}"><span class="dot" style="background:${u.job ? JOB[u.job].color : "#5d6070"}"></span>${esc(u.name)}</button>`).join("")}</div>
          <div class="worklist">${jobs.filter((j) => j.nodes).map((j) => `<button type="button" class="work" data-work="${j.id}" data-tip="job:${j.id}"><span class="dot" style="background:${j.color}"></span><span><b>${j.verb}</b></span></button>`).join("")}</div>
          <p class="hint">To put several people in buildings, open a building and use “Add the next free person”.</p>`;
      }
      return;
    }
    const u = this.r.selected;
    if (!u || !w.units.includes(u)) {
      // v0.216: like the concept, the panel reads out whatever resource is under the pointer as a fact sheet
      const h = this.r.hoverTile, n = h ? w.nodeSeenAt(h.x, h.y) : undefined;
      if (n && !w.unitAt(h!.x + 0.5, h!.y + 0.5)) {
        const k = NODE_KIND[n.type], rows: [string, string][] = [];
        const nt = n.type === "nut" ? nutsOf(g.s.loc) : undefined, fl = n.type === "berry" && w.surface === "earth" ? floraOf(g.s.loc) : nt;
        rows.push(["Gives", RESOURCE_NAME[k.gives as keyof typeof RESOURCE_NAME] ?? k.gives], ["Left", `${num(Math.floor(n.amount))} of ${num(n.max)}`]);
        if (n.grade != null && w.mineralNow(n)) { rows.push(["Mineral", MINERAL[w.mineralNow(n)!]?.name ?? ""]); rows.push(["Grade", oreGradeText(g.has("fire_assay"), n.type, w.gradeNow(n))]); }
        if (n.type === "coal") { const mj = w.coalMJ(n); rows.push(["Rank", rankOf(mj).name], ["Energy", `${mj.toFixed(0)} MJ/kg`], ["Coke", cokeQuality(mj) >= 0.9 ? "cokes well" : cokeQuality(mj) < 0.3 ? "will not coke" : "weak"]); }
        if (n.type === "tree" && w.surface === "earth") { const wd = w.woodOf(n); rows.push(["Wood", wd.name], ["Density", `${wd.density} kg/m³`], ["Hardness", wd.janka >= 6000 ? "very hard" : wd.janka >= 4000 ? "hard" : "soft"]); }
        if (w.surface === "earth" && (n.type === "rock" || n.grade != null || n.type === "coal")) rows.push(["Ground", w.rockAt(n.x, n.y).name]);
        const kn = n.type === "rock" && w.surface === "earth" ? KNAP[w.rockAt(n.x, n.y).id] : undefined;
        if (kn) rows.push(["Stone", kn.stone], ["For tools", knapName(kn.q)]);
        const sy = w.seasonYield(n.type); if (sy !== 1) rows.push(["This season", `${Math.round(sy * 100)}%`]);
        if (k.requires && !g.has(k.requires)) rows.push(["Needs", k.requires.replace(/_/g, " ")]);
        // 2026-12-07 restart: nothing can be gathered yet, so only what the thing is, not what it gives
        const picks = EMPTY && !!LOAD_OF[n.type];
        if (EMPTY) { const keep = new Set(picks ? ["Ground", "Stone"] : ["Wood", "Ground", "Stone"]); rows.splice(0, rows.length, ...rows.filter((r) => keep.has(r[0]))); }
        if (picks) rows.unshift(["Here", n.type === "deadwood" ? `about ${Math.floor(n.amount)} sticks` : n.type === "litter" ? `about ${Math.floor(n.amount)} leaves (${Math.round(n.amount * LEAF_KG)} kg)` : `${Math.floor(n.amount)} stones`], ["One trip", n.type === "deadwood" ? `an armful, ${LOAD_OF.deadwood} sticks (about 8 kg)` : n.type === "litter" ? `an armful, ${LOAD_OF.litter} leaves (about ${LOAD_OF.litter * LEAF_KG} kg)` : `${LOAD_OF.rock} stones (about 6 kg)`]);
        const title = fl ? fl.name : k.name, key = `n${n.id}:${rows.map((r) => r[1]).join("|")}`;
        this.selP.el.querySelector(".win-title")!.innerHTML = `Selected <span class="sel-what">${esc(title)}</span>`;
        if (box.dataset.key !== key) { box.dataset.key = key; box.innerHTML = `<table class="nfacts">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join("")}</table>${fl ? `<p class="hint">${fl.note}</p>` : ""}<p class="hint">${EMPTY && !picks ? "Scenery for now: nothing can be gathered here." : EMPTY ? (n.type === "deadwood" ? "Fallen wood builds back slowly over a year or two. " : n.type === "litter" ? "Leaves build back within months as the trees drop more. " : "Stones don't come back. ") + "Click to send your person for one load." : "Click to send the next free person."}</p>`; }
        return;
      }
      this.selP.el.querySelector(".win-title")!.textContent = "Selected";
      const key = "none";
      if (box.dataset.key !== key) { box.dataset.key = key; box.innerHTML = `<div class="selhelp"><div><kbd>Click</kbd><span>a resource: the nearest free person fetches one load</span></div><div><kbd>Click</kbd><span>a person to give them a job that sticks</span></div><div><kbd>Click</kbd><span>a building to choose who works there</span></div><div><kbd>Shift</kbd><kbd>Drag</kbd><span>to select several people</span></div><div class="hint">Hover anything on the map to read about it here.</div></div>`; }
      return;
    }
    this.selP.el.querySelector(".win-title")!.textContent = u.name;
    const jobs = w.jobsHere();
    const key = `u${u.id}:${u.job}:${u.once ? 1 : 0}:${jobs.map((j) => j.id).join(",")}:${Object.values(g.s.builds).join(",")}`;
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      const btn = (id: string) => {
        const j = JOB[id];
        const noStation = j.stations && !j.stations.some((s) => g.s.builds[s]);
        const what = j.hauls ? "Carries finished goods to storage" : (j.inputs ? perSec(j.inputs) + " → " : "") + perSec(j.outputs) + " a minute";
        return `<button type="button" class="work ${u.job === id ? "on" : ""}" data-work="${id}" ${noStation ? "disabled" : ""} data-tip="job:${id}"><span class="dot" style="background:${j.color}"></span><span><b>${j.verb}</b><small>${noStation ? `needs a ${BUILDING[j.stations![0]].name.toLowerCase()}` : what}</small></span></button>`;
      };
      box.innerHTML = `<div class="row-between"><span class="sub" id="seldo"></span><span class="row-gap">${u.once && u.job ? `<button type="button" data-keep="1" data-tip="text:Make this their job: they keep at it until you change it.">Keep at it</button>` : ""}${u.job ? `<button type="button" data-work="">Stop work</button>` : ""}<button type="button" data-close="1" class="icon" aria-label="Close">✕</button></span></div>
        <div class="selneeds" id="selneeds"></div>
        <div class="worklist">${jobs.map((j) => btn(j.id)).join("")}</div>`;
    }
    const job = u.job ? JOB[u.job] : undefined;
    const sd = document.getElementById("seldo"); if (sd) sd.textContent = (job ? (u.once ? "One trip" : job.name) : "Free") + " · " + doing(u);
    const sn = document.getElementById("selneeds");
    if (sn) {
      const bar = (label: string, v: number, col: string) => `<div class="need"><span>${label}</span><i><b style="width:${Math.max(0, Math.min(100, v))}%;background:${col}"></b></i></div>`;
      const h = bar("Health", u.hp, u.hp > 60 ? "var(--good)" : u.hp > 30 ? "var(--warn)" : "var(--bad)") + bar("Rest", u.rest * 100, "var(--info)") + (w.surface === "earth" ? bar("Warmth", u.warm * 100, u.warm > 0.4 ? "var(--ember)" : "var(--bad)") : "") + ((u.injured ?? 0) > 0 ? `<div class="need bad">Injured: back to work in about ${Math.ceil((u.injured ?? 0) / 60)} h</div>` : "");
      if (sn.innerHTML !== h) sn.innerHTML = h;
    }
  }

  /** A building's panel: who works here, buttons to add or remove people, copy/paste and demolish. */
  /** A few useful next steps worked out from the colony as it is. No story: just what would help now. */
  /** the one next step on the main line, pinned under the top bar */
  private renderNext() {
    const el = document.getElementById("nextgoal");
    if (!el) return;
    const n = nextGoal(this.g, (m) => this.c.blocker(m), lower);
    const html = n ? `<span class="ng-k">Next ${n.step}/${n.of}</span><b>${esc(n.title)}</b><small>${esc(n.sub)}</small><i class="gbar"><i style="width:${(n.pct * 100).toFixed(0)}%"></i></i>` : `<b>The Mars colony ship has flown.</b>`;
    el.hidden = EMPTY; // 2026-12-07 restart: no main line yet
    if (el.dataset.k !== html) { el.dataset.k = html; el.innerHTML = html; el.dataset.go = n ? `${n.kind}:${n.id}` : ""; }
  }
  private renderGoals() {
    if (!this.goalsP.st.open || this.goalsP.st.collapsed) return;
    const w = this.w, g = this.g, s = g.s, goals: { icon: string; text: string; sub?: string; act?: string; pct?: number; big?: boolean }[] = [];
    if (EMPTY) { this.emptyGoals(goals); this.paintGoals(goals); return; }
    const idle = w.workers.filter((u) => !u.job).length;
    if (!EMPTY && g.foodDays < 5 && !w.workers.some((u) => u.job === "forager" || u.job === "farmer" || u.job === "herder")) goals.push({ icon: "🍓", text: "Get some food coming in", sub: `Click a ${floraOf(s.loc).name.toLowerCase()} to send someone`, act: "node:berry" });
    // v0.44: the lean season coming, while people still live off the wild
    const e = w.env;
    if (e && w.surface === "earth" && !g.has("farming") && e.season === 2 && (e.seasonProgress ?? 0) > 0.5 && g.foodDays < 20 && w.seasonYield("berry") !== 1)
      goals.push({ icon: "❄️", text: "Winter is coming: lay in food", sub: `Berry bushes give ${Math.round(w.seasonYield("berry") * 100)}% now and far less in winter. ${g.has("preserving") ? "Smoked and dried food keeps." : "Smoking and drying would make food keep."}`, act: g.has("preserving") ? "node:berry" : "tech:preserving" });
    // v0.66: the lunar night
    if (w.surface === "moon" && w.env) {
      const sun = w.lunarSun, turn = lunarDaysToTurn(w.env.skyMs), reactor = w.buildings.some((b) => b.kind === "moonreactor");
      if (sun < 0.5 && !reactor) goals.push({ icon: "🌑", text: `Lunar night: sunrise in ${Math.max(1, Math.round(turn))} days`, sub: `No sunlight for the arrays: the base works at ${Math.round(w.lunarPower * 100)}%. ${g.has("nuclear_power") ? "A fission reactor keeps it running through the night." : "Fuel cells or a reactor would carry it through."}`, act: g.has("nuclear_power") ? "build:moonreactor" : g.has("fuel_cells") ? undefined : "tech:fuel_cells" });
      else if (sun >= 0.5 && turn < 3 && !reactor) goals.push({ icon: "🌗", text: `Sunset in ${Math.max(1, Math.round(turn))} days`, sub: "Two weeks of dark and −170 °C follow. Stock up while the arrays still give power." });
    }
    // v0.64: a storm in tomorrow's forecast
    if (w.surface === "earth" && e) {
      const sk = forecastSkill(g);
      if (sk.days >= 1) {
        const tm = moment({ t: s.t + DAY, seed: w.seed, loc: s.loc });
        const wx = forecastWeather(w.seed, tm.day, 1, tm.weather, sk.acc);
        if (wx === "storm" && e.weather !== "storm") goals.push({ icon: "⛈️", text: "A storm is coming tomorrow", sub: `${sk.name} says so. Outdoor work slows in a storm and rivers can flood; bring in what you need today.` });
      }
    }
    // v0.69: the gas lamps go out
    if (w.surface === "earth" && g.has("gas_lighting") && !g.has("incandescent_lamp") && s.r.gas <= 0.5) goals.push({ icon: "🔥", text: "The gas lamps are out", sub: "No town gas in store, so people stop work at dusk again. Gas stokers at a gasworks bake it from coal.", act: w.buildings.some((b) => b.kind === "gasworks") ? "job:gasman" : "build:gasworks" });
    // v0.63: woven clothes wear out
    if (w.surface === "earth" && g.has("looms") && s.r.cloth <= 0.5 && g.population >= 4) goals.push({ icon: "🧵", text: "Out of linen: clothes are wearing thin", sub: `People lose 2 °C of warmth until weavers make more cloth (about ${Math.max(1, Math.round(g.population * 3))} kg a year for ${g.population} people).`, act: w.buildings.some((b) => b.kind === "loomhouse" || b.kind === "textilemill") ? "job:weaver" : "build:loomhouse" });
    for (const q of (s.inquiries ?? []).slice(0, 2)) {
      const cost = g.inquiryCost(q.cause);
      goals.push({ icon: "🔎", text: `Hold an inquiry: ${LESSON[q.cause]?.name.toLowerCase() ?? q.cause}`, sub: `${q.what}${q.count > 1 ? ` (and ${q.count - 1} more)` : ""}. Costs ${num(cost)} knowledge; each finding makes these accidents a quarter rarer.`, act: `inq:${q.id}`, pct: Math.min(1, s.r.knowledge / cost) });
    }
    // v0.152: the early chains: when a chain is stuck, point at the floor or the trade that unsticks it
    if (w.surface === "earth") {
      const chain = (when: boolean, bld: string, job: string, icon: string, text: string, sub: string) => {
        if (!when || !g.has(BUILDING[bld]?.requires) || !g.has(JOB[job]?.requires)) return;
        if (!s.builds[bld]) goals.push({ icon, text: `Build a ${BUILDING[bld].name.toLowerCase()}: ${text}`, sub, act: `build:${bld}` });
        else if (!w.jobCount(job)) goals.push({ icon, text: `Give someone the ${JOB[job].name} job: ${text}`, sub, act: `job:${job}` });
      };
      chain(g.population >= 3 && (w.noAxes || (w.selfKnap && w.knapTime >= 0.01)), "knapfloor", "knapper", "🪨", "tools for everyone", w.noAxes ? "The woodcutters have no hafted axes" : `Everyone loses ${Math.round(w.knapTime * 100)}% of the day knapping their own edges`);
      chain(w.noPoints, "huntbench", "weaponmaker", "🏹", "weapons for the hunters", "The hunters are out of spears and darts: a third slower");
      chain(g.has("cordage") && !(w.gear.cord && w.gear.baskets && w.gear.snares && w.gear.nets), "fibreshelter", "cordmaker", "🧺", "cord and baskets", !w.gear.nets ? "The fishers' nets are torn and not replaced" : !w.gear.snares ? "The traplines are empty of snares" : !w.gear.baskets ? "The baskets have worn through: everyone carries less" : "No cord to tie bundles: gatherers carry less");
      chain(s.r.sheaves > 20, "threshfloor", "thresher", "🌾", "thresh the harvest", `${num(s.r.sheaves)} kg of sheaves are waiting: no one can eat grain still in the ear`);
      chain(g.has("sewn_clothing") && !w.clothed, "hiderack", "hideworker", "🧥", "clothes are worn through", "People feel the cold as if they had nothing on");
      chain(s.r.food > g.population * FOOD_PER_PERSON * DAY * 8 && s.r.drymeat < g.population * 20, "smokerack", "smoker", "🥩", "put the surplus by", "Fresh food rots in days; dried meat keeps a year");
    }
    // v0.326: one person and a food goal already says "click a bush": don't say it twice
    if (EMPTY) for (const x of this.fireGoals()) goals.push(x);
    else if (idle && !(g.population <= 1 && goals.some((x) => x.act === "node:berry"))) goals.push({ icon: "🙋", text: `${idle} ${idle === 1 ? "person has" : "people have"} nothing to do`, sub: "Click to find them, then pick a job on the card beside them", act: "idle:" });
    if (!EMPTY && g.population >= g.housing) { const bed = BUILDINGS.filter((b) => b.housing && b.surface === w.surface && g.has(b.requires) && b.max !== 0).sort((a, b) => (b.housing ?? 0) - (a.housing ?? 0))[0]; if (bed) goals.push({ icon: "🛏", text: `Build a ${bed.name.toLowerCase()} so the next person has a bed`, sub: `Sleeps ${bed.housing}`, act: `build:${bed.id}` }); }
    const tight = (Object.keys(s.r) as ResourceId[]).filter((k) => Number.isFinite(g.cap(k)) && s.r[k] >= g.cap(k) * 0.9);
    if (tight.length) { const st = BUILDINGS.filter((b) => b.store && b.surface === w.surface && b.max !== 0 && g.has(b.requires)).sort((a, b) => (b.store ?? 0) - (a.store ?? 0))[0]; if (st) goals.push({ icon: "📦", text: `Storage is nearly full (${tight.map((k) => lower(k)).slice(0, 3).join(", ")})`, sub: `A ${st.name.toLowerCase()} holds ${st.store} more of each`, act: `build:${st.id}` }); }
    const piled = w.buildings.filter((b) => w.pileAt(b.uid) >= BUFFER).length;
    const hauler = w.surface === "moon" ? "moonhauler" : "hauler";
    if (piled && !w.jobCount(hauler) && g.has(JOB[hauler]?.requires)) goals.push({ icon: "🛒", text: `${piled} ${piled === 1 ? "building is" : "buildings are"} full of finished goods`, sub: "Give someone the Hauler job to keep them working", act: `job:${hauler}` });
    // the quest book: what's open now on the chapter you're in, in the order the page reads
    const ctx = this.c.questCtx();
    const page = currentPage((id) => isDone(g, id), (q) => isOpen(g, q));
    const open = page.quests.filter((id) => !isDone(g, id) && isOpen(g, QUEST[id])).map((id) => ({ id, pct: progress(ctx, QUEST[id]) })).sort((a, b) => page.at[a.id].x - page.at[b.id].x || page.at[a.id].y - page.at[b.id].y); // reading order: left to right, as the page is laid out
    // v0.326: a calmer list: at most four lines, and only one quest when something urgent is showing
    for (const { id, pct } of goals.length ? [...open].sort((a, b) => prestigeOf(a.id) - prestigeOf(b.id)).slice(0, 1) : open.slice(0, 3)) {
      const d = QUEST[id];
      const n = d.goal > 1 ? `${num(Math.min(d.goal, d.measure(ctx)))}/${num(d.goal)} · ` : "";
      goals.push({ icon: d.reward ? "🎁" : "📜", text: d.title, sub: `${"★".repeat(prestigeOf(id))} ${d.task ? `${d.task} · ` : ""}${n}${page.title}${d.desc ? ` · ${d.desc.split(/(?<=\.) /)[0]}` : ""}`, act: `quest:${id}`, pct });
    }
    this.paintGoals(goals);
  }
  private paintGoals(goals: { icon: string; text: string; sub?: string; act?: string; pct?: number; big?: boolean }[]) {
    const html = goals.slice(0, GOALS_MAX).map((x) => `<button type="button" class="goal${x.big ? " big" : ""}" ${x.act ? `data-goal="${x.act}"` : ""}><span class="gi">${x.icon}</span><span class="gt"><b>${esc(x.text)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}${x.pct !== undefined && x.pct < 1 ? `<i class="gbar"><i style="width:${(x.pct * 100).toFixed(0)}%"></i></i>` : ""}</span></button>`).join("") || `<p class="hint">Nothing urgent. Explore the tech tree or the solar system.</p>`;
    const el = document.getElementById("goals");
    if (!el || el.dataset.k === html) return;
    el.dataset.k = html;
    // v0.120: when only the progress moved, update the bars and lines in place, so the bars glide and hover holds;
    // a goal that wasn't there before eases in
    const shown = goals.slice(0, GOALS_MAX), keyOf = (x: { text: string; act?: string }) => `${x.act ?? ""}|${x.text}`;
    const ks = shown.map(keyOf).join("\n");
    if (el.dataset.ks === ks && el.children.length === shown.length) {
      shown.forEach((x, i) => {
        const b = el.children[i] as HTMLElement, sm = b.querySelector("small"), bar = b.querySelector<HTMLElement>(".gbar > i");
        if (sm && x.sub && sm.textContent !== x.sub) sm.textContent = x.sub;
        if (bar && x.pct !== undefined) bar.style.width = `${(x.pct * 100).toFixed(0)}%`;
        else if (!!bar !== (x.pct !== undefined && x.pct < 1)) { el.dataset.ks = ""; }
      });
      if (el.dataset.ks) return;
    }
    const before = new Set((el.dataset.ks ?? "").split("\n"));
    el.dataset.ks = ks; el.innerHTML = html;
    if (before.size > 1 || (el.dataset.seen ?? "")) shown.forEach((x, i) => { if (!before.has(keyOf(x))) el.children[i]?.classList.add("goal-in"); });
    el.dataset.seen = "1";
  }

  /** A machine's parts: one per slot, with how worn each is and what else could go in. */
  private designHTML(b: PlacedBuilding) {
    const w = this.w, g = this.g, m = b.machine!;
    const fit = m.fit ? partOf(b.kind, m.fit.slot, m.fit.option) : undefined;
    const rows = DESIGNS[b.kind].map((slot) => {
      const cur = m.parts[slot.id], cond = m.cond[slot.id] ?? 1, o = partOf(b.kind, slot.id, cur)!;
      const opts = slot.options.map((x) => {
        const known = g.has(x.requires), afford = g.canAfford(x.cost), on = x.id === cur;
        const fx = [x.speed && x.speed !== 1 ? `work ×${x.speed}` : "", x.fuel ? `fuel ×${x.fuel}` : "", x.heat ? `+${x.heat} °C` : "", x.out ? `power ×${x.out}` : "", x.eff ? `efficiency ×${x.eff}` : "", x.risk ? `risk ×${x.risk}` : "", x.furl ? `works to ${x.furl} m/s` : "", x.timber ? `timber ×${x.timber}` : "", x.life < 9999 ? `lasts ~${x.life} working days` : "never wears out"].filter(Boolean).join(", ");
        return `<button type="button" class="rec ${on ? "on" : ""}" data-part="${slot.id}:${x.id}" ${on || !known || !afford || m.fit ? "disabled" : ""} data-tip="text:${esc(x.note)} ${fx}."><b>${esc(x.name)}</b><small>${on ? (o.life < 9999 ? `${Math.max(0, Math.round(cond * 100))}% left` : "fitted") : !known ? `needs ${TECH_NAME[x.requires!] ?? x.requires}` : Object.keys(x.cost).length ? amountsText(x.cost) : "free"}</small></button>`;
      }).join("");
      return `<div class="hint"><b>${esc(slot.name)}</b>${cond < WORN && o.life < 9999 ? ` <span class="short">${cond <= 0 ? "worn out" : "badly worn"}</span>` : ""}</div><div class="recs">${opts}</div>`;
    }).join("");
    const broken = w.brokenSlot(b);
    const status = m.fit ? `Fitting ${fit?.name.toLowerCase() ?? "a part"}: ${Math.round((m.fit.work / m.fit.need) * 100)}%${m.fit.paid ? "" : " (waiting for materials)"}` : broken ? "Broken down: waiting for the part to be replaced" : "Working";
    const sp = broken ? w.replaceCost(b, broken) : undefined;
    return `<div class="recipes"><div class="row-between"><b>Design</b><span class="tag ${m.fit || broken ? "short" : ""}">${status}</span></div>${rows}<div class="hint">Changing a part stops the machine while it's fitted. Worn-out parts are replaced from ${g.s.r.spares >= 1 ? `spare parts (${num(g.s.r.spares)} in store)` : "spare parts made at a workshop, or from raw materials at twice the work"}.${sp ? ` This one needs ${sp.spares ? `${sp.spares} spare parts` : amountsText(sp.cost)}.` : ""}</div></div>`;
  }

  /** A furnace's choice of what to make, with the heat each needs. */
  private recipeHTML(b: PlacedBuilding, job: Job, making: string) {
    const g = this.g;
    const hot = (fuel?: "wood" | "charcoal" | "coke") => g.furnaceTemp(fuel) + this.w.buildingHeat(b);
    const rows = job.recipes!.map((r) => {
      const known = g.has(r.requires), warm = hot(r.fuel) >= (r.minTemp ?? 0);
      const why = !known ? `needs ${TECH_NAME[r.requires!] ?? r.requires}` : !warm ? `needs ${r.minTemp} °C` : "";
      const io = `${perSec(r.inputs)} → ${perSec(r.outputs)}`;
      return `<button type="button" class="rec ${b.recipe === r.id ? "on" : ""} ${making === r.id ? "now" : ""}" data-recipe="${r.id}" ${known && warm ? "" : "disabled"} data-tip="text:${io} a minute each${r.minTemp ? `. Needs ${r.minTemp} °C` : ""}"><b>${r.name}</b><small>${why || (making === r.id ? "making now" : r.minTemp ? `${r.minTemp} °C` : "")}</small></button>`;
    }).join("");
    const t = hot("charcoal");
    return `<div class="recipes"><div class="row-between"><b>Makes</b>${job.recipes!.some((r) => r.minTemp) ? `<span class="tag" data-tip="text:Wood fire about 850 °C, charcoal about 1,150 °C. Bellows add 150 °C.">${g.s.r.charcoal > 0 || g.has("charcoal_burning") ? `${t.toLocaleString("en-US")} °C with charcoal` : `${hot("wood")} °C with wood`}</span>` : ""}</div>
      <div class="recs"><button type="button" class="rec ${!b.recipe ? "on" : ""}" data-recipe="" data-tip="text:Make whatever is shortest and has materials"><b>Automatic</b><small>${!b.recipe && making ? `now: ${job.recipes!.find((r) => r.id === making)!.name.toLowerCase()}` : "what's needed"}</small></button>${rows}</div></div>`;
  }

  /** A field: what's growing, how far along, the soil, and which crop to sow. */
  /** v0.96: how often lightning finds this building here */
  private boltSpan(b: PlacedBuilding) {
    const w = this.w, r = w.boltRisk(b);
    if (r <= 0) return "";
    const yrs = 1 / r, when = yrs < 1.5 ? "about every year" : `about once in ${yrs > 5000 ? "5,000+" : num(Math.round(yrs))} years`;
    const rod = this.g.has("lightning_rods");
    return `<span data-tip="text:Lightning strikes ${num(FLASH_DENSITY[this.g.s.loc ?? ""] ?? 1)} times a km² a year here. A building draws strikes from a circle three times its height around it (IEC 62305-2): this one stands ${w.boltHeight(b)} m.${rod ? " Its rod carries a strike to earth." : " A timber roof catches fire; masonry cracks."}">⚡ struck ${when}${rod ? " · rod fitted" : ""}</span>`;
  }
  private fieldHTML(b: PlacedBuilding) {
    const w = this.w, g = this.g, f = w.fieldOf(b), e = w.env;
    const crop = f.crop ? CROP[f.crop] : undefined;
    const stage = f.stage === "fallow" ? (f.crop && f.work > 0 ? `Tilling for ${crop!.name.toLowerCase()}: ${Math.round((f.work / tillWork(w.oxPlough)) * 100)}%` : "Fallow")
      : f.stage === "growing" ? `${crop!.name}${(f.variety ?? 1) > 1 ? " (high-yield)" : ""}: ${Math.round((f.gdd / crop!.gdd) * 100)}% grown` : `${crop!.name}: ripe${f.ripeDays > 14 ? ", shedding grain" : ""}${f.work > 0 ? `, reaped ${Math.round((f.work / reapWork()) * 100)}%` : ""}`;
    const nut = crop ? nutrientFactor(crop, f, f.variety ?? 1) : undefined;
    const soil = `<div class="soil"><span data-tip="text:Plant-available nitrogen, kg per hectare. Peas and dung put it back; grain takes it out.">N ${Math.round(f.n)}</span><span data-tip="text:Phosphorus, kg per hectare">P ${Math.round(f.p)}</span><span data-tip="text:Potassium, kg per hectare">K ${Math.round(f.k)}</span><span data-tip="text:Soil pH, from the rock underneath: ${esc(w.rockAt(b.x + 1, b.y + 1).name)}">pH ${f.ph.toFixed(1)}</span><span data-tip="text:Water in the root zone, of the most this soil holds. Crops suffer below half.">water ${Math.round(f.water ?? 0)}/${Math.round(f.awc ?? 100)} mm</span>${w.irrigated(b) ? `<span>ditch-watered</span>` : ""}${(f.ece ?? 0.5) >= 1.5 ? `<span ${crop && saltFactor(crop, f.ece!) < 0.95 ? `class="short"` : ""} data-tip="text:Salt in the soil, dS/m. Ditch water leaves it behind as it dries; rain and floods wash it down.${crop ? ` ${esc(crop.name)} loses yield above ${crop.salt[0]}.` : ""}">salt ${f.ece!.toFixed(1)}</span>` : ""}${f.stage === "growing" && waterFactor(f) < 0.9 ? `<span class="short">drought −${Math.round((1 - waterFactor(f)) * 100)}%</span>` : ""}${nut?.short ? `<span class="short">short of ${nut.short}</span>` : ""}${f.stage !== "fallow" && f.weeds > 0.15 ? `<span class="short">weeds ${Math.round(f.weeds * 100)}%</span>` : ""}</div>`;
    const sowNow = w.cropToSow(b);
    const rows = CROPS.filter((c) => !c.native || c.native.includes(g.s.loc) || g.has("crop_exchange")).map((c) => {
      const known = cropKnown(c, g.s.loc, g.has);
      const ok = known && !!e && canSow(locationOf(g.s.loc), e.dayOfYear, e.meanC, c);
      const kg = expectedYield({ ...f, stage: "fallow", variety: g.has("high_yield_varieties") ? HYV[c.id] ?? 1 : 1 }, c.id);
      return `<button type="button" class="rec ${b.recipe === c.id ? "on" : ""} ${f.crop === c.id ? "now" : ""}" data-recipe="${c.id}" ${known ? "" : "disabled"} data-tip="text:${esc(c.facts)} Sow above ${c.sowC} °C; needs ${c.gdd.toLocaleString("en-US")} degree-days; killed below ${c.killC} °C; pH ${c.ph[0]}–${c.ph[1]}; salt up to ${c.salt[0]} dS/m."><b>${c.name}</b><small>${ok ? `~${num(kg)} kg here` : "not now"}</small></button>`;
    }).join("");
    return `<div class="recipes"><div class="row-between"><b>${stage}</b>${f.stage !== "fallow" ? `<span class="tag">expect ~${num(expectedYield(f))} kg</span>` : f.lastYield ? `<span class="tag">last harvest ${num(f.lastYield)} kg</span>` : ""}</div>${soil}
      ${rows ? "" : `<div class="hint">No crop was first tamed here. Seed has to come from elsewhere: research Crops and herds from afar.</div>`}<div class="recs"><button type="button" class="rec ${!b.recipe ? "on" : ""}" data-recipe="" data-tip="text:Sow whatever gives most food now, with peas in rotation"><b>Automatic</b><small>${sowNow && f.stage === "fallow" ? `next: ${sowNow.name.toLowerCase()}` : "best crop"}</small></button>${rows}</div></div>`;
  }

  private renderBuilding(box: HTMLElement, b: PlacedBuilding) {
    const w = this.w, def = BUILDING[b.kind];
    const jobs = w.jobsAt(b.kind);
    const here = w.workersAt(b.uid);
    const cap = def.capacity ?? 0;
    const others = w.workers.filter((u) => !here.includes(u)).sort((a, c) => (a.job ? 1 : 0) - (c.job ? 1 : 0));
    const pile = w.piles.get(b.uid) ?? {}, pileTxt = Object.entries(pile).filter(([, v]) => v! >= 0.5).map(([k, v]) => `${num(v!)} ${lower(k as ResourceId)}`).join(", ");
    const recJob = jobs.find((j) => j.recipes);
    const making = recJob ? w.recipeFor(b, recJob)?.id ?? "" : "";
    const key = `b${b.uid}:${here.map((u) => u.id + (u.job ?? "") + doing(u)).join()}:${others.map((u) => u.id + (u.job ?? "")).join()}:${this.clipboard}:${pileTxt}:${b.recipe}:${making}:${w.game.techVersion}:${Math.round((b.wear ?? 0) * 100)}:${(w.powerAvail.get(b.uid) ?? 0).toFixed(1)}:${(w.powerIn.get(b.uid) ?? 0).toFixed(1)}:${b.mine ? Math.round(b.mine.depth * 10) + ":" + Math.round(b.mine.water) : ""}:${b.machine ? JSON.stringify(b.machine.parts) + Object.values(b.machine.cond).map((c) => Math.round(c * 50)).join() + (b.machine.fit ? Math.round((b.machine.fit.work / b.machine.fit.need) * 20) : "") + Math.floor(this.g.s.r.spares) : ""}:${b.field ? `${b.field.stage}${Math.round(b.field.gdd / 20)}${Math.round(b.field.work / 60)}${Math.round(b.field.weeds * 20)}` : ""}`;
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    const facts = [b.kind === "hut" && w.surface === "earth" ? `A ${hutOf(w.game.s.loc).name}, as people build here` : "", b.kind === "pasture" && w.surface === "earth" ? ((h) => h ? `Grazing ${h.name}: ${h.note}${h.wool ? ". Herders shear wool, no milk" : h.milk < 1 ? `. ${Math.round(h.milk * 100)}% of a cow's milk` : ""}. The herd: ${Math.round(w.game.s.herd ?? 0)} of ${(w.game.s.builds.pasture ?? 0) * PASTURE_HEAD} head the pastures carry${(w.game.s.herdFed ?? 1) < 0.99 ? `, short of winter fodder (${Math.round((w.game.s.herdFed ?? 1) * 100)}% fed)` : ""}; ${num(w.game.s.r.hay ?? 0)} kg of hay stacked. Young are born only to a well-fed herd; beyond what the grass carries they are culled for meat and hides` : "No herd animal was ever tamed here. Research Crops and herds from afar")(herdOf(w.game.s.loc, w.game.has("crop_exchange"))) : "", b.kind === "library" && w.surface === "earth" ? ((m) => `Scribes here write on ${m.name}: ${m.note}. ${Math.floor(w.game.s.r.texts)} texts on the shelves`)(mediumOf(w.game.s.loc, w.game.has("paper"))) : "", b.kind === "aqueduct" && w.surface === "earth" ? ((q) => q.src ? `A spring in ${esc(w.rockAt(q.src.x, q.src.y).name.toLowerCase())} ${Math.round(q.dist)} tiles off gives ${num(q.spring / 1000)} m³ a day; the channel could carry ${num(q.channel / 1000)}; ${num(q.litres / 1000)} m³ reaches town, water for ${num(q.litres / 20)} people` : "No spring within reach")(w.aqueductFlow(b)) : "", b.kind === "rubbergrove" ? `The trees here yield ${Math.round(w.heveaFactor * 100)}% of a tropical plantation` : "", def.housing ? `Sleeps ${def.housing}` : "", def.storage ? `Workers drop their loads here${def.store ? `, holds ${def.store} of each thing` : ""}` : "", def.workBoost ? (b.kind === "campfire" ? (w.fireLit ? `Burning: everyone +${Math.round(def.workBoost * 100)}%` : "Out: no bonus until there are sticks or wood to burn") : `Everyone +${Math.round(def.workBoost * 100)}%`) : "", def.knowledgeBoost && b.kind !== "library" ? `Knowledge +${Math.round(def.knowledgeBoost * 100)}%` : ""].filter(Boolean).join(" · ");
    let body = "";
    if (jobs.length && cap) {
      const full = here.length >= cap;
      body = `<div class="row-between"><b>${jobs.map((j) => `<a data-cx="job:${j.id}" data-tip="job:${j.id}">${j.name}</a>`).join(" / ")}</b><span class="tag">${here.length} of ${cap < 99 ? cap : "any"}</span></div>
        ${jobs.length > 1 ? `<div class="hint">${jobs.map((j) => j.verb).join(" · ")}</div>` : jobs[0].recipes || jobs[0].id === "farmer" ? "" : `<div class="hint">${jobs[0].verb}: ${(jobs[0].inputs ? perSec(jobs[0].inputs) + " → " : "") + perSec(jobs[0].outputs)} a minute each</div>`}
        <div class="slots">${here.map((u) => `<div class="slot"><span class="dot" style="background:${JOB[u.job!].color}"></span><span>${u.name}</span><span class="tag">${doing(u)}</span><button type="button" data-unassign="${u.id}">Remove</button></div>`).join("") || `<div class="hint">Nobody works here yet.</div>`}</div>
        <button type="button" class="primary" data-addnext="1" ${full || !others.some((u) => !u.job) ? "disabled" : ""}>Add the next free person</button>
        ${full ? `<div class="hint">Full. Build another ${def.name.toLowerCase()} for more workers.</div>` : others.length ? `<div class="hint">Or pick someone (people with a job will switch):</div><div class="pick">${others.map((u) => `<button type="button" data-assign="${u.id}"><span class="dot" style="background:${u.job ? JOB[u.job].color : "#5d6070"}"></span>${u.name}<small>${u.job ? JOB[u.job].name : "free"}</small></button>`).join("")}</div>` : ""}`;
    } else body = `<div class="hint">Nobody works in ${aAn(def.name)} ${def.name.toLowerCase()}.</div>`;
    if (pileTxt) body = `<div class="pilebox"><b>Waiting to be hauled:</b> ${pileTxt}${w.pileAt(b.uid) >= BUFFER ? ` <span class="short">(full, work has stopped)</span>` : ""}${w.jobCount("hauler") + w.jobCount("moonhauler") ? "" : `<div class="hint">With no haulers, workers carry their own goods to storage. A Hauler keeps them working.</div>`}</div>` + body;
    if (recJob) body = this.recipeHTML(b, recJob, making) + body;
    if (b.kind === "farm" && w.surface === "earth") body = this.fieldHTML(b) + body;
    if (b.kind === "icehouse" && w.surface === "earth") {
      const kg = this.g.s.iceKg ?? 0, room = w.iceRoom, src = w.iceSource, loss = iceLoss(w.env?.meanC ?? 10);
      body = `<div class="soil"><span data-tip="text:30 tonnes to each ice house, packed in straw">${num(kg / 1000)} of ${num(room / 1000)} tonnes of ice</span><span data-tip="text:Insulated with earth and straw it loses a little every day, more in summer heat">melting ${(loss * 100).toFixed(2)}% a day</span><span class="${src ? "" : "short"}" data-tip="text:River ice must be 10 cm thick to stand on and cut${this.g.has("yakhchal") ? "; the night pools freeze on clear nights below about 6 °C" : ""}">${src === "river" ? `river ice ${num(w.riverIce)} cm: cutting` : src === "pools" ? "the night pools are freezing" : w.riverIce > 0 ? `river ice ${num(w.riverIce)} cm: too thin to cut` : "no ice to cut now"}</span>${kg > 1 ? `<span class="good">larder kept at 2 °C</span>` : ""}</div>` + body;
    }
    if (b.kind === "glasshouse" && w.surface === "earth") {
      const out = w.airC, inC = w.glassC, gr = growthAt(inC), coalDay = w.glassCoal * DAY;
      body = `<div class="soil"><span data-tip="text:Glass lets sunlight in and holds the warm air still: 2 °C warmer on a dark day, up to 8 °C in full sun">inside ${num(inC)} °C (outside now ${num(out)} °C)</span><span class="${gr < 0.3 ? "short" : ""}" data-tip="text:Plants grow little below about 5 °C and best from 16 °C">growth ${Math.round(gr * 100)}%</span>${this.g.has("hot_water_heating") ? `<span class="${w.glassHeated ? "" : "short"}" data-tip="text:Hot-water pipes hold it at 14 °C; single glass leaks about 6 W per m² per °C">${coalDay > 0 ? `pipes burning ${num(coalDay)} kg coal a day` : w.glassHeated ? "pipes cold: warm enough" : "pipes cold: no coal"}</span>` : ""}</div>` + body;
    }
    if ((b.kind === "potteryard" || b.kind === "kiln") && w.surface === "earth") {
      const clay = clayOf(this.g.s.loc), k = kilnC(this.g.has), fired = Math.min(k, clay.maxC - 20);
      body = `<div class="soil"><span data-tip="text:${esc(clay.note)}">${clay.name} (${clay.mineral}, ${clay.fe}% iron)</span><span data-tip="text:Open fire about 750 °C, a closed kiln 950, a climbing kiln 1,250, porcelain 1,300. A clay can only be fired a little below where it starts to slump (${clay.maxC} °C here).">fired at ${num(fired)} °C${fired < k ? " (the clay can't take more)" : ""}</span><span data-tip="text:Water a fired body soaks up (ASTM C373): earthenware over 6%, stoneware 0.5–3%, porcelain under 0.5%. The less it soaks up, the longer a jar lasts.">${ware(clay, k)} · soaks up ${absorption(clay, k).toFixed(1)}% · jars last ×${potLife(clay, k).toFixed(1)}</span></div>` + body;
    }
    const st = STRUCTURE[b.kind];
    if (st && w.surface === "earth") {
      const ratio = w.loadRatio(b), wear = b.wear ?? 0;
      const life = w.wearRate(b) > 0 ? Math.round((1 - wear) / w.wearRate(b) / 365) : Infinity;
      const mat = st.kind === "timber" ? "timber" : st.kind === "steel" ? "steel" : b.mortar ? "lime" : st.kind === "brick" ? "brick" : "drystone";
      body = `<div class="structure"><div class="row-between"><b data-tip="text:${esc(BUILD_MATERIAL[mat].facts)}">${STRUCTURE_NAME[st.kind]}${st.kind === "stone" || st.kind === "brick" ? (b.mortar ? " in lime mortar" : " in mud mortar") : ""}${b.footing ? ` · ${b.footing} footings` : ""}</b><span class="tag ${wear > 0.7 ? "short" : ""}">condition ${Math.round((1 - wear) * 100)}%</span></div>
        <div class="soil"><span data-tip="text:What the ground under it can carry (BS 8004 presumed values), halved by a river or lake close by, more with footings">ground carries ${num(w.bearing(b))} kPa</span><span data-tip="text:What the building presses down with">it presses ${st.load} kPa</span>${ratio > 1 ? `<span class="short">sinking: ${Math.round(ratio * 100)}% of what the ground can take</span>` : ""}<span data-tip="text:At today's rate of wear, without mending">${Number.isFinite(life) ? `stands ~${life > 999 ? "999+" : life} more years` : ""}</span>${this.boltSpan(b)}</div></div>` + body;
    }
    if (b.mine) {
      const m = b.mine, inflow = w.mineInflow(b), pump = Math.round(w.minePumping(b)), aq = aquiferOf(w.rockAt(b.x, b.y));
      body = `<div class="recipes"><div class="row-between"><b>${m.depth < 10 ? `Sinking the shaft: ${m.depth.toFixed(1)} of 10 m` : `${Math.round(m.depth)} m deep`}</b><span class="tag">${num(m.reserve)} ${lower(m.res)} left below</span></div>
        <div class="soil"><span data-tip="text:Water table ${aq.depth} m down in ${esc(w.rockAt(b.x, b.y).name.toLowerCase())}">water in ${inflow.toFixed(1)} m³/day</span><span>pumps ${pump} m³/day</span><span class="${m.water > MINING.floodAt ? "short" : ""}">sump ${m.water.toFixed(1)} of ${MINING.floodAt} m³${m.water > MINING.floodAt ? ": flooded" : ""}</span><span class="${w.mineAir(b) < 1 ? "short" : ""}">${w.mineAir(b) < 1 ? "bad air: half speed" : "air good"}</span>${m.coal ? `<span class="${w.firedampRisk(b) > 0.001 ? "short" : ""}" data-tip="text:Methane from the coal explodes at 5–15% in air. Ventilation and the safety lamp make it rarer.">firedamp ${(w.firedampRisk(b) * 365 * 100).toFixed(0)}% a year</span>` : ""}</div>
        <div class="hint">${((rk, cut) => `${esc(rk.name)}, ${rk.ucs} MPa: cutting at ${Math.round(cut * 100)}% of the pace in limestone${this.g.has("fire_setting") && !w.mineHas("blasting") && rk.ucs > 60 ? `, fire-setting burns ${FIRE_WOOD_PER_M} wood a metre` : ""}. `)(w.rockAt(b.x, b.y), cutRate(w.rockAt(b.x, b.y), w.mineHas))}Timbering uses ${MINING.timberPerM} wood per metre. ${inflow > pump && !this.g.has("horse_gin") ? "Water is coming in faster than you can pump: miners have to bail." : ""}</div></div>` + body;
    }
    if (b.machine && w.surface === "earth") body = this.designHTML(b) + body;
    const prime = b.kind === "waterwheel" || b.kind === "windmill" || b.kind === "steamengine" || b.kind === "powerstation" || b.kind === "windturbine" || b.kind === "solarpark" || b.kind === "geothermal";
    if (prime && w.surface === "earth") {
      const avail = w.powerAvail.get(b.uid) ?? 0, used = w.powerUsed.get(b.uid) ?? 0;
      let what = "", why = "";
      if (b.kind === "waterwheel") { const k = w.wheelKind(b), flow = w.riverFlow(); what = k.name; why = `${esc(k.note)} ${k.flow} m³/s falling ${k.head} m at ${Math.round(k.eff * 100)}% efficiency. ${flow <= 0 ? `Ice in the race: ${w.riverIce.toFixed(0)} cm on the river. Frazil and anchor ice clog the wheel long before the river is solid; it turns again after the thaw.` : `The river is running at ${Math.round(flow * 100)}% this month.`}`; }
      else if (b.kind === "windmill") { const v = w.windAt(b); what = `Wind ${v.toFixed(1)} m/s at the sails`; why = v < 3 ? "Too calm to turn the sails." : v > 15 ? "Sails furled: the wind is too strong." : `Power grows with the cube of the wind: twice the wind, eight times the power.${w.tileAt(b.x, b.y) === 4 ? " On a hill, the wind is a quarter stronger." : ""}`; }
      else if (b.kind === "geothermal") { const r = reservoirOf(this.g.s.loc), p = this.g.s.geoP ?? 1; what = `Reservoir ${r.tC} °C at ${r.depthKm} km`; why = `${esc(r.note[0].toUpperCase() + r.note.slice(1))}. ${w.geoFull <= 0 ? (r.tC >= BINARY_MIN ? "Too cool to flash to steam: a binary-cycle plant could use it." : "Too cool for any power plant.") : `${num(w.geoFull)} kW at full pressure; the reservoir is at ${Math.round(p * 100)}%${this.g.has("reinjection") ? " (brine reinjected)" : ", falling about 4% a year for each plant"}.`}`; }
      else if (b.kind === "windturbine") { const v = w.turbineWind(b); what = `Wind ${v.toFixed(1)} m/s at the hub`; why = v < 3.5 ? "Too calm: the blades stand still below 3.5 m/s." : v > 25 ? "Feathered and braked: above 25 m/s the gale would wreck it." : v >= 13 ? "Full power: the blades pitch to spill the rest." : "Power grows with the cube of the wind until full power at about 13 m/s."; }
      else if (b.kind === "solarpark") { const e = w.env, el = e ? Math.asin(Math.max(-1, Math.min(1, sunSine(e.lat, e.dayOfYear, e.timeOfDay)))) * 180 / Math.PI : 0; what = el > 0 ? `Sun ${Math.round(el)}° up, ${e?.weather ?? "clear"}` : "The Sun is down"; why = el <= 0 ? "Night: nothing until the Sun is up. Batteries carry the load." : `Peak ${Math.round(SOLAR_PEAK)} kW at noon in a clear sky; cloud cuts it to a third, rain to a seventh.`; }
      else if (b.kind === "powerstation") { const fuel = w.engineFuel(); what = "Steam turbine and generator"; why = `${(w.turbineEff(b) * 100).toFixed(0)}% of the fuel's heat becomes electricity${w.coolingWater(b) ? "" : " (warm condenser: build by water or a cooling tower)"}. ${w.engineWaste(b) > 0 ? `Throwing away ${num(w.engineWaste(b))} kW of heat. ` : ""}${!fuel ? "No coal, charcoal or wood to burn." : ""} Needs 2 engine men for full power.`; }
      else { const k = w.engineKind(), fuel = w.engineFuel(); what = k.name; why = `${esc(k.note)} At full power it burns ${num(w.engineBurn())} kg of ${lower((fuel ?? "coal") as ResourceId)} a day (${(w.engineEff(b) * 100).toFixed(1)}% efficient; Carnot allows ${(w.engineCarnot(b) * 100).toFixed(0)}% at ${k.bar} bar). ${w.engineWaste(b) > 0 ? `Throwing away ${num(w.engineWaste(b))} kW of heat. ` : ""}${w.coolingWater(b) ? "" : "No cold water near: the condenser runs warm and wastes fuel. Build by a river, a well or a cooling tower."}${!w.engineCrewed(b) ? " Needs an engine man." : !fuel ? " No coal, charcoal or wood to burn." : ""}`; }
      body = `<div class="recipes"><div class="row-between"><b>${what}</b><span class="tag">${avail.toFixed(1)} kW${avail > 0 ? `, ${used.toFixed(1)} in use` : ""}</span></div><div class="hint">${why}</div><div class="hint">${w.game.s.t < w.blackoutUntil ? `<b class="short">Blackout: the grid is down for ${Math.ceil(w.blackoutUntil - w.game.s.t)} more minutes.</b> ` : ""}Drives machines in buildings within ${w.game.has("electricity") ? `${REACH.shaft} tiles by shaft, and anywhere by wire at ${w.gridKind().volts.toLocaleString("en-US")} V` : `${REACH.shaft} tiles${w.game.has("flat_rods") ? `, mine shafts within ${REACH.rods}` : ""}`}.</div></div>` + body;
    }
    const use = POWER_USE[b.kind];
    if (use && w.surface === "earth" && this.g.has("water_wheel")) {
      const got = w.powerIn.get(b.uid) ?? 0, share = w.powerShare(b), want = w.powerDemand(b);
      body = `<div class="soil"><span data-tip="text:${esc(use.what)}. ${w.useKW(b)} kW when worked.">power ${got.toFixed(1)} of ${want.toFixed(1)} kW</span><span>${use.needs ? `${JOB[use.job]?.name ?? use.job}s at ${Math.round(share * 100)}%: nothing without power` : `${JOB[use.job]?.name ?? use.job}s +${Math.round(use.boost * share * 100)}% (up to +${Math.round(use.boost * 100)}%)`}</span>${b.mine && w.pumpKW(b) > 0 ? `<span>pumps ${w.pumpKW(b).toFixed(1)} kW</span>` : ""}${(w.wiredIn.get(b.uid) ?? 0) > 0 ? `<span data-tip="text:Power from further away comes by wire: the dynamo, the motor and the line's resistance each take a share">${(w.wiredIn.get(b.uid) ?? 0).toFixed(1)} kW by wire</span>` : ""}</div>` + body;
    }
    if (b.kind === "clinic") {
      const ill = w.units.filter((u) => u.disease), nursed = ill.filter((u) => u.treated).length, room = Math.max(0, w.careRoom());
      const vs = DISEASES.filter((d) => d.vaccine && this.g.has(d.vaccine.tech));
      const vaxed = vs.map((d) => `${w.units.filter((u) => u.vax?.[d.id] !== undefined).length} against ${d.name.toLowerCase()}`).join(", ");
      body = `<div class="recipes"><div class="row-between"><b>${nursed} nursed</b><span class="tag">room for ${room} more</span></div><div class="hint">${ill.length ? `Sick now: ${ill.map((u) => `${esc(u.name)} (${DISEASE[u.disease!].name.toLowerCase()}${u.treated ? "" : ", not nursed"})`).join(", ")}.` : "Nobody is sick."}${vs.length ? ` Vaccinated: ${vaxed}. Each jab takes ${VACCINATE_MIN} minutes and ${DOSE.vaccine * 1000} g of medicine.` : ""}${this.g.has("antibiotics") ? ` Antibiotic resistance: ${Math.round((this.g.s.resistance ?? 0) * 100)}%.` : ""}</div></div>` + body;
    }
    if (b.kind === "aluminaworks" || b.kind === "bauxitepit") {
      const gr = w.bauxiteGrade();
      body = `<div class="recipes"><div class="row-between"><b>Bauxite here: ${Math.round(gr * 100)}% alumina</b><span class="tag ${gr < 0.4 ? "short" : ""}">${gr >= 0.48 ? "rich" : gr >= 0.4 ? "fair" : "poor"}</span></div><div class="hint">Bauxite forms where heavy rain has leached the ground for ages: tropical and Mediterranean land has the rich kind. ${gr < 0.4 ? "Here it is siliceous and lean, so each kilogram gives less alumina." : "Each kilogram gives about " + Math.round(gr * 0.9 * 1000) + " g of alumina."}</div></div>` + body;
    }
    if (b.kind === "chipfab" && this.g.has("planar_process")) {
      const y = w.chipYield();
      body = `<div class="recipes"><div class="row-between"><b>${Math.round(y * 100)}% of chips work</b><span class="tag ${y < 0.5 ? "short" : ""}">${w.defects()} defects/cm²</span></div><div class="hint">Each die is ${DIE_CM2 * 100} mm²; a speck of dust or a flaw in the crystal ruins it, so the share that works is e^(−defects × area). ${this.g.has("clean_rooms") ? "Laminar-flow clean rooms keep the air almost free of dust." : "Clean rooms would cut the defects about sevenfold."} ${Math.round(WAFER_YIELD * 100)}% of each crystal survives sawing into wafers.</div></div>` + body;
    }
    if (b.kind === "arcfurnace" || b.kind === "siemensreactor") {
      const arc = b.kind === "arcfurnace";
      body = `<div class="recipes"><div class="hint">${arc ? `Each kilogram of ${Math.round(ARC.purity * 100)}% silicon takes ${ARC.quartz} kg of quartz, ${ARC.carbon} kg of carbon and ${ARC.kWh} kWh at about ${ARC.tempC.toLocaleString("en-US")} °C.` : `Each kilogram of pure silicon (${Math.round(nines(0.9999999995))} nines) takes ${SIEMENS.silicon} kg of furnace silicon, ${SIEMENS.chlorine} kg of make-up chlorine and ${SIEMENS.kWh} kWh. From ${Math.round(nines(ARC.purity))} nines to 9.`}</div></div>` + body;
    }
    if (b.kind === "potline" || b.kind === "krollplant") {
      const al = b.kind === "potline";
      body = `<div class="recipes"><div class="hint">${al ? `Each kilogram of aluminium takes ${HALL.alumina} kg of alumina, ${HALL.anode} kg of carbon anode and ${HALL.kWh} kWh at ${HALL.tempC} °C.` : `Each kilogram of titanium takes about ${Math.round(1 / (0.599 * KROLL.tio2 * KROLL.recovery))} kg of heavy sand (${KROLL.tio2 * 100}% rutile), ${KROLL.chlorineLoss} kg of make-up chlorine and ${KROLL.kWh} kWh.`}</div></div>` + body;
    }
    if (b.kind === "computer" && w.computerOf(b)) {
      const { sw, mem } = w.computerOf(b)!, real = effectiveAdds(sw.adds, mem.feed), t = addTime(real);
      const ops = w.units.filter((u) => u.building === b.uid && u.state === "station").length;
      const dn = downtime(sw.failsPerDay, sw.fixMin), state = b.tubeOut ? "a tube has failed: none in stock" : b.down && this.g.s.t < b.down ? "finding a failed part" : ops ? "running" : "idle";
      const speed = t >= 1 ? `${t.toFixed(1)} s` : t >= 1e-3 ? `${(t * 1e3).toFixed(1)} ms` : `${(t * 1e6).toFixed(1)} µs`;
      body = `<div class="recipes"><div class="row-between"><b>${esc(sw.name)}, ${esc(mem.name.toLowerCase())}</b><span class="tag ${b.tubeOut ? "short" : ""}">${state}</span></div>
        <div class="soil"><span data-tip="text:Like the ${esc(sw.machine)}">${sw.count.toLocaleString("en-US")} switches</span><span>${real.toLocaleString("en-US")} additions a second${real < sw.adds ? ` (the ${esc(mem.name.toLowerCase())} can't feed more)` : ""}</span><span>one addition in ${speed}</span><span>${sw.kW} kW</span></div>
        <div class="soil"><span>a part fails every ${sw.failsPerDay >= 1 ? `${(24 / sw.failsPerDay).toFixed(1)} hours` : `${(1 / sw.failsPerDay).toFixed(0)} days`}, ${sw.fixMin} min to find</span><span>down ${(dn * 100).toFixed(2)}% of the time</span><span>useful ${Math.round(mem.share * 100)}% of the time</span></div>
        <div class="hint">Each operator gets ${computeKnowledge(sw.adds, mem.share, mem.feed).toFixed(2)} knowledge a minute at full power. ${b.fails ?? 0} failures so far.${sw.id === "tube" ? ` Failed tubes are replaced from stock (${num(this.g.s.r.tubes / TUBE_KG)} tubes, ${num(this.g.s.r.tubes)} kg).` : ""}</div></div>` + body;
    }
    if (b.kind === "garage" || b.kind === "engineshed") {
      const ids = b.kind === "garage" ? ["lorry"] : VEHICLES.filter((v) => v.shed?.kind === "engineshed" && this.g.has(v.requires)).map((v) => v.id);
      const out = w.units.filter((u) => u.shed === b.uid).length;
      const rows = ids.map((id) => { const s = w.vehicleStats(id, b.uid), kmh = (key: string) => Math.round(Math.min(s.cap, topSpeed(s.kW, s.mass + s.payload, (CRR[key] ?? CRR.none) * s.crr)) * 3.6); return `<div class="row-between"><b>${esc(VEHICLE[id].name)}</b><span class="tag">${num(s.payload / 1000)} t · ${s.kW} kW</span></div><div class="hint">${b.kind === "garage" ? `Loaded: ${kmh("none")} km/h on open ground, ${kmh("gravel")} on gravel, ${kmh("paved")} on paving${kmh("paved") >= Math.round(s.cap * 3.6) ? ` (the tyres' limit is ${Math.round(s.cap * 3.6)} km/h)` : ""}.` : `Loaded: ${kmh("rail")} km/h on the rails.`} Burns ${lower(s.fuel ?? "coal")} at ${Math.round(s.eff * 100)}% efficiency.</div>`; }).join("");
      body = `<div class="recipes">${rows || `<div class="hint">No locomotives known yet.</div>`}<div class="hint">${out} of ${VEHICLE[ids[0] ?? "steam_loco"].shed!.per} out on the road${b.kind === "engineshed" ? " or the rails" : ""}.</div></div>` + body;
    }
    if (b.kind === "batteries") { const ch = b.charge ?? 0; body = `<div class="recipes"><div class="row-between"><b>${ch.toFixed(0)} of ${w.batteryKWh} kWh${w.plated ? "" : " (plates sulfated: no lead and acid to renew them)"}</b><span class="tag">up to ${BATTERY.kW} kW</span></div><div class="pbar"><i style="width:${(ch / BATTERY.kWh) * 100}%"></i></div><div class="hint">Charges from whatever the generators have spare, and gives it back (about ${Math.round(BATTERY.eff * 100)}%) when they fall short. Lead-acid cells hold about 35 Wh per kg.</div></div>` + body; }
    if (b.kind === "waterworks") { const q = w.waterworksFlow(b); body = `<div class="recipes"><div class="row-between"><b>Water for ${num(w.waterworksServes(b))} people</b><span class="tag">${num(q)} m³/day</span></div><div class="hint">${q > 0 ? `The pump pushes water ${num(Math.hypot(b.x - w.camp.x, b.y - w.camp.y) * 10)} m down the main to a standpipe 20 m up. Friction in the pipe takes more power the faster the water runs: a wider, smoother main gets more through.` : "No power: put a steam engine, water wheel or windmill within reach, and a waterman inside."}</div><div class="hint">All water: ${w.wellCapacity} people of ${w.workers.length}.</div></div>` + body; }
    if (b.kind === "well") { const aq = aquiferOf(w.rockAt(b.x, b.y)); body = `<div class="recipes"><div class="row-between"><b>Water for ${w.wellServes(b)} people</b><span class="tag">${aq.depth} m down</span></div><div class="hint">${esc(w.rockAt(b.x, b.y).name)}: ${esc(aq.note)} About ${num(aq.yield)} litres a day; each person needs 20.</div><div class="hint">All wells: ${w.wellCapacity} people of ${w.workers.length}.</div></div>` + body; }
    if (b.kind === "steelmill" && w.surface === "earth" && this.g.has("bessemer")) {
      const p = w.pigP, basic = this.g.has("thomas_process");
      body += `<div class="soil"><span data-tip="text:Nearly all the phosphorus in iron ore goes into the pig iron. Above ${COLD_SHORT_P}% the steel is cold short: brittle in the cold.">pig iron ${p.toFixed(2)}% P</span><span class="${!basic && p > COLD_SHORT_P ? "short" : ""}">${p <= COLD_SHORT_P ? "low phosphorus: sound acid steel" : basic ? `Thomas steel takes it into the slag: ${num(thomasMeal(p) * 1000)} kg of Thomas meal a tonne of pig; acid Bessemer steel only ${Math.round(acidYield(p) * 100)}% sound` : `acid steel: only ${Math.round(acidYield(p) * 100)}% sound`}</span></div>`;
    }
    // v0.105: the fuel cycle in numbers
    if (b.kind === "enrichmentplant") { const cent = this.g.has("gas_centrifuge"), kwh = cent ? SWU_KWH.centrifuge : SWU_KWH.diffusion; body += `<div class="soil"><span data-tip="text:SWU = P·V(xp) + T·V(xt) − F·V(xf), with V(x) = (2x − 1)·ln(x/(1 − x))">${swuPerKg().toFixed(1)} SWU a kilo of 4% fuel</span><span>${feedPerKg().toFixed(1)} kg natural uranium in, tails at 0.25%</span><span>${cent ? "centrifuges" : "gaseous diffusion"}: ${num(kwh)} kWh a SWU, ${num(kwh * swuPerKg())} kWh a kilo</span></div>`; }
    if (b.kind === "fissionplant") { const kg = this.g.s.r.fuelrods, days = kg * KWH_PER_KG / (PLANT_KW * 24); body += `<div class="soil"><span data-tip="text:45 thermal megawatt-days a kilo, a third of it as electricity">${num(KWH_PER_KG)} kWh a kilo of fuel</span><span>${num(kg)} kg of fuel rods: ${days >= 1 ? `${num(days)} days at full power` : "nearly out"}</span><span data-tip="text:${esc(MATERIAL.spentfuel.facts)}">${num(this.g.s.r.spentfuel)} kg spent fuel in the pool</span></div>`; }
    const stack = w.stacks.get(b.uid);
    if (stack && (stack.smoke > 0.01 || stack.so2 > 0.01)) {
      const h0 = STACK_H[b.kind] ?? 12, h = this.g.has("tall_chimneys") && h0 > 5 ? Math.max(h0, TALL_STACK_M) : h0;
      body += `<div class="soil"><span data-tip="text:Soot from the coal's volatile matter, sulfur dioxide from its sulfur. It drifts downwind in a widening plume; a taller chimney puts it down farther away and thinner.">chimney ${h} m</span><span>smoke ${(stack.smoke * 1.44).toFixed(1)} kg/day</span><span>SO₂ ${(stack.so2 * 1.44).toFixed(1)} kg/day</span><span>wind toward the ${compass(w.windDir)}</span></div>`;
    }
    const canPaste = this.clipboard && this.clipboard.startsWith(b.kind + ":");
    box.innerHTML = `<div class="row-between"><span class="sub">${def.description}${facts ? ` ${facts}.` : ""}</span><button type="button" data-close="1" class="icon" aria-label="Close">✕</button></div>${body}
      <div class="row-gap bacts">${cap && jobs.length ? `<button type="button" data-bact="copy" data-tip="text:Copy how many people work here (${pretty(keyFor("copy"))})">Copy staffing</button><button type="button" data-bact="paste" ${canPaste ? "" : "disabled"} data-tip="text:Fill this building the same way (${pretty(keyFor("paste"))})">Paste</button>` : ""}${cap && jobs.length && w.buildings.filter((x) => x.kind === b.kind).length > 1 ? `<button type="button" data-bact="fillall" data-tip="text:Put free people into every ${def.name.toLowerCase()} until they're full">Fill every ${def.name.toLowerCase()}</button>` : ""}<span class="grow"></span><a data-cx="bld:${b.kind}" class="cx-link">Encyclopedia</a>${def.max !== 0 ? `<button type="button" class="danger" data-bact="demolish" data-tip="text:Take it down and get half the materials back (${pretty(keyFor("demolish"))}). Undo gives everything back.">Demolish</button>` : ""}</div>`;
  }

  /** restart #8: What now. One big goal from the quest line, with exact numbers and a bar, and up to two small
   *  ones: what needs seeing to right now (the fire, the night's wood, someone stiff, a building going up). */
  private emptyGoals(out: { icon: string; text: string; sub?: string; act?: string; pct?: number; big?: boolean }[]) {
    const g = this.g, ctx = this.c.questCtx();
    const id = MAIN_LINE.find((q) => !isDone(g, q));
    if (id) {
      const d = QUEST[id], v = Math.min(d.goal, d.measure(ctx)), step = MAIN_LINE.indexOf(id) + 1;
      out.push({ big: true, icon: "📜", text: d.title, sub: `${d.task}${d.goal > 1 ? ` · ${num(Math.floor(v))} of ${num(d.goal)}` : ""} · +${d.xp} XP · step ${step} of ${MAIN_LINE.length}. ${d.desc.split(/(?<=\.) /)[0]}`, act: `qa:${id}`, pct: progress(ctx, d) });
    } else {
      const left = QUESTS.filter((q) => q.side && !isDone(g, q.id)).length;
      out.push({ big: true, icon: "🏕️", text: "The first hour is done", sub: left ? `${left} side quest${left === 1 ? "" : "s"} left in the chapter. Click to open the quest book.` : "Every quest in the chapter is done. The next chapter comes with a later update.", act: "quest:h:hut" });
    }
    const small = this.fireGoals().filter((x) => !/^Gather sticks and stones|^Gather for a campfire|^Make a campfire/.test(x.text) && !(x.text === "The campfire is burning" && this.w.fireHours > 1.5));
    const idea = nextIdea(g);
    if (idea && small.length < 2) small.push({ icon: idea.icon, text: `Next idea: ${idea.name}`, sub: `${idea.how}${idea.goal > 1 ? ` (${num(Math.floor(Math.min(idea.goal, idea.measure(g))))} of ${num(idea.goal)})` : ""}. Click for the tech tree.`, act: "ideas:", pct: ideaProgress(g, idea) });
    for (const x of small.slice(0, 2)) out.push(x);
  }
  /** restart #8: clicking a quest in What now does the obvious thing */
  private questAct(id: string) {
    const d = QUEST[id], w = this.w, act = d?.act ?? "";
    const [k, a] = act.split(":");
    const near = (types: string[], minTiles = 0) => {
      const c = w.camp; let best: { x: number; y: number } | undefined, bd = Infinity;
      for (const n of w.nodes) { if (!types.includes(n.type) || !w.canHarvest(n) || !w.isSeen(n.x, n.y)) continue; const dd = Math.hypot(n.x - c.x, n.y - c.y); if (dd >= minTiles && dd < bd) { bd = dd; best = n; } }
      return best;
    };
    const look = (p?: { x: number; y: number }) => { if (!p) return false; this.act.lookAt(p.x + 0.5, p.y + 0.5); this.r.flashTile(p.x, p.y); return true; };
    if (k === "node") { if (!look(near([a]))) this.act.quest(id); return; }
    if (k === "far") { if (!look(near(["deadwood", "rock", "litter"], 50))) this.act.quest(id); return; }
    if (k === "build") {
      if (w.canBuild(a)) { this.act.place(a); return; }
      const cost = w.buildCost(a) as Record<string, number>, r = this.g.s.r as Record<string, number>;
      const short = Object.keys(cost).find((x) => (r[x] ?? 0) < cost[x]);
      if (short && look(near([short === "sticks" ? "deadwood" : short === "stones" ? "rock" : "litter"]))) return;
      this.act.quest(id); return;
    }
    if (k === "fire") {
      const b = w.fireSpot;
      if (b) { look(b); return; }
      if (w.canBuild("campfire")) { this.act.place("campfire"); return; }
      if (!this.g.has("r_fire")) { look(near(["deadwood"])); return; }
      look(near([(this.g.s.r.stones ?? 0) < FIRE_COST.stones ? "rock" : "deadwood"])); return;
    }
    this.act.quest(id);
  }

  /** restart #6: what the goals panel says about the pile and the campfire */
  private fireGoals(): { icon: string; text: string; sub?: string; act?: string; pct?: number }[] {
    const w = this.w, g = this.g, r = g.s.r, f = w.fire, out: { icon: string; text: string; sub?: string; act?: string; pct?: number }[] = [];
    const sticks = Math.floor(r.sticks), stones = Math.floor(r.stones);
    const hrs = (h: number) => (h >= 1.5 ? `about ${Math.round(h)} hours` : h >= 0.75 ? "about an hour" : "under an hour");
    if (!f) {
      if (sticks + stones < 1) out.push({ icon: "🪵", text: "Gather sticks and stones", sub: "Click fallen branches or loose stones on the map. Your person walks there and carries one load home." });
      else if (g.canAfford(FIRE_COST)) out.push({ icon: "🔥", text: "Make a campfire", sub: `Click here, then a spot by the pile. It takes ${FIRE_COST.stones} stones and ${FIRE_COST.sticks} sticks (you have ${stones} and ${sticks}).`, act: "build:campfire" });
      else out.push({ icon: "🔥", text: "Gather for a campfire", sub: `${Math.min(sticks, FIRE_COST.sticks)} of ${FIRE_COST.sticks} sticks and ${Math.min(stones, FIRE_COST.stones)} of ${FIRE_COST.stones} stones by the pile.`, pct: (Math.min(1, r.sticks / FIRE_COST.sticks) + Math.min(1, r.stones / FIRE_COST.stones)) / 2 });
      return out;
    }
    const tending = (c: string) => w.units.find((u) => u.chore === c);
    if (f.stage === "lay") { const u = tending("lay"); out.push({ icon: "🪨", text: "Laying the campfire", sub: u ? `${u.name} is setting the ring of stones and stacking kindling.` : "The next free person will lay it.", pct: f.work / LAY_MIN }); }
    else if (f.stage === "cold" && !f.litAt) { const u = tending("light"); out.push({ icon: "🔥", text: "Drilling for fire", sub: u ? `${u.name} is spinning the hand drill${f.tries ? ` (try ${f.tries + 1})` : ""}. Rain, snow and wind make it harder.` : "The next free person will try the hand drill.", pct: f.need ? f.work / f.need : 0 }); }
    else if (f.stage === "lit") out.push({ icon: "🔥", text: "The campfire is burning", sub: `${hrs(w.fireHours)} of wood on it${w.fireRate < BURN_KGH ? " (banked low for the day)" : ""} · ${sticks} sticks in the pile. People can gather inside its light after dark.` });
    else if (f.stage === "embers") out.push({ icon: "🔥", text: "The campfire is down to embers", sub: sticks ? "The next free person will put sticks on and blow it back to life." : "Bring sticks before the embers go cold, or it needs the drill again." });
    else { const u = tending("light"); out.push({ icon: "🔥", text: "The campfire is out", sub: u ? `${u.name} is trying the hand drill.` : sticks < KINDLING ? `It needs ${KINDLING} sticks of kindling and the drill.` : "Someone will drill for fire again towards evening." }); }
    // the night ahead
    if (f.stage !== "lay" && w.env && w.env.timeOfDay > 0.5 && !w.night) {
      const need = Math.max(0, Math.ceil(((24 - w.env.timeOfDay * 24 + Math.max(5, w.env.sunrise * 24)) * BURN_KGH - f.kg) / STICK_KG));
      if (sticks < need) out.push({ icon: "🌙", text: "Not enough sticks for the night", sub: `The fire needs about ${need} sticks to burn till morning; the pile has ${sticks}.`, pct: sticks / need });
    }
    // restart #7: shelter
    if (f.litAt != null) for (const x of this.shelterGoals()) out.push(x);
    const stiff = w.units.filter((u) => (u.stiff ?? 0) > 0.1);
    if (stiff.length) { const worst = Math.max(...stiff.map((u) => u.stiff ?? 0)); out.push({ icon: "🥶", text: `${stiff.length === 1 ? `${stiff[0].name} is` : `${stiff.length} people are`} stiff from a cold night`, sub: `Up to ${Math.round(STIFF_SLOW * worst * 100)}% slower until it wears off. Sleeping by a burning fire prevents it, and a few minutes by one cures it.` }); }
    return out;
  }

  /** restart #7: lean-tos first, then the hut from 3 people */
  private shelterGoals(): { icon: string; text: string; sub?: string; act?: string; pct?: number }[] {
    const w = this.w, g = this.g, r = g.s.r, out: { icon: string; text: string; sub?: string; act?: string; pct?: number }[] = [];
    for (const b of w.sites) { const sh = SHELTER[b.kind], n = w.units.filter((o) => o.site === b.uid && o.state === "chore").length; out.push({ icon: "🛖", text: `Building a ${BUILDING[b.kind].name.toLowerCase()}`, sub: n ? `${n} ${n === 1 ? "person" : "people"} at work · ${b.work! >= 60 ? `about ${Math.round(b.work! / 60)} hours` : `${Math.round(b.work!)} minutes`} left. More hands build it faster.` : "Waiting for someone free to come and build.", pct: 1 - b.work! / sh.min }); }
    if (w.sites.length) return out;
    const roofs = w.roofs, pop = g.population;
    if (roofs >= pop) return out;
    const kind = pop >= (SHELTER.hut.people ?? 3) && w.buildings.some((b) => b.kind === "leanto") ? "hut" : "leanto", sh = SHELTER[kind], name = BUILDING[kind].name.toLowerCase();
    const have = (k: "sticks" | "stones" | "leaves") => Math.floor(r[k] ?? 0), need = Object.entries(sh.cost) as ["sticks" | "stones" | "leaves", number][];
    const why = roofs ? `${pop - roofs} of ${pop} people sleep out in the open.` : "Everyone sleeps out in the open: rain and frost leave them stiff and tired.";
    if (g.canAfford(sh.cost)) out.push({ icon: "🛖", text: `Build a ${name}`, sub: `${why} Click here, then a spot near the fire. Sleeps ${sh.sleeps}.`, act: `build:${kind}` });
    else out.push({ icon: "🍂", text: `Gather for a ${name}`, sub: `${need.map(([k, v]) => `${Math.min(have(k), v)} of ${v} ${k}`).join(", ")}. ${kind === "leanto" ? "Leaves lie thick under the trees." : why}`, pct: need.reduce((a, [k, v]) => a + Math.min(1, (r[k] ?? 0) / v), 0) / need.length });
    return out;
  }

  renderInfo() {
    const w = this.w, h = this.r.hoverTile;
    let html = "";
    if (h) {
      const n = w.nodeSeenAt(h.x, h.y);
      const b = w.buildingAt(h.x, h.y);
      const u = w.unitAt(h.x + 0.5, h.y + 0.5);
      if (u) html = `<b>${u.name}</b> · ${u.job ? JOB[u.job].name : "free"} · ${doing(u)}${(u.wet ?? 0) > 0.6 ? " · soaked through" : (u.wet ?? 0) > 0.2 ? " · damp" : ""}${(u.smog ?? 0) > SMOG.whoSmoke ? ` · breathing ${num(u.smog!)} µg/m³ of smoke` : ""}`;
      else if (b && EMPTY && SHELTER[b.kind]) {
        const sh = SHELTER[b.kind], name = BUILDING[b.kind].name, who = w.units.filter((o) => o.site === b.uid && o.state === "chore").length;
        if ((b.work ?? 0) > 0) html = `<b>${name}</b> · being built · ${Math.round(100 * (1 - b.work! / sh.min))}% · ${b.work! >= 60 ? `about ${Math.round(b.work! / 60)} h` : `${Math.round(b.work!)} min`} of work left${who ? ` · ${who} building` : " · waiting for someone free"}`;
        else { const n = w.units.filter((o) => w.roofOf(o) === b).length; html = `<b>${name}</b> · sleeps ${sh.sleeps} (${n} here) · about ${sh.warm} °C warmer and dry at night`; }
      }
      else if (b && EMPTY && b.kind === "campfire" && w.fire?.uid === b.uid) {
        const f = w.fire, st = { lay: "waiting to be laid", cold: f.litAt ? "out (cold)" : "laid, waiting for fire", lit: w.fireRate < BURN_KGH ? "banked low for the day" : "burning", embers: "embers" }[f.stage];
        html = `<b>Campfire</b> · ${st}${f.stage === "lit" ? ` · ${f.kg.toFixed(1)} kg of wood, ${w.fireHours >= 1 ? `${Math.round(w.fireHours)} h` : `${Math.round(w.fireHours * 60)} min`} left at ${w.fireRate} kg an hour` : f.stage === "embers" ? ` · ${Math.round(f.ember * 60)} min before they go cold` : ""}${f.litAt ? ` · ${Math.round(f.burnt)} sticks burnt so far` : ""}`;
      }
      else if (n && EMPTY) {
        // 2026-12-07 restart: trees, bushes and stones are scenery until gathering comes back
        const wd = n.type === "tree" && w.surface === "earth" ? w.woodOf(n) : undefined;
        const SCENERY: Record<string, string> = { tree: "A tree", deadwood: "Fallen branches", berry: "A bush", grass: "Tall grass", rock: "Loose stones", litter: "Leaf litter" };
        const left = n.type === "deadwood" ? ` · about ${Math.floor(n.amount)} sticks` : n.type === "litter" ? ` · about ${Math.floor(n.amount)} leaves` : n.type === "rock" ? ` · ${Math.floor(n.amount)} stone${Math.floor(n.amount) === 1 ? "" : "s"}` : "";
        html = `<b>${wd ? `${esc(wd.name.replace("scots", "Scots"))} tree` : SCENERY[n.type] ?? NODE_KIND[n.type].name}</b>${n.type === "rock" && w.surface === "earth" ? ` · ${w.rockAt(n.x, n.y).name.toLowerCase()}` : ""}${left}`;
      } else if (n) {
        const k = NODE_KIND[n.type];
        const need = !w.game.has(k.requires) ? ` · needs ${k.requires!.replace(/_/g, " ")}` : "";
        const ore = n.grade != null ? ` · ${MINERAL[w.mineralNow(n)!]?.name.toLowerCase() ?? ""}, ${oreGradeText(w.game.has("fire_assay"), n.type, w.gradeNow(n))}${n.amount < n.max * 0.6 ? " (primary ore, leaner)" : ""}${n.type === "ore" && w.game.has("fire_assay") ? `, ${w.oreP(n).toFixed(2)}% P${w.oreP(n) > 0.3 ? " (phosphoric)" : ""}` : ""}` : "";
        const coal = n.type === "coal" ? ((mj) => ` · ${rankOf(mj).name.toLowerCase()}, ${mj.toFixed(0)} MJ/kg${cokeQuality(mj) >= 0.9 ? ", cokes well" : cokeQuality(mj) < 0.3 ? ", will not coke" : ", weak coke"} · in ${w.rockAt(n.x, n.y).name.toLowerCase()}`)(w.coalMJ(n)) : "";
        const wd = n.type === "tree" && w.surface === "earth" ? w.woodOf(n) : undefined;
        const oil = n.type === "oil" && w.surface === "earth" ? ` · ${Math.round(w.oilRecovered(n) * 100)}% recovered, flowing at ${Math.round(w.oilFlow(n) * 100)}%${w.oilFlow(n) <= 0 ? ` (all the oil ${w.game.has("beam_pumps") ? "pumps" : "the rock's pressure"} can bring up${w.game.has("waterflooding") ? "" : w.game.has("beam_pumps") ? "; waterflooding gets more" : "; beam pumps get more"})` : ""}` : "";
        const wood = wd ? ` · <span data-tip="text:${esc(wd.latin)}. ${esc(wd.note)}">${esc(wd.name.toLowerCase().replace("scots", "Scots"))}</span>, ${wd.density} kg/m³, ${wd.janka >= 6000 ? "very hard" : wd.janka >= 4000 ? "hard" : "soft"} (${Math.round(w.chopOf(n) * 100)}% of the kilos an hour of the forest around), ${["", "very durable", "durable", "fairly durable", "rots soon", "rots fast"][wd.durability]}` : "";
        const kn = n.type === "rock" && w.surface === "earth" ? KNAP[w.rockAt(n.x, n.y).id] : undefined;
        const rock = w.surface === "earth" && (n.type === "rock" || ore) ? ` · in ${w.rockAt(n.x, n.y).name.toLowerCase()}${kn ? ` · ${kn.stone}, ${knapName(kn.q)} for tools` : ""}` : "";
        const sy = w.seasonYield(n.type), SEASON_NOTE: Record<string, string> = { berry: "best late in summer, bare in winter", game: "fattest in autumn", fish: "fish run in spring and autumn" };
        const season = sy !== 1 ? ` · <span style="color:${sy >= 1 ? "#9fd47a" : "#e2a05c"}">${Math.round(sy * 100)}% this season</span> (${SEASON_NOTE[n.type]})` : "";
        const nt = n.type === "nut" ? nutsOf(w.game.s.loc) : undefined;
        const fl = n.type === "berry" && w.surface === "earth" ? floraOf(w.game.s.loc) : nt ? { name: nt.name, note: `${nt.note} · ${w.nutsRipe ? `<span style="color:#9fd47a">ripe: gather them in before winter</span>` : `<span style="color:#e2a05c">nothing to gather until autumn</span>`}` } : undefined;
        html = `<b>${fl ? fl.name : k.name}</b>${fl ? ` · ${fl.note}` : ""}${ore}${coal}${wood}${oil}: ${Math.floor(n.amount)} ${lower(k.gives)} left${rock}${season}${need}`;
      } else if (b) {
        const def = BUILDING[b.kind];
        const inside = w.units.filter((x) => x.building === b.uid && x.state === "station").length;
        const fd = b.kind === "farm" && w.surface === "earth" ? w.fieldOf(b) : undefined;
        const crop = fd?.crop ? CROP[fd.crop] : undefined;
        const fieldTxt = fd ? ` · ${fd.stage === "fallow" ? "fallow" : fd.stage === "ripe" ? `${crop!.name.toLowerCase()}, ripe` : `${crop!.name.toLowerCase()}, ${Math.round((fd.gdd / crop!.gdd) * 100)}% grown`}` : "";
        if (b.kind === "well") html = `<b>Well</b> · water for ${w.wellServes(b)} people · ${aquiferOf(w.rockAt(b.x, b.y)).depth} m down`;
        else html = `<b>${def.name}</b>${fieldTxt}${def.capacity && def.capacity < 99 ? ` · ${inside}/${def.capacity} working` : ""}`;
      } else if (this.r.lens && this.r.lens !== "rock" && w.surface === "earth" && h.x >= 0 && h.y >= 0 && h.x < w.w && h.y < w.h) {
        const L = this.r.lens, rk = w.rockAt(h.x, h.y);
        if (L === "air") { const v = w.airAt(h.x, h.y); html = `<b>Air</b> · ${num(v)} µg/m³ of smoke and SO₂ · ${airWord(v, 0)}`; }
        else if (L === "water") { const aq = aquiferOf(rk), near = w.distToWater(h.x, h.y) <= 2; html = `<b>Ground water</b> · ${near ? "2 m down by the water" : `${aq.depth} m down in ${esc(rk.name.toLowerCase())}`} · ${num(aq.yield)} L a day to a well`; }
        else if (L === "ground") { const kp = w.bearingAt(h.x, h.y); html = `<b>Foundations</b> · ${num(kp)} kPa · ${esc(rk.name.toLowerCase())}${w.distToWater(h.x, h.y) <= 2 ? ", waterlogged by the river" : ""}`; }
        else html = `<b>Woods</b> · hover a tree to see its wood`;
      } else if (!this.r.geology && w.surface === "earth" && h.x >= 0 && h.y >= 0 && h.x < w.w && h.y < w.h && w.roads[h.y * w.w + h.x]) {
        const rd = w.roadAt(h.x, h.y);
        const lamp = lampFor(this.g.has), lampHere = lamp && w.lampTiles().includes(h.y * w.w + h.x);
        html = `<b>${rd.name}</b> · ${Math.round(w.groundSpeed(h.x, h.y) * 100)}% walking speed${rd.mud && w.mud > 0.1 ? " (muddy)" : ""}${lampHere ? ` · <span data-tip="text:${esc(lamp!.note)}">${lamp!.name.toLowerCase()}, ${num(lamp!.lumens)} lm${lamp!.gasKgH ? `, ${lamp!.gasKgH} kg of gas an hour` : ""}${w.lampsLit ? ", lit" : ""}</span>` : ""}`;
      } else if (this.r.geology && w.surface === "earth" && h.x >= 0 && h.y >= 0 && h.x < w.w && h.y < w.h) {
        const rk = w.rockAt(h.x, h.y);
        const searched = w.surveyed.has(w.cellOf(h.x, h.y));
        html = `<b>${rk.name}</b> · ${KIND_NAME[rk.kind].toLowerCase()} · ${searched ? "searched by a prospector" : "not searched yet"}`;
      }
    }
    const el = $("hoverinfo");
    if (el.innerHTML !== html) { el.innerHTML = html; el.classList.toggle("on", !!html); }
  }

  /** Everyone is dead. The save stays as it is; you can only load an older one or start again. */
  showGameOver(load: () => void, fresh: () => void) {
    const s = this.g.s, o = s.over!;
    const loc = locationOf(s.loc);
    const when = moment({ t: o.t, seed: this.c.earth.seed, loc: s.loc });
    const days = Math.floor(o.t / 1440);
    const causes: Record<string, number> = {};
    for (const d of s.deaths) causes[d.cause] = (causes[d.cause] ?? 0) + 1;
    $("overlaybox").innerHTML = `<div class="gameover"><div class="go-kicker">The colony is gone</div><h2>${esc(loc.name)}, ${when.dayOfMonth} ${MONTHS[when.month]}, year ${o.year}</h2>
      <p>The last of your people died of ${esc(o.cause)}. The colony lasted ${days.toLocaleString("en-US")} ${days === 1 ? "day" : "days"}.</p>
      <div class="go-stats"><div><b>${s.level}</b><span>people ever</span></div><div><b>${Object.keys(s.techs).length}</b><span>technologies</span></div><div><b>${Object.keys(s.known).filter((k) => k.startsWith("min:")).length}</b><span>minerals identified</span></div><div><b>${Object.values(s.flown).reduce((a, b) => a + b, 0)}</b><span>missions flown</span></div></div>
      <h4>Remembered</h4><ul class="go-dead">${s.deaths.slice(0, 12).map((d) => `<li><b>${esc(d.name)}</b> <span>${esc(d.cause)}, day ${Math.floor(d.t / 1440) + 1}</span></li>`).join("")}</ul>
      <p class="hint">${Object.entries(causes).map(([c, n]) => `${n} from ${esc(c)}`).join(" · ")}</p>
      <div class="row-gap"><button type="button" class="primary" id="go-load">Load a save</button><button type="button" id="go-new">New game</button></div></div>`;
    $("overlay").hidden = false;
    $("go-load").onclick = () => { $("overlay").hidden = true; load(); };
    $("go-new").onclick = () => { $("overlay").hidden = true; fresh(); };
  }

  showWin() {
    const s = this.g.s;
    $("overlaybox").innerHTML = `<h2>Year ${fmtYear(s.year)}: Mars</h2>
      <p>The colony ship touches down on Mars. Behind them, Earth is at ${s.health.toFixed(0)}% health and ${this.c.moonPeople} people keep the Moon base running.</p>
      <p>It started with one person picking up sticks. You reached level ${s.level}, discovered ${Object.keys(s.techs).length} technologies and flew ${Object.values(s.flown).reduce((a, b) => a + b, 0)} missions in ${Math.round(s.t / 1440)} game days.</p>
      <p>This is where the game ends for now. Mars bases, the outer moons and other stars come in later updates.</p>
      <button type="button" class="primary" id="keep">Keep playing</button>`;
    $("overlay").hidden = false;
    $("keep").onclick = () => { $("overlay").hidden = true; };
  }
}

/** v0.127: one line per warning. A warning keeps its line while its numbers change (keyed on the words before
 *  the first colon or number), new ones slide in, and ones that have cleared fade out. */
function syncWarnings(box: HTMLElement, lines: string[]) {
  const keyOf = (t: string) => t.split(/[:\d]/)[0].trim().slice(0, 40);
  const old = new Map<string, HTMLElement>();
  for (const el of Array.from(box.children) as HTMLElement[]) if (!el.classList.contains("warn-out")) old.set(el.dataset.k ?? "", el);
  const keep = new Set<string>();
  let prev: Element | null = null;
  for (const t of lines) {
    let k = keyOf(t);
    while (keep.has(k)) k += "+";
    keep.add(k);
    let el = old.get(k);
    if (!el) { el = document.createElement("div"); el.className = "warn-line warn-in"; el.dataset.k = k; el.addEventListener("animationend", () => el!.classList.remove("warn-in"), { once: true }); }
    if (el.textContent !== t) el.textContent = t;
    const at: Element | null = prev ? prev.nextElementSibling : box.firstElementChild;
    if (at !== el) box.insertBefore(el, at);
    prev = el;
  }
  for (const [k, el] of old) if (!keep.has(k)) { el.classList.add("warn-out"); setTimeout(() => el.remove(), 260); }
}

// v0.214: the hotbar shows each building as its own little sprite, like the concept's icon tiles
const hotIcons = new Map<string, string>();
function hotIcon(id: string) { let u = hotIcons.get(id); if (!u) { try { u = iconFor(`build:${id}`).toDataURL(); } catch { u = ""; } hotIcons.set(id, u); } return u; }
