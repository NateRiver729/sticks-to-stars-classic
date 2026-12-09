import { CLASSIC, EMPTY } from "./core/mode";
import { loadEarth } from "./world/earth";
import { isBrowserChord, blocksContextMenu } from "./core/webguard";
import { DISEASE } from "./science/disease";
import { herdOf } from "./data/fauna";
import "./style.css";
import "./ui.css";
import { ROCKS, KIND_NAME } from "./science/rocks";
import { BUILDING, BUILDINGS } from "./data/buildings";
import { MISSION, MISSIONS } from "./data/missions";
import { ERAS, RESOURCES } from "./data/resources";
import { TECHS } from "./data/techs";
import { BODIES } from "./data/bodies";
import type { ResourceId } from "./data/types";
import { Game, freshState, migrate, type GameState } from "./game/game";
import { DURABILITY_COLOR, LENSES, Renderer, type Lens } from "./render/renderer";
import { compass } from "./science/air";
import { woodsOf } from "./data/woods";
import { Tile } from "./world/map";
import type { Soundscape } from "./audio/audio";
import { T } from "./render/sprites";
import { Hud, type QueueItem } from "./ui/hud";
import { MissionsView } from "./ui/missions";
import { SolarView } from "./ui/solar";
const MINERAL_NAME = (id: string) => (MINERAL[id]?.name ?? id).toLowerCase();
import { skyMapOpen } from "./game/sky";
import { TechTree } from "./ui/techtree";
import { IdeaTree } from "./ui/ideatree";
import { soundRegion } from "./audio/regions";
import { SHELTER } from "./world/shelter";
import { QuestTree } from "./ui/questtree";
import { Notifier, type Category } from "./ui/notify";
import { Palette, type PaletteItem } from "./ui/palette";
import { Tooltips } from "./ui/tooltip";
import { Screens } from "./ui/screens";
import { tip as codexTip, ENTRIES, KIND_LABEL } from "./ui/codex";
import { ContextMenu, type MenuItem } from "./ui/context";
import { installRipples, fadeView, celebrate } from "./ui/fx";
import { NODE_KIND } from "./data/nodes";
import { Colony, type ColonySave } from "./world/colony";
import { JOB, type PlacedBuilding, type Unit, type World } from "./world/world";
import { sfx, ui as uiSound, unlockAudio, setCaptionHandler, setMusicContext, stinger, setAmbience, applyVolumes } from "./audio/audio";
import type { Situation } from "./audio/tracks";
import { History } from "./core/undo";
import { SaveStore, type SaveInfo } from "./core/saves";
import { MirroredStorage, restoreFromFiles } from "./core/filesaves";
import { migratePayload, NewerSaveError, SCHEMA } from "./core/migrate";
import { installErrorHandlers, errorLog, record } from "./core/errors";
import { checkForUpdate, canAutoUpdate, type UpdateInfo } from "./core/updates";
import { savesFolder } from "./core/filesaves";
import pkg from "../package.json";
import { bestClock, readClock } from "./science/clocks";
import { windChill } from "./science/exposure";
import { seasonNote } from "./ui/seasonnote";
import { clockText, dateText, snowCover, locationOf, WEATHER_NAME, MONTHS, DAY, type Moment } from "./core/calendar";
import { MINERAL } from "./science/minerals";
import { moonlight } from "./science/sky";
import { tempText } from "./science/measure";
import { settings, onSettings, set, status } from "./core/settings";
import { actionFor, chordOf, keyFor, pretty } from "./core/keys";
import { duration, esc, num } from "./core/format";

const canvas = document.getElementById("world") as HTMLCanvasElement;
const $ = (id: string) => document.getElementById(id)!;
type View = "earth" | "moon" | "space" | "missions" | "tech" | "quests";
type Bookmark = { x: number; y: number; zoom: number } | null;

interface Payload { schema?: number; game: GameState; colony: ColonySave; cal?: number; queue?: QueueItem[]; bookmarks?: Record<string, Bookmark[]>; playtime?: number; cams?: Record<string, { x: number; y: number; zoom: number }>; view?: string }

// ---------- shared pieces that live for the whole session ----------
const saves = new SaveStore(new MirroredStorage(localStorage));
/** Read a save and upgrade it to this version. Null (with a notice) if it can't be used. */
function readSave(id: string): Payload | null {
  try { const raw = saves.read<Payload>(id); if (!raw?.game || !raw.colony) return null; return migratePayload<Payload>(raw); }
  catch (e) { notes.push("warning", e instanceof NewerSaveError ? e.message : "That save couldn't be read.", started ? when() : ""); return null; }
}
const history = new History(200);
const notes = new Notifier($("toasts"));
const tips = new Tooltips(document.body);

let game!: Game, colony!: Colony, renderer!: Renderer, hud!: Hud, solar!: SolarView, missions!: MissionsView, tree!: TechTree | IdeaTree, qtree!: QuestTree;
let view: View = "earth";
let speed = 1, lastSpeed = 1;
let playtime = 0;
let bookmarks: Record<string, Bookmark[]> = { earth: [null, null, null, null], moon: [null, null, null, null] };
let env: Moment;
let started = false;

function infoOf(p: Payload): SaveInfo {
  const g = new Game(migrate(p.game));
  return { playtime: p.playtime ?? p.game.t ?? 0, year: Math.floor(g.s.year), era: ERAS[g.era].name, people: g.population, techs: Object.keys(g.s.techs).length, level: g.s.level, classic: !!p.game.classic || undefined, place: locationOf(g.s.loc).name, day: Math.floor((g.s.t ?? 0) / DAY) + 1 };
}
// bring a v0.04 colony into the new save slots once
saves.importLegacy((d) => { const p = d as Payload; return p?.game && p?.colony ? infoOf(p) : null; });

function payload(): Payload {
  return { schema: SCHEMA, game: game.s, colony: colony.serialize(), cal: game.s.t, queue: hud.queue, bookmarks, playtime, cams: renderer.camsOut(), view };
}
function info(): SaveInfo { return { ...infoOf(payload()), thumb: view === "earth" || view === "moon" ? renderer.thumbnail() : undefined }; }

function start(saved: Payload | null, loc?: string) {
  const fresh = freshState();
  if (loc) fresh.loc = loc;
  game = new Game(saved?.game ? migrate(saved.game) : fresh);
  colony = new Colony(game, saved?.colony.earth.seed ?? Math.floor(Math.random() * 1e9), saved?.colony);
  playtime = saved?.playtime ?? game.s.t ?? 0;
  bookmarks = saved?.bookmarks ?? { earth: [null, null, null, null], moon: [null, null, null, null] };
  history.clear();
  if (!renderer) renderer = new Renderer(canvas, colony.earth);
  else { renderer = new Renderer(canvas, colony.earth); }
  if (!hud) hud = new Hud(colony, renderer, actions, notes);
  else rebindHud();
  hud.queue = (saved?.queue ?? []).filter((q) => BUILDING[q.kind]);
  hud.warpLog = warpLog;
  warpLog.length = 0;
  solar = new SolarView($("solar") as HTMLCanvasElement, $("solarpanel"), colony);
  solar.onVisit = (s) => setView(s);
  solar.onOpenMission = () => setView("missions");
  solar.onDesign = (id) => { missions.openBuilder(id); setView("missions"); };
  missions = new MissionsView($("flightcam") as HTMLCanvasElement, colony);
  $("view-tech").innerHTML = "";
  tree = EMPTY ? new IdeaTree($("view-tech"), game, () => colony) : new TechTree($("view-tech"), game, () => colony); // restart #10: ideas that come by doing
  tree.onQuest = (id) => { setView("quests"); qtree.show(id); };
  $("view-quests").innerHTML = "";
  qtree = new QuestTree($("view-quests"), () => colony);
  game.onStructureChange = () => hud.rebuild();
  game.onLog = onLog;
  colony.onWin = () => hud.showWin();
  colony.onGameOver = () => gameOver();
  game.onLearn = (k) => { if (k.startsWith("min:")) { sfx("research"); event("sample", `identified ${MINERAL[k.slice(4)]?.name ?? "a sample"}`); } };
  wireSurvival(colony.earth);
  if (colony.moon) wireSurvival(colony.moon);
  // restart #9/#10: ideas that come from doing, and the first chapter's quests
  colony.onIdea = (i) => { sfx("research"); stinger("discovery"); celebrate(`New idea: ${i.name}`, i.brief, "gold"); };
  colony.onQuest = (q) => { sfx("coin"); notes.push("discovery", `Quest done: ${q.title} · +${q.xp ?? 0} XP`, when(), { view: "quests" }, false); if (q.id === "h:hut") celebrate("The first hour", "A fire, a roof for four, and the camp is home", "gold"); };
  colony.onMission = (msg) => {
    const done = msg.endsWith("complete");
    notes.push("missions", msg, when(), { view: "missions" });
    if (done) { missions.done.push({ name: msg.replace(/ complete$/, ""), text: "arrived" }); event("arrival"); stinger("arrive"); }
  };
  heard = { level: 0, techs: 0, builds: 0, launched: 0, flown: 0, era: game.era, idle: 0, failed: game.s.failed ?? 0, quakes: game.s.quakes ?? 0, strikes: game.s.strikes ?? 0 };
  started = true; savedDay = -1;
  renderer.camIn(colony.earth, saved?.cams?.earth);
  if (colony.moon) renderer.camIn(colony.moon, saved?.cams?.moon);
  view = "earth";
  setView(saved?.view === "moon" && colony.moon ? "moon" : "earth");
  renderer.resize();
  if (game.s.over) setTimeout(() => { setSpeed(0); hud.showGameOver(() => screens.show("saves"), () => screens.show("newgame")); }, 50);
}

/** The HUD object outlives games; point it at the new colony. */
function rebindHud() {
  const h = hud as unknown as { c: Colony; r: Renderer };
  h.c = colony; h.r = renderer;
  hud.building = null;
  hud.rebuild();
}

/** Sounds, notices and fast-time stops for life and death on a surface. */
function wireSurvival(w: World) {
  const before = w.onDeath;
  w.onDeath = (u, cause) => { before(u, cause); sfx("alarm"); notes.push("people", `${u.name} died of ${cause}.`, when(), { surface: w.surface, x: u.x, y: u.y }); event("death", `${u.name} died`); };
  w.onSick = (u) => { const d = DISEASE[u.disease ?? "dysentery"]; notes.push("people", `${u.name} has ${d.name.toLowerCase()}${d.route === "water" ? " from dirty water" : d.route === "wound" ? " from a wound" : d.route === "smoke" ? " from the smoke" : ""}${u.treated ? " and is being nursed" : ""}.`, when(), { surface: w.surface, x: u.x, y: u.y }); event("sick", `${u.name} fell sick`); };
  w.onZone = (n, from, to) => { notes.push("discovery", `The ${MINERAL_NAME(from)} at this deposit is worked out: below it lies ${MINERAL_NAME(to)}, leaner primary ore.`, when(), { surface: w.surface, x: n.x, y: n.y }); };
  w.onCollapse = (b) => { sfx("alarm"); notes.push("disaster", `A ${BUILDING[b.kind].name.toLowerCase()} collapsed.`, when(), { surface: w.surface, x: b.x, y: b.y }); event("disaster", "a building collapsed"); };
  w.onBlast = (b) => { sfx("alarm"); notes.push("disaster", "Firedamp exploded in a coal mine.", when(), { surface: w.surface, x: b.x, y: b.y }); event("disaster", "a mine explosion"); };
  w.onFlood = () => { notes.push("disaster", "The river has flooded the low ground.", when()); event("flood", "the river flooded"); };
  w.onField = (b, what) => { if (what !== "harvest") { notes.push("discovery", what === "ripe" ? "A field is ripe: reap it before the grain sheds." : "Frost killed a crop.", when(), { surface: w.surface, x: b.x + 1, y: b.y + 1 }); event(what === "ripe" ? "ripe" : "disaster", what === "ripe" ? "a field is ripe" : "frost killed a crop"); } };
  w.onInjury = (u) => { notes.push("people", `${u.name} was hurt and needs rest.`, when(), { surface: w.surface, x: u.x, y: u.y }); event("injury", `${u.name} was hurt`); };
  w.onSample = () => sfx("coin", 0.4);
  w.onFire = (what) => { const b = w.fireSpot; if (!b) return; const cam = renderer.cam, d = Math.hypot(b.x * T - cam.x, b.y * T - cam.y), near = d < 900 / cam.zoom; if (!near) return; const k = Math.min(1, cam.zoom / 2);
    if (what === "lit") { sfx("ignite", k); } else if (what === "fail") sfx("fizzle", k); else if (what === "fed") sfx("drop", k * 0.6); else if (what === "laid") sfx("build", k * 0.7); else if (what === "out") sfx("fizzle", k * 0.6); };
  w.onBuilt = (b) => { sfx("build"); stinger("build"); notes.push("construction", `${BUILDING[b.kind].name} built`, when(), { surface: "earth", x: b.x, y: b.y }, false); };
  w.onDeliver = (u) => { const cam = renderer.cam, d = Math.hypot(u.x * T - cam.x, u.y * T - cam.y); if (d < 600 / cam.zoom) sfx("drop", Math.min(1, cam.zoom / 2) * 0.9); };
  w.onFind = (u, n) => { sfx("coin", 0.7); notes.push("discovery", `${u.name} found a buried ${NODE_KIND[n.type].name.toLowerCase()}.`, when(), { surface: w.surface, x: n.x, y: n.y }); event("find", `${u.name} found ore`); };
}
function gameOver() {
  setSpeed(0);
  autosave();
  stinger("alarm");
  hud.showGameOver(() => screens.show("saves"), () => screens.show("newgame"));
}

function when() { return `Year ${Math.floor(game.s.year).toLocaleString("en-US")}`; }

// ---------- saving ----------
let saveT = 0, savedDay = -1;
function autosave() {
  if (!started) return;
  try { saves.autosave(payload(), info(), settings.autosaveSlots); } catch { notes.push("warning", "Couldn't autosave: storage is full. Delete some old saves.", when()); }
}
function quicksave() {
  try { saves.quicksave(payload(), info()); notes.push("system", "Quick saved", when(), undefined, true); sfx("coin"); }
  catch { notes.push("warning", "Couldn't save: storage is full.", when()); }
}
function quickload() {
  const q = saves.quick();
  if (!q) { notes.push("system", `No quicksave yet. Press ${pretty(keyFor("quicksave"))} to make one.`, when()); return; }
  loadSave(q.id);
}
function loadSave(id: string) {
  const p = readSave(id);
  if (!p) return;
  // v0.329: a save from the full game can't be played in Classic, or the other way round
  if (!!p.game.classic !== CLASSIC) { notes.push("warning", `That save is from ${p.game.classic ? "Sticks to Stars Classic" : "the full Sticks to Stars"}: open it there.`, when()); return; }
  start(p);
  notes.push("system", `Loaded “${saves.get(id)?.name ?? "save"}”`, when());
}
function saveSlot(n: number) {
  try { saves.saveSlot(n, payload(), info()); notes.push("system", `Saved in slot ${n}`, when()); sfx("coin"); }
  catch { notes.push("warning", "Couldn't save: storage is full. Delete some old saves.", when()); }
}
function saveAs(name: string) {
  try { saves.write(null, name, "manual", payload(), info()); notes.push("system", `Saved “${name}”`, when()); }
  catch { notes.push("warning", "Couldn't save: storage is full. Delete some old saves.", when()); }
}

// ---------- views ----------
function setView(v: View) {
  if (v === "moon" && !colony.moon) v = "earth";
  if (v === "missions" && !game.has("rocketry")) v = "earth";
  if (v === "space" && !skyMapOpen(game)) {
    notes.push("discovery", game.has("sky_watching") ? "Five wandering lights cross the stars, but nobody knows what they are or where. Astronomy will put the Sun in the middle and make a map." : "Above you: the Sun by day, the Moon and the stars by night. Nobody knows what they are. Watch the sky (Sky watching) to begin.", when());
    if (view === "space") v = "earth"; else return;
  }
  const was = view;
  view = v;
  document.querySelectorAll<HTMLButtonElement>(".view").forEach((b) => b.classList.toggle("on", b.dataset.view === v));
  const surface = v === "earth" || v === "moon";
  document.body.classList.toggle("surface", surface);
  document.body.dataset.view = v;
  hud.panels.suppressed = !surface;
  hud.panels.apply();
  $("flights").hidden = !surface; $("hotbar").hidden = !surface || !settings.showHotbar; $("hoverinfo").hidden = !surface;
  $("view-space").hidden = v !== "space";
  $("view-missions").hidden = v !== "missions";
  $("view-tech").hidden = v !== "tech";
  $("view-quests").hidden = v !== "quests";
  if (surface) { renderer.setWorld(v === "moon" ? colony.moon! : colony.earth); renderer.resize(); }
  if (v === "space") { solar.resize(); solar.refreshPanel(true); }
  if (v === "missions") { missions.resize(); missions.refresh(); }
  if (v === "tech") tree.focus();
  if (v === "quests") { qtree.render(true); qtree.focus(); }
  if (was !== v) { uiSound("click"); fadeView(); }
  hud.rebuild();
  fitTop();
}
/** Squeeze the top bar onto one row: drop the least needed parts first, and fold rarely used tools into a ⋯ menu. */
let stallTurn = -1;
const TB_LEVELS = ["tb1", "tb2", "tb3", "tb4", "tb5", "tb6", "tb7", "tb8"];
function foldTools(fold: boolean) {
  const tools = document.querySelector(".tools")!, menu = $("ovfmenu"), more = $("morebtn");
  const items = [...document.querySelectorAll<HTMLElement>(".tools .ovf")];
  for (const b of items) {
    if (fold && b.parentElement !== menu) { b.dataset.label = (b.dataset.tip ?? "").replace(/^text:/, "").replace(/\s*\(.*$/, "").replace(/:.*$/, ""); menu.appendChild(b); }
    if (!fold && b.parentElement === menu) tools.insertBefore(b, more);
  }
  more.hidden = !fold;
  if (!fold) menu.hidden = true;
}
function fitTop() {
  const bar = document.querySelector<HTMLElement>(".topbar")!;
  const oneRow = () => { const kids = [...bar.children].filter((k) => (k as HTMLElement).offsetParent !== null) as HTMLElement[]; return kids.every((k) => Math.abs(k.offsetTop - kids[0].offsetTop) < 12); };
  bar.classList.remove(...TB_LEVELS); foldTools(false);
  for (const lv of TB_LEVELS) {
    if (oneRow()) break;
    bar.classList.add(lv);
    if (lv === "tb3") foldTools(true);
  }
  const top = bar.getBoundingClientRect().bottom;
  document.documentElement.style.setProperty("--top", Math.ceil(top + 8) + "px");
}

// ---------- orders (everything that changes the colony goes through here, so it can be undone) ----------
const world = () => renderer.current;
function surfaceOf(w: World) { return w.surface as "earth" | "moon"; }

function jobState(u: Unit) { return { job: u.job, building: u.building }; }
function restoreJob(w: World, u: Unit, st: { job: string | null; building?: number }) {
  if (!w.units.includes(u)) return false;
  const b = st.building != null ? w.buildings.find((x) => x.uid === st.building) : undefined;
  if (b && st.job) return w.assignTo(u, b, st.job) || (w.setJob(u, st.job), true);
  w.setJob(u, st.job);
  return true;
}

const actions = {
  select(u: Unit | null) {
    renderer.selected = u; renderer.selectedBuilding = null; renderer.multi.clear(); hud.building = null;
    if (u) hud.selP.open(); uiSound("click"); hud.refresh();
  },
  selectMany(us: Unit[]) {
    renderer.multi = new Set(us); renderer.selected = us.length === 1 ? us[0] : null; renderer.selectedBuilding = null; hud.building = null;
    if (us.length) hud.selP.open(); uiSound("click"); hud.refresh();
  },
  openBuilding(b: PlacedBuilding) {
    renderer.selected = null; renderer.multi.clear(); renderer.selectedBuilding = b; hud.building = b;
    hud.selP.open(); uiSound("open"); hud.refresh();
  },
  road(kind: string | null) {
    renderer.road = kind;
    if (kind) { stopPlacing(); canvas.classList.add("placing"); uiSound("toggle"); }
    else canvas.classList.remove("placing");
  },
  place(kind: string) {
    const w = world();
    if (BUILDING[kind].size === 0) {
      if (w.launchSatellite()) { sfx("launch"); stinger("build"); } else { sfx("deny"); }
      return;
    }
    if (renderer.placing === kind) stopPlacing();
    else { renderer.placing = kind; canvas.classList.add("placing"); uiSound("toggle"); }
    hud.refresh();
  },
  setJob(u: Unit, job: string | null) {
    const w = world(), before = jobState(u);
    w.setJob(u, job);
    const after = jobState(u);
    history.push({ label: job ? `${u.name}: ${JOB[job].name}` : `${u.name} stops work`, undo: () => restoreJob(w, u, before), redo: () => restoreJob(w, u, after) });
    sfx(job ? "order" : "click");
  },
  assign(u: Unit, b: PlacedBuilding) {
    const w = world(), before = jobState(u);
    if (w.assignTo(u, b)) {
      const after = jobState(u);
      history.push({ label: `${u.name} to the ${BUILDING[b.kind].name.toLowerCase()}`, undo: () => restoreJob(w, u, before), redo: () => restoreJob(w, u, after) });
      sfx("order");
    } else sfx("deny");
  },
  demolish(b: PlacedBuilding) {
    const w = world(), def = BUILDING[b.kind];
    screens.confirm(`Demolish this ${def.name.toLowerCase()}? You get half the materials back.`, "Demolish", () => {
      const spot = { kind: b.kind, x: b.x, y: b.y };
      if (!w.remove(b, 0.5)) { notes.push("warning", `You can't demolish your last ${def.name.toLowerCase()}.`, when()); sfx("deny"); return; }
      sfx("demolish");
      if (hud.building === b) actions.select(null);
      let cur: PlacedBuilding | undefined;
      history.push({
        label: `Demolish ${def.name.toLowerCase()}`,
        undo: () => {
          for (const [k, v] of Object.entries(def.cost)) game.s.r[k as ResourceId] += v! * 0.5;
          if (w.place(spot.kind, spot.x, spot.y)) { cur = w.buildings[w.buildings.length - 1]; return true; }
          for (const [k, v] of Object.entries(def.cost)) game.s.r[k as ResourceId] -= v! * 0.5;
          return false;
        },
        redo: () => !!cur && w.remove(cur, 0.5),
      });
    });
  },
  copyStaff(b: PlacedBuilding) {
    const n = world().workersAt(b.uid).length;
    hud.clipboard = `${b.kind}:${n}`;
    notes.push("system", `Copied: ${n} ${n === 1 ? "person" : "people"} in a ${BUILDING[b.kind].name.toLowerCase()}`, when(), undefined, true);
    uiSound("toggle"); hud.refresh();
  },
  pasteStaff(b: PlacedBuilding) {
    const clip = hud.clipboard;
    if (!clip || !clip.startsWith(b.kind + ":")) { sfx("deny"); return; }
    const want = Number(clip.split(":")[1]), w = world();
    let have = w.workersAt(b.uid).length, added = 0;
    const free = w.workers.filter((u) => !u.job).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y));
    for (const u of free) { if (have >= want) break; if (w.assignTo(u, b)) { have++; added++; } }
    sfx(added ? "order" : "deny");
    if (!added) notes.push("warning", "Nobody is free to paste in.", when());
  },
  lookAt(x: number, y: number) { renderer.lookAt(x, y); },
  quest(id: string) { setView("quests"); qtree.show(id); },
  nextIdle() {
    const w = world(), idle = w.workers.filter((u) => !u.job);
    if (!idle.length) { notes.push("people", "Everyone has a job.", when(), undefined, true); return; }
    const i = (idle.indexOf(renderer.selected!) + 1) % idle.length;
    actions.select(idle[i]); renderer.lookAt(idle[i].x, idle[i].y);
  },
  /** v0.333: jump to the next building whose workers are all held up, and open it */
  nextStalled() {
    const w = world(), st = w.stalls(), list = w.buildings.filter((b) => st.has(b.uid));
    if (!list.length) { notes.push("people", "Nothing is stopped: every staffed building is working.", when(), undefined, true); return; }
    stallTurn = (stallTurn + 1) % list.length;
    const b = list[stallTurn], size = BUILDING[b.kind].size;
    renderer.lookAt(b.x + size / 2, b.y + size / 2); actions.openBuilding(b);
  },
  selectIdle() {
    const idle = world().workers.filter((u) => !u.job);
    actions.selectMany(idle);
  },
  codex(key: string) { hud.codexP.open(); hud.codex.show(key); },
  tech(id: string) { setView("tech"); tree.focus(id); },
  fillAll(kind: string) {
    const w = world();
    let n = 0;
    for (const b of w.buildings.filter((x) => x.kind === kind)) {
      const cap = BUILDING[kind].capacity ?? 0;
      let have = w.workersAt(b.uid).length;
      for (const u of w.workers.filter((x) => !x.job).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))) {
        if (have >= cap) break;
        if (w.assignTo(u, b)) { have++; n++; }
      }
    }
    sfx(n ? "order" : "deny");
    notes.push(n ? "people" : "warning", n ? `${n} ${n === 1 ? "person" : "people"} put to work in ${BUILDING[kind].name.toLowerCase()}s` : "Nobody is free to send.", when(), undefined, true);
  },
  follow(u: Unit) { renderer.followUnit = u; actions.select(u); notes.push("system", `Following ${u.name}. Move the camera to stop.`, when(), undefined, true); },
  queueMove(from: number, to: number) {
    const q = hud.queue, [it] = q.splice(from, 1);
    q.splice(to, 0, it); syncQueue();
  },
  queueRemove(i: number) { hud.queue.splice(i, 1); syncQueue(); uiSound("close"); },
  queueClear() { hud.queue.length = 0; syncQueue(); },
};
function syncQueue() { renderer.queued = hud.queue.filter((q) => q.surface === surfaceOf(world())); hud.renderQueue(); }

function placeAt(kind: string, tx: number, ty: number, keep: boolean) {
  const w = world();
  if (w.place(kind, tx, ty)) {
    const b = w.buildings[w.buildings.length - 1];
    let cur: PlacedBuilding | undefined = b;
    history.push({ label: `Build ${BUILDING[kind].name.toLowerCase()}`, undo: () => !!cur && w.remove(cur, 1), redo: () => { if (w.place(kind, tx, ty)) { cur = w.buildings[w.buildings.length - 1]; return true; } return false; } });
    sfx("build"); stinger("build");
    if (!keep || !w.canBuild(kind)) stopPlacing();
    return;
  }
  // can't afford it yet: queue it, if the spot is good and the building is unlocked
  const def = BUILDING[kind];
  const unlocked = game.has(def.requires) && (!def.max || (game.s.builds[kind] ?? 0) + hud.queue.filter((q) => q.kind === kind).length < def.max);
  if (w.canPlace(kind, tx, ty) && unlocked && !hud.queue.some((q) => q.x === tx && q.y === ty && q.surface === w.surface)) {
    const item: QueueItem = { kind, x: tx, y: ty, surface: surfaceOf(w) };
    hud.queue.push(item);
    history.push({ label: `Queue ${def.name.toLowerCase()}`, undo: () => { const i = hud.queue.indexOf(item); if (i < 0) return false; hud.queue.splice(i, 1); syncQueue(); return true; }, redo: () => { hud.queue.push(item); syncQueue(); return true; } });
    syncQueue();
    w.popup(tx + def.size / 2, ty, "Queued", "#79b4dd");
    uiSound("toggle");
    if (!hud.queueP.st.open) hud.queueP.open();
    if (!keep) stopPlacing();
  } else {
    w.popup(tx + 0.5, ty, w.canPlace(kind, tx, ty) ? "Can't build this" : "Can't build here", "#e2675c");
    sfx("deny");
  }
}

/** Put up the first queued building that can be afforded. */
function workQueue() {
  for (let i = 0; i < hud.queue.length; i++) {
    const q = hud.queue[i], w = colony.surface(q.surface);
    if (!w) continue;
    if (!w.canPlace(q.kind, q.x, q.y)) { hud.queue.splice(i, 1); i--; notes.push("warning", `A queued ${BUILDING[q.kind].name.toLowerCase()} was removed: its spot is blocked.`, when()); continue; }
    if (w.canBuild(q.kind) && w.place(q.kind, q.x, q.y)) {
      hud.queue.splice(i, 1);
      notes.push("construction", `Queued ${BUILDING[q.kind].name.toLowerCase()} built`, when(), { surface: q.surface, x: q.x, y: q.y }, false);
      if (world() === w) sfx("build", 0.6);
      syncQueue();
      return;
    }
  }
}

function stopPlacing() { renderer.placing = null; canvas.classList.remove("placing"); hud.refresh(); }

function undo() { const c = history.undo(); if (c) { sfx("undo"); notes.push("system", `Undid: ${c.label}`, when(), undefined, true); hud.refresh(); } else uiSound("error"); }
function redo() { const c = history.redo(); if (c) { sfx("undo"); notes.push("system", `Redid: ${c.label}`, when(), undefined, true); hud.refresh(); } else uiSound("error"); }

// ---------- time ----------
/** 1× is one game minute per real second; 300× is a game day in under five real minutes */
const SPEEDS = [1, 3, 10, 60, 300];
function setSpeed(s: number) {
  if (s > 0) lastSpeed = s;
  speed = s;
  document.querySelectorAll<HTMLElement>("#speeds [data-speed]").forEach((b) => b.classList.toggle("on", Number(b.dataset.speed) === speed));
  $("pausebtn").textContent = speed === 0 ? "▶" : "❚❚";
  $("pausebtn").classList.toggle("on", speed === 0);
  $("pausedtag").hidden = speed !== 0;
  document.body.classList.toggle("paused", speed === 0);
  uiSound("toggle");
}
/** v0.91: map lenses. V steps through them (rock, air, ground water, what the ground carries, the woods) and back
 *  to the plain map; the legend's tabs jump straight to one. */
const LENS_NAME: Record<string, string> = { rock: "Rock", air: "Air", water: "Ground water", ground: "Foundations", timber: "Woods" };
function toggleGeology(to?: Lens) {
  const i = LENSES.indexOf(renderer.lens as Lens);
  renderer.lens = to !== undefined ? (renderer.lens === to ? "" : to) : i < 0 ? LENSES[0] : (LENSES[i + 1] ?? "");
  const el = $("geolegend"), L = renderer.lens;
  el.hidden = !L;
  $("geobtn").classList.toggle("on", !!L);
  if (!L) return;
  const tabs = `<span class="gl-tabs">${LENSES.map((l) => `<button type="button" class="gl-tab${l === L ? " on" : ""}" data-lens="${l}">${LENS_NAME[l]}</button>`).join("")}</span>`;
  const sw = (col: string, label: string, tip = "") => `<span class="gl-row"${tip ? ` data-tip="text:${tip}"` : ""}><i style="background:${col}"></i>${label}</span>`;
  const w = colony.earth;
  const body = L === "rock" ? ROCKS.map((r) => `<a class="gl-row" data-cx="rock:${r.id}" data-tip="rock:${r.id}"><i style="background:${r.color}"></i>${r.name}<small>${KIND_NAME[r.kind]}</small></a>`).join("")
    : L === "air" ? `${sw("hsla(55,70%,50%,.6)", "20 µg/m³")}${sw("hsla(30,75%,39%,.7)", "200")}${sw("hsla(5,80%,28%,.8)", "2,000+")}<span class="gl-row">wind toward the ${compass(w.windDir)}${w.mixM < 150 ? ", trapped under an inversion" : ""}</span><small>Smoke and SO₂ this hour; WHO daily guide 45</small>`
    : L === "water" ? `${sw("rgba(60,140,230,.6)", "2 m down")}${sw("rgba(60,140,230,.3)", "15 m")}${sw("rgba(60,140,230,.1)", "25 m+")}<small>Depth to the water table for a well; river and lake banks are shallowest</small>`
    : L === "ground" ? `${sw("hsla(0,75%,38%,.62)", "75 kPa")}${sw("hsla(60,75%,42%,.62)", "900")}${sw("hsla(120,75%,38%,.62)", "10,000")}<small>What the ground carries (BS 8004); wet ground by water carries half. Heavy buildings sink on soft ground without footings</small>`
    : `${[1, 2, 3, 4, 5].map((d) => sw(DURABILITY_COLOR[d], ["", "very durable", "durable", "fairly durable", "rots soon", "rots fast"][d])).join("")}<small>${woodsOf(colony.game.s.loc).map(([wd]) => wd.name).join(", ")}</small>`;
  el.innerHTML = `<b>${LENS_NAME[L]}</b>${tabs}${body}<span class="hint">V: next lens</span>`;
}
$("geolegend").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest("[data-lens]") as HTMLElement | null; if (b) toggleGeology(b.dataset.lens as Lens); });

function togglePause() { setSpeed(speed === 0 ? lastSpeed || 1 : 0); }
/** Something happened that the player may want to stop for. */
type EventKind = "disaster" | "arrival" | "era" | "idle" | "death" | "injury" | "hungry" | "cold" | "storage" | "sample" | "dawn" | "find" | "sick" | "flood" | "ripe";
const EVENT_WHY: Record<EventKind, string> = { disaster: "a disaster", arrival: "a mission arrived", era: "a new era", idle: "someone is idle", death: "someone died", injury: "someone was hurt", hungry: "food is running out", cold: "people are freezing", storage: "storage is full", sample: "a sample was identified", dawn: "morning", find: "a prospector found ore", sick: "someone fell sick", flood: "a flood", ripe: "a crop is ripe" };
/** Why fast time stopped, newest first (shown in the Calendar window). */
const warpLog: { when: string; why: string }[] = [];
let warpTagT = 0;
function event(kind: EventKind, why = "") {
  const label = why || EVENT_WHY[kind];
  const stop = (what: string) => {
    warpLog.unshift({ when: `${when()} · ${dateText(env)} ${clockText(env)}`, why: label });
    warpLog.length = Math.min(warpLog.length, 30);
    const tag = $("warpwhy"); tag.textContent = `${what}: ${label}`; tag.hidden = false; warpTagT = 8;
  };
  if (settings.pauseOn[kind] && speed !== 0) { setSpeed(0); stop("Paused"); notes.push("system", `Paused: ${label}. Press Space to carry on.`, when(), undefined, true); }
  else if (settings.warpStopOn[kind] && speed > 1) { setSpeed(1); stop("Back to 1×"); }
}
/** Conditions checked every frame that can stop fast time; each has a cooldown in game minutes. */
const watchCool: Partial<Record<EventKind, number>> = {};
function watchConditions() {
  const s = game.s, t = s.t;
  const ready = (k: EventKind, cool: number) => { if ((watchCool[k] ?? -Infinity) + cool > t) return false; watchCool[k] = t; return true; };
  const net = game.foodNet(colony.earth.rates);
  if (game.population > 0 && net < 0 && game.foodUnits / -net < 180 && ready("hungry", 360)) event("hungry", !game.hasFood ? "out of food" : `food runs out in about ${Math.max(1, Math.round(game.foodUnits / -net / 60))} hours`);
  const freezing = colony.earth.workers.find((u) => u.ailing === "cold");
  if (freezing && ready("cold", 240)) event("cold", `${freezing.name} is freezing`);
  const full = (Object.entries(game.full) as [string, number][]).find(([, ft]) => t - ft < 2);
  if (full && ready("storage", 120)) event("storage", `storage is full of ${full[0]}`);
  if (lastTod < env.sunrise && env.timeOfDay >= env.sunrise && speed > 1) event("dawn", `sunrise, ${dateText(env)}`);
  lastTod = env.timeOfDay;
}
let lastTod = 0;

// ---------- notifications from the game ----------
let lastLog = "";
function onLog() {
  hud.renderLog();
  const e = game.s.log[0];
  if (!e || e.m === lastLog) return;
  lastLog = e.m;
  let cat: Category = "system";
  const text = e.m.replace(/<[^>]+>/g, "").replace(/^Y-?[\d,]+\s+/, "");
  if (e.c === "bad") { cat = "disaster"; event("disaster"); sfx("alarm"); stinger("alarm"); }
  else if (/discover|learned|researched/i.test(text)) cat = "discovery";
  else if (/\bbuilt\b|reaches orbit/i.test(text)) cat = "construction";
  else if (/^level|walks into camp/i.test(text)) cat = "people";
  else if (/^a new era/i.test(text)) cat = "discovery";
  else if (e.c === "good") cat = "discovery";
  if (cat === "construction" || cat === "system") { notes.push(cat, text, when(), undefined, false); return; }
  notes.push(cat, text, when(), cat === "discovery" ? { view: "tech" } : undefined);
}

/** Sounds, music cues and alerts when something changed since the last frame. */
let heardSeason = "";
let heard = { level: 0, techs: 0, builds: 0, launched: 0, flown: 0, era: 0, idle: 0, failed: 0, quakes: 0, strikes: 0 };
function listen() {
  const s = game.s;
  const idle = colony.earth.idleWorkers + (colony.moon?.idleWorkers ?? 0);
  const now = { level: s.level, techs: Object.keys(s.techs).length, builds: Object.values(s.builds).reduce((a, b) => a + b, 0), launched: s.nextMission, flown: Object.values(s.flown).reduce((a, b) => a + b, 0), era: game.era, idle, failed: s.failed ?? 0, quakes: s.quakes ?? 0, strikes: s.strikes ?? 0 };
  if (heard.level) {
    if (now.level > heard.level) { sfx("level"); stinger("worker"); celebrate(`Level ${now.level}`, EMPTY ? `${colony.earth.units[colony.earth.units.length - 1]?.name ?? "Someone"} walks in from the wild` : "Someone new walks into camp", "gold"); }
    else if (now.techs > heard.techs) { sfx("research"); stinger("discovery"); }
    if (now.launched > heard.launched) sfx("launch");
    if (now.quakes > heard.quakes) { sfx("thunder", 1); setTimeout(() => sfx("demolish"), 600); setTimeout(() => sfx("thunder", 0.6), 1400); }
    if (now.strikes > heard.strikes) { sfx("thunder", 1); setTimeout(() => sfx("thunder", 0.7), 250); }
    if (now.failed > heard.failed) { sfx("launch"); setTimeout(() => { sfx("thunder"); sfx("demolish"); }, 1900); }
    if (now.flown > heard.flown) sfx("arrive");
    if (now.era > heard.era) { stinger("era"); event("era"); celebrate(`The ${ERAS[now.era].name} era`, "New things to build and learn.", "blue"); }
    if (now.idle > heard.idle && now.idle > 0) event("idle");
    // v0.140: the season turns: a banner with what it brings here (not while racing through time)
    if (env && heardSeason && env.seasonName !== heardSeason && speed > 0 && speed <= 60 && screens.page !== "main") celebrate(env.seasonName, seasonNote(env, s.loc, (t) => game.has(t)), "green");
  }
  if (env) heardSeason = env.seasonName;
  heard = now;
}

let workT = 0;
function workSounds(dt: number) {
  workT -= dt;
  if (workT > 0 || speed === 0) return;
  workT = 0.35 + Math.random() * 0.5;
  const w = world(), cam = renderer.cam;
  const near = w.units.filter((u) => (u.state === "work" || (u.state === "chore" && (u.chore === "light" || u.chore === "build")) || (u.state === "station" && (u.job === "weaver" || u.job === "tanner"))) && Math.hypot(u.x * T - cam.x, u.y * T - cam.y) < 500 / cam.zoom);
  if (!near.length) return;
  const u = near[Math.floor(Math.random() * near.length)];
  if (u.chore === "light") { sfx("drill", Math.min(1, cam.zoom / 2) * 0.8); return; }
  if (u.chore === "build") { sfx(Math.random() < 0.5 ? "snap" : "drop", Math.min(1, cam.zoom / 2) * 0.6); return; } // restart #7: poles going up, brush piled on // restart #6: the hand drill rasping on the hearth board
  const job = u.job ?? "";
  const vol = Math.min(1, cam.zoom / 2) * 0.8;
  const stone = job === "gatherer" && u.node != null && w.nodes.find((n) => n.id === u.node)?.type;
  sfx(job === "fisher" ? "splash" : job === "hunter" ? "spear" : job === "weaver" ? "loom" : job === "tanner" ? "scrape" : stone === "deadwood" ? "snap" : stone === "litter" ? "leaves" : stone === "flint" || stone === "rock" ? "knap" : stone === "grass" ? "scrape" : job === "woodcutter" ? "chop" : ["miner", "coalminer", "moonminer", "iceminer", "gatherer"].includes(job) ? "pick" : "dig", vol);
}

// ---------- screens: main menu, pause, settings, saves, stats ----------
const screens = new Screens($("screen"), saves, {
  hasGame: () => started,
  canContinue: () => started || !!saves.latest(),
  continueGame: () => { started = true; setSpeed(lastSpeed || 1); },
  newGame: (loc: string) => { if (started) autosave(); start(null, loc); setSpeed(1); notes.push("system", `A new world: ${locationOf(loc).name}, ${locationOf(loc).country}. One person, nothing else.`, when()); },
  loadSave: (id) => { loadSave(id); setSpeed(1); },
  saveAs,
  saveSlot,
  resume: () => { if (pausedByMenu) { pausedByMenu = false; setSpeed(lastSpeed || 1); } },
  quit: async () => {
    autosave();
    try { const { getCurrentWindow } = await import("@tauri-apps/api/window"); await getCurrentWindow().close(); }
    catch { screens.show("main"); }
  },
  stats: statsHTML,
  layouts: {
    names: () => Object.keys(hud.panels.named()),
    save: (n) => { hud.panels.saveNamed(n); notes.push("system", `Layout “${n}” saved`, when(), undefined, true); },
    load: (n) => { hud.panels.loadNamed(n); dispatchEvent(new Event("resize")); },
    remove: (n) => hud.panels.deleteNamed(n),
    reset: () => { hud.panels.reset(); dispatchEvent(new Event("resize")); },
  },
  system: {
    version: pkg.version,
    checkUpdate: async () => {
      if (!canAutoUpdate()) return "Updates work in the desktop app.";
      if (pendingUpdate) { void installUpdate(); return "Installing… the game restarts when it's done."; }
      const u = await checkForUpdate();
      if (!u) return "You have the latest version.";
      offerUpdate(u);
      return `Version ${u.version} is ready. Click again to install it and restart.`;
    },
    debugInfo: () => JSON.stringify({ version: pkg.version, schema: SCHEMA, when: new Date().toISOString(), ua: navigator.userAgent, screen: [innerWidth, innerHeight, devicePixelRatio], view, speed, started, year: started ? Math.floor(game.s.year) : 0, people: started ? game.population : 0, buildings: started ? colony.earth.buildings.length : 0, perf: perfStats(), settings, errors: errorLog }, null, 2),
    savesFolder,
  },
  resetHints: () => { try { localStorage.removeItem("sts-hints-seen"); } catch { /* ignore */ } hintsSeen = []; set("hints", true); },
});
let pausedByMenu = false;
function openMenu(page: string) {
  if (speed !== 0 && page !== "main") { pausedByMenu = true; setSpeed(0); }
  screens.show(page);
}

function statsHTML() {
  const s = game.s, g = game;
  const flown = Object.values(s.flown).reduce((a, b) => a + b, 0);
  const builds = Object.entries(s.builds).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const stockRows = RESOURCES.filter((r) => s.r[r.id] > 0.05);
  const spark = (id: ResourceId) => {
    const h = hud.hist[id]; if (!h || h.length < 2) return "";
    const max = Math.max(...h), min = Math.min(...h), sp = max - min || 1;
    return `<svg class="spark big" viewBox="0 0 100 24"><polyline points="${h.map((v, i) => `${(i / (h.length - 1)) * 100},${23 - ((v - min) / sp) * 22}`).join(" ")}"/></svg>`;
  };
  return `<div class="stat-grid">
    ${[["Played", duration(playtime)], ["Year", Math.floor(s.year).toLocaleString("en-US")], ["Era", ERAS[g.era].name], ["Level", s.level], ["People", `${g.population} (${colony.moonPeople} on the Moon)`], ["Beds", g.housing], ["Technologies", `${Object.keys(s.techs).length} of ${TECHS.length}`], ["Missions flown", flown], ["Earth's health", s.health.toFixed(1) + "%"], ["Date", `${env.dayOfMonth} ${MONTHS[env.month]}, ${env.seasonName}`], ["Deaths", String(s.dead)]].map(([k, v]) => `<div class="sg"><span>${k}</span><b>${v}</b></div>`).join("")}
  </div>
  <h3>Stock <small>last 5 minutes</small></h3><div class="stat-stock">${stockRows.map((r) => `<div><span>${r.name}</span><b>${num(s.r[r.id])}</b>${spark(r.id)}</div>`).join("")}</div>
  <h3>Buildings</h3><div class="stat-stock">${builds.map(([id, n]) => `<div><span>${BUILDING[id]?.name ?? id}</span><b>${n}</b></div>`).join("") || `<p class="hint">None yet.</p>`}</div>
  <h3>Jobs</h3><div class="stat-stock">${Object.entries([...colony.earth.workers, ...(colony.moon?.workers ?? [])].reduce((m, u) => { const k = u.job ? JOB[u.job].name : "Free"; m[k] = (m[k] ?? 0) + 1; return m; }, {} as Record<string, number>)).map(([k, n]) => `<div><span>${k}</span><b>${n}</b></div>`).join("")}</div>`;
}

// ---------- command palette ----------
const palette = new Palette($("palette-root"), () => {
  const items: PaletteItem[] = [];
  const k = (id: string) => pretty(keyFor(id));
  const scr = (label: string, run: () => void, keys?: string, hint?: string) => items.push({ label, group: "Screens", run, keys, hint });
  const cmd = (label: string, run: () => void, keys?: string, hint?: string) => items.push({ label, group: "Commands", run, keys, hint });
  scr("Earth", () => setView("earth"), k("viewEarth"));
  if (colony.moon) scr("Moon base", () => setView("moon"), k("viewMoon"));
  scr("Solar system", () => setView("space"), k("viewSpace"));
  if (game.has("rocketry")) scr("Mission control", () => setView("missions"), k("viewMissions"));
  scr("Tech tree", () => setView("tech"), k("viewTech"));
  scr("Encyclopedia", () => hud.codexP.open(), k("codex"));
  scr("Almanac: calendar, forecast and sky", () => hud.almanacP.open(), k("almanac"));
  scr("Periodic table", () => hud.tableP.open(), k("ptable"));
  scr("Quest book", () => setView("quests"), k("quests"));
  scr("Planner: production plan", () => hud.plannerP.open("plan"), k("planner"));
  scr("Planner: flow chart", () => hud.plannerP.open("flows"));
  scr("Planner: bottleneck finder", () => hud.plannerP.open("bottle"));
  scr("Planner: statistics charts", () => hud.plannerP.open("stats"));
  scr("Planner: atlas of goals", () => hud.plannerP.open("atlas"));
  for (const r of RESOURCES) if (r.id !== "knowledge") items.push({ label: `Plan making ${r.name.toLowerCase()}`, group: "Planner", run: () => { hud.planner.planFor(r.id); hud.plannerP.open("plan"); hud.planner.refresh(); } });
  scr("Map lenses: rock, air, ground water, foundations, woods", () => toggleGeology(), k("geology"));
  scr("Notifications", () => hud.alertsP.open(), k("notifications"));
  scr("Settings", () => openMenu("settings"), k("settings"));
  scr("Save game", () => openMenu("save"));
  scr("Load game", () => openMenu("saves"));
  scr("Statistics", () => openMenu("stats"), k("stats"));
  scr("Keyboard shortcuts", () => openMenu("keys"), k("help"));
  scr("Main menu", () => openMenu("main"));
  for (const id of ["tracker", "queue", "log", "sel"]) { const p = hud.panels.get(id); scr(`${p.def.title} panel`, () => p.toggle(), undefined, p.st.open ? "open" : "closed"); }
  cmd("Quick save", quicksave, k("quicksave"));
  cmd("Quick load", quickload, k("quickload"));
  cmd(speed === 0 ? "Resume" : "Pause", togglePause, k("pause"));
  for (const s of SPEEDS) cmd(`Speed ${s}×`, () => setSpeed(s));
  if (history.canUndo) cmd(`Undo: ${history.peekUndo()}`, undo, k("undo"));
  if (history.canRedo) cmd(`Redo: ${history.peekRedo()}`, redo, k("redo"));
  cmd("Next idle worker", actions.nextIdle, k("nextIdle"));
  cmd("Select all idle workers", actions.selectIdle, k("selectIdle"));
  cmd("Reset panel layout", () => hud.panels.reset());
  cmd("Hide or show the interface", toggleUI, k("toggleUI"));
  const w = world();
  for (const b of BUILDINGS) if (b.max !== 0 && b.surface === w.surface && game.has(b.requires)) items.push({ label: `Build ${b.name}`, group: "Buildings", hint: w.canBuild(b.id) ? "" : "can't afford yet: queues", run: () => { if (view !== "earth" && view !== "moon") setView(b.surface); actions.place(b.id); } });
  for (const pb of w.buildings) { const d = BUILDING[pb.kind]; items.push({ label: `${d.name} #${pb.uid}`, group: "On the map", hint: `${w.workersAt(pb.uid).length} working`, run: () => { actions.openBuilding(pb); renderer.lookAt(pb.x + d.size / 2, pb.y + d.size / 2); } }); }
  for (const u of w.workers) items.push({ label: u.name, group: "People", hint: u.job ? JOB[u.job].name : "free", run: () => { actions.select(u); renderer.lookAt(u.x, u.y); } });
  for (const e of ENTRIES) items.push({ label: e.name, group: KIND_LABEL[e.kind], hint: "encyclopedia", run: () => actions.codex(`${e.kind}:${e.id}`) });
  for (const m of MISSIONS) if (game.has(m.requires)) items.push({ label: `Plan ${m.name}`, group: "Missions", run: () => { missions.openBuilder(m.id); setView("missions"); } });
  for (const b of BODIES) items.push({ label: b.name, group: "Solar system", hint: "open the map", run: () => setView("space") });
  return items;
});

// ---------- tooltips that know the game ----------
for (const kind of ["res", "bld", "job", "tech", "mission", "part", "node", "body"]) tips.resolvers[kind] = (k, id, detail) => codexTip(k, id, detail, game);
let hoveredTip: string | null = null;
document.addEventListener("pointerover", (e) => { hoveredTip = (e.target as HTMLElement).closest<HTMLElement>("[data-tip]")?.dataset.tip ?? null; });

// ---------- mouse on the surface ----------
let down: { x: number; y: number; cx: number; cy: number; t: number; select: boolean; button: number } | null = null;
let dragged = false;
let lastMove = { x: 0, y: 0, t: 0 };
let mouse = { x: -1, y: -1, inside: false };

function tileFromEvent(e: { clientX: number; clientY: number }) {
  const p = renderer.toWorld(e.clientX, e.clientY);
  return { x: Math.floor(p.x / T), y: Math.floor(p.y / T), px: p.x / T, py: p.y / T };
}

/** road tool: lay or dig up roads under the cursor while the button is held */
let roadStroke: { last: number; laid: number } | null = null;
function roadAt(e: MouseEvent) {
  const w = world(), t = tileFromEvent(e), kind = renderer.road;
  if (!kind || !roadStroke || t.x < 0 || t.y < 0 || t.x >= w.w || t.y >= w.h) return;
  const i = t.y * w.w + t.x;
  if (i === roadStroke.last) return;
  roadStroke.last = i;
  const ok = kind === "remove" ? w.removeRoad(t.x, t.y) : w.buildRoad(kind, t.x, t.y);
  if (ok) { roadStroke.laid++; if (roadStroke.laid % 3 === 1) sfx("order", 0.4); }
}
canvas.addEventListener("mousedown", (e) => {
  if (e.button !== 0 && e.button !== 1) return;
  e.preventDefault();
  if (renderer.road && e.button === 0) { roadStroke = { last: -1, laid: 0 }; roadAt(e); return; }
  renderer.hold();
  down = { x: e.clientX, y: e.clientY, cx: renderer.cam.x, cy: renderer.cam.y, t: performance.now(), select: e.shiftKey && e.button === 0 && !renderer.placing, button: e.button };
  dragged = false;
  lastMove = { x: e.clientX, y: e.clientY, t: performance.now() };
});
addEventListener("mousemove", (e) => {
  mouse = { x: e.clientX, y: e.clientY, inside: e.target === canvas };
  if (roadStroke) roadAt(e);
  else if (down) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!dragged && Math.hypot(dx, dy) > 5) { dragged = true; if (!down.select) canvas.classList.add("dragging"); }
    if (dragged && down.select) renderer.dragBox = { x0: down.x, y0: down.y, x1: e.clientX, y1: e.clientY };
    else if (dragged) {
      const now = performance.now(), ddt = Math.max(1, now - lastMove.t) / 1000;
      renderer.vel = { x: -(e.clientX - lastMove.x) / renderer.cam.zoom / ddt, y: -(e.clientY - lastMove.y) / renderer.cam.zoom / ddt };
      lastMove = { x: e.clientX, y: e.clientY, t: now };
      renderer.cam.x = down.cx - dx / renderer.cam.zoom; renderer.cam.y = down.cy - dy / renderer.cam.zoom; renderer.clampCamera();
    }
  }
  if (e.target === canvas) { const t = tileFromEvent(e); renderer.hoverTile = { x: t.x, y: t.y }; }
  else renderer.hoverTile = null;
});
addEventListener("mouseup", (e) => {
  if (roadStroke) {
    const w = world(), n = roadStroke.laid; roadStroke = null;
    if (!n && renderer.road !== "remove") { const t = tileFromEvent(e); w.popup(t.px, t.py - 0.3, "Can't build a road here", "#e2675c"); sfx("deny"); }
    hud.refresh();
    return;
  }
  if (!down) return;
  const wasDrag = dragged, d = down;
  down = null; dragged = false; canvas.classList.remove("dragging");
  if (d.select && wasDrag && renderer.dragBox) {
    const b = renderer.dragBox; renderer.dragBox = null;
    const a = renderer.toWorld(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1)), c = renderer.toWorld(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1));
    const picked = world().units.filter((u) => u.x * T >= a.x && u.x * T <= c.x && u.y * T >= a.y && u.y * T <= c.y);
    actions.selectMany(picked);
    return;
  }
  renderer.dragBox = null;
  if (wasDrag) { if (performance.now() - lastMove.t > 80) renderer.vel = { x: 0, y: 0 }; return; }
  renderer.vel = { x: 0, y: 0 };
  if (e.target !== canvas || d.button !== 0) return;
  click(e);
});

function click(e: MouseEvent) {
  const w = world(), t = tileFromEvent(e);
  if (renderer.placing) {
    const kind = renderer.placing, size = BUILDING[kind].size;
    placeAt(kind, t.x - Math.floor((size - 1) / 2), t.y - Math.floor((size - 1) / 2), e.shiftKey);
    hud.refresh();
    return;
  }
  const u = w.unitAt(t.px, t.py);
  if (u) {
    if (e.ctrlKey || e.shiftKey) { const m = new Set(renderer.multi); if (renderer.selected) m.add(renderer.selected); if (m.has(u)) m.delete(u); else m.add(u); actions.selectMany([...m]); }
    else actions.select(u);
    return;
  }
  const b = w.buildingAt(t.x, t.y);
  if (b) { actions.openBuilding(b); return; }
  const node = w.nodeSeenAt(t.x, t.y);
  // with several people selected, send them all to this resource
  if (node && renderer.multi.size > 1) {
    let n = 0;
    for (const p of renderer.multi) { const before = jobState(p); if (w.sendTo(p, node)) { n++; const after = jobState(p); history.push({ label: `${p.name}: ${p.job}`, undo: () => restoreJob(w, p, before), redo: () => restoreJob(w, p, after) }); } }
    w.popup(t.px, t.py - 0.3, n ? `${n} people sent` : "They can't work this", n ? "#e6e4dc" : "#e2675c");
    sfx(n ? "order" : "deny");
    hud.refresh();
    return;
  }
  const free = w.workers.find((x) => !x.job);
  const before = free ? jobState(free) : null;
  const note = w.send(t.x, t.y);
  if (note) {
    const bad = note.startsWith("Needs") || note.startsWith("Nobody");
    w.popup(t.px, t.py - 0.3, note, bad ? "#e2675c" : "#e6e4dc");
    sfx(bad ? "deny" : "order");
    if (!bad) {
      const sent = w.workers.find((x) => x.orderNode != null && note.startsWith(x.name + ":"));
      if (sent) { const b4 = sent === free ? before! : { job: null, building: undefined }; const after = jobState(sent); history.push({ label: note, undo: () => restoreJob(w, sent, b4), redo: () => restoreJob(w, sent, after) }); }
    }
  } else if (renderer.selected || renderer.multi.size) actions.select(null);
  hud.refresh();
}

const ctx = new ContextMenu(document.body);
canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  if (renderer.placing) { stopPlacing(); return; }
  if (renderer.road) { actions.road(null); hud.rebuild(); return; }
  const w = world(), t = tileFromEvent(e), k = (id: string) => pretty(keyFor(id));
  const items: MenuItem[] = [];
  const u = w.unitAt(t.px, t.py), b = w.buildingAt(t.x, t.y), node = w.nodeSeenAt(t.x, t.y);
  const many = renderer.multi.size > 1 ? [...renderer.multi] : null;
  if (u) {
    items.push({ head: `${u.name} · ${u.job ? (u.once ? `one trip: ${JOB[u.job].verb.toLowerCase()}` : JOB[u.job].name) : "free"}` });
    items.push({ label: "Select", run: () => actions.select(u) }, { label: "Follow with the camera", keys: k("follow"), run: () => actions.follow(u) });
    if (u.once && u.job) items.push({ label: `Keep ${JOB[u.job].verb.toLowerCase()}`, run: () => { w.keepAt(u); hud.refresh(); } });
    if (u.job) items.push({ label: "Stop work", run: () => actions.setJob(u, null) });
    items.push({ sep: true });
    for (const j of w.jobsHere().filter((j) => j.nodes)) items.push({ label: j.verb, dot: j.color, run: () => actions.setJob(u, j.id), disabled: u.job === j.id });
  } else if (b) {
    const def = BUILDING[b.kind], cap = def.capacity ?? 0, here = w.workersAt(b.uid).length;
    items.push({ head: `${def.name}${cap && cap < 99 ? ` · ${here}/${cap}` : ""}` });
    items.push({ label: "Open", run: () => actions.openBuilding(b) });
    if (cap && w.jobsAt(b.kind).length) {
      items.push({ label: "Add the next free person", disabled: here >= cap || !w.workers.some((x) => !x.job || x.once), run: () => { const f = w.workers.filter((x) => !x.job || x.once).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))[0]; if (f) actions.assign(f, b); } });
      items.push({ label: `Fill every ${def.name.toLowerCase()}`, run: () => actions.fillAll(b.kind) });
      items.push({ label: "Copy staffing", keys: k("copy"), run: () => actions.copyStaff(b) }, { label: "Paste staffing", keys: k("paste"), disabled: !hud.clipboard?.startsWith(b.kind + ":"), run: () => actions.pasteStaff(b) });
    }
    items.push({ label: "Look it up", keys: k("codex"), run: () => actions.codex(`bld:${b.kind}`) });
    if (def.max !== 0) items.push({ sep: true }, { label: "Demolish", keys: k("demolish"), danger: true, run: () => actions.demolish(b) });
  } else if (node) {
    const kind = NODE_KIND[node.type], idle = w.workers.filter((x) => !x.job || x.once);
    items.push({ head: `${kind.name} · ${Math.floor(node.amount)} left` });
    items.push({ label: "Send the next free person", disabled: !idle.length, run: () => { const n = w.send(t.x, t.y); if (n) { w.popup(t.px, t.py - 0.3, n, "#e6e4dc"); sfx("order"); } } });
    items.push({ label: `Send everyone who's free (${idle.length})`, disabled: idle.length < 1, run: () => sendAll(idle, node, t) });
    if (many) items.push({ label: `Send the ${many.length} selected`, run: () => sendAll(many, node, t) });
    items.push({ label: "Look it up", keys: k("codex"), run: () => actions.codex(`node:${node.type}`) });
  } else {
    items.push({ head: "Here" });
    for (const id of hud.hotbarSlots().slice(0, 6)) items.push({ label: `Build ${BUILDING[id].name}`, hint: w.canBuild(id) ? "" : "queues", run: () => { const size = BUILDING[id].size; placeAt(id, t.x - Math.floor((size - 1) / 2), t.y - Math.floor((size - 1) / 2), false); hud.refresh(); } });
    items.push({ sep: true });
    if (renderer.selected || renderer.multi.size) items.push({ label: "Clear selection", keys: "Esc", run: () => actions.select(null) });
    for (let i = 0; i < 4; i++) items.push({ label: `Save this view as bookmark ${i + 1}`, keys: k(`setbm${i + 1}`), run: () => setBookmark(i) });
    items.push({ label: "Center on camp", keys: k("home"), run: () => renderer.lookAt(w.camp.x + 1, w.camp.y + 1) });
  }
  ctx.open(e.clientX, e.clientY, items);
});
function sendAll(people: Unit[], node: NonNullable<ReturnType<World["nodeAt"]>>, t: { px: number; py: number }) {
  const w = world();
  let n = 0;
  for (const p of people) { const before = jobState(p); if (w.sendTo(p, node)) { n++; const after = jobState(p); history.push({ label: `${p.name}: ${p.job}`, undo: () => restoreJob(w, p, before), redo: () => restoreJob(w, p, after) }); } }
  w.popup(t.px, t.py - 0.3, n ? `${n} ${n === 1 ? "person" : "people"} sent` : "They can't work this", n ? "#e6e4dc" : "#e2675c");
  sfx(n ? "order" : "deny");
  hud.refresh();
}
canvas.addEventListener("dblclick", (e) => {
  const w = world(), t = tileFromEvent(e);
  const u = w.unitAt(t.px, t.py);
  if (u) { actions.follow(u); return; }
  const node = w.nodeSeenAt(t.x, t.y);
  if (node && !renderer.placing) { const idle = w.workers.filter((x) => !x.job || x.once); if (idle.length) sendAll(idle, node, t); }
});
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  const dir = settings.invertZoom ? -1 : 1;
  renderer.zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015 * settings.zoomSpeed * dir));
}, { passive: false });
canvas.addEventListener("mouseleave", () => { mouse.inside = false; renderer.hoverTile = null; });

// minimap: click or drag to move the camera
const mini = $("minimap") as HTMLCanvasElement;
let miniDown = false;
const miniMove = (e: PointerEvent) => { const p = renderer.minimapToWorld(mini, e.clientX, e.clientY); renderer.hold(); renderer.cam.x = p.x * T; renderer.cam.y = p.y * T; renderer.clampCamera(); };
mini.addEventListener("pointerdown", (e) => { miniDown = true; mini.setPointerCapture(e.pointerId); miniMove(e); });
mini.addEventListener("pointermove", (e) => { if (miniDown) miniMove(e); });
mini.addEventListener("pointerup", () => { miniDown = false; });

function renderBookmarks() {
  const bm = bookmarks[surfaceOf(world())] ?? [];
  $("bookmarks").innerHTML = [0, 1, 2, 3].map((i) => `<button type="button" class="bm ${bm[i] ? "set" : ""}" data-bm="${i}" data-tip="text:${bm[i] ? `Go to bookmark ${i + 1} (${pretty(keyFor(`bm${i + 1}`))})` : `Empty`}. Right-click or ${pretty(keyFor(`setbm${i + 1}`))} to save this view here.">${i + 1}</button>`).join("");
}
function gotoBookmark(i: number) {
  const b = bookmarks[surfaceOf(world())]?.[i];
  if (!b) { notes.push("system", `Bookmark ${i + 1} is empty. ${pretty(keyFor(`setbm${i + 1}`))} saves the current view.`, when(), undefined, true); return; }
  renderer.lookAt(b.x / T, b.y / T); renderer.zoomAt(innerWidth / 2, innerHeight / 2, b.zoom / renderer.cam.zoom); uiSound("click");
}
function setBookmark(i: number) {
  const s = surfaceOf(world());
  (bookmarks[s] ??= [null, null, null, null])[i] = { x: renderer.cam.x, y: renderer.cam.y, zoom: renderer.cam.zoom };
  renderBookmarks(); uiSound("toggle");
  notes.push("system", `Bookmark ${i + 1} saved`, when(), undefined, true);
}
$("bookmarks").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-bm]"); if (b) gotoBookmark(Number(b.dataset.bm)); });
$("bookmarks").addEventListener("contextmenu", (e) => { e.preventDefault(); const b = (e.target as HTMLElement).closest<HTMLElement>("[data-bm]"); if (b) setBookmark(Number(b.dataset.bm)); });

// hotbar
$("hotbar").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (!b) return;
  if (b.dataset.hot) actions.place(b.dataset.hot);
  if (b.dataset.hotact === "nextIdle") actions.nextIdle();
  if (b.dataset.hotact === "nextStalled") actions.nextStalled();
  if (b.dataset.hotact === "codex") hud.codexP.toggle();
});

// ---------- top bar ----------
document.querySelector(".views")!.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (el?.dataset.view) setView(el.dataset.view as View);
});
$("speeds").addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-speed]"); if (b) setSpeed(Number(b.dataset.speed)); });
$("pausebtn").onclick = togglePause;
$("undobtn").onclick = undo;
$("morebtn").onclick = (e) => { e.stopPropagation(); $("ovfmenu").hidden = !$("ovfmenu").hidden; };
$("ovfmenu").addEventListener("click", () => { $("ovfmenu").hidden = true; });
addEventListener("pointerdown", (e) => { if (!(e.target as HTMLElement).closest("#ovfmenu, #morebtn")) $("ovfmenu").hidden = true; });
$("redobtn").onclick = redo;
$("bellbtn").onclick = () => { hud.alertsP.toggle(); notes.markRead(); };
$("codexbtn").onclick = () => hud.codexP.toggle();
$("almanacbtn").onclick = () => hud.almanacP.toggle();
$("plannerbtn").onclick = () => hud.plannerP.toggle();
$("questbtn").onclick = () => setView(view === "quests" ? "earth" : "quests");
$("clock").onclick = () => hud.almanacP.toggle();
$("ptablebtn").onclick = () => hud.tableP.toggle();
$("geobtn").onclick = () => toggleGeology();
$("palbtn").onclick = () => palette.open();
$("menubtn").onclick = () => openMenu("pause");
$("flights").addEventListener("click", () => setView("missions"));
function renderFlights() {
  const html = game.s.missions.map((m) => {
    const def = MISSION[m.id];
    const dur = m.duration ?? def.duration;
    return `<button type="button" data-tip="text:Open mission control"><b>${def.name}</b><span class="pbar"><i style="width:${Math.min(100, (m.t / dur) * 100).toFixed(1)}%"></i></span><span class="tag">${Math.max(0, Math.ceil(dur - m.t))}s to arrival</span></button>`;
  }).join("");
  if ($("flights").innerHTML !== html) $("flights").innerHTML = html;
}

notes.onJump = (j) => {
  if (j.view) setView(j.view as View);
  if (j.surface) setView(j.surface);
  if (j.x != null && j.y != null) renderer.lookAt(j.x, j.y);
};
notes.onChange = () => { const n = notes.unread; $("bellbadge").textContent = n ? (n > 99 ? "99+" : String(n)) : ""; };

// ---------- keyboard ----------
const held = new Set<string>();
function toggleUI() { document.body.classList.toggle("noui"); }
function run(action: string): boolean {
  const surface = view === "earth" || view === "moon";
  switch (action) {
    case "palette": palette.open(); return true;
    case "menu":
      if (renderer.placing) { stopPlacing(); return true; }
      if (renderer.road) { actions.road(null); hud.rebuild(); return true; }
      if (renderer.selected || renderer.multi.size || hud.building) { actions.select(null); return true; }
      if (view !== "earth" && view !== "moon") { setView("earth"); return true; }
      { const top = [...hud.panels.panels.values()].filter((p) => p.st.open && p.st.dock === "float" && !p.el.hidden).sort((a, b) => Number(b.el.style.zIndex || 0) - Number(a.el.style.zIndex || 0))[0]; if (top) { top.close(); return true; } }
      openMenu("pause"); return true;
    case "help": openMenu("keys"); return true;
    case "undo": undo(); return true;
    case "redo": case "redo2": redo(); return true;
    case "quicksave": quicksave(); return true;
    case "quickload": quickload(); return true;
    case "settings": openMenu("settings"); return true;
    case "codex": { hud.codexP.toggle(); if (hoveredTip && !hoveredTip.startsWith("text:") && hud.codexP.st.open) hud.codex.show(hoveredTip); return true; }
    case "notifications": hud.alertsP.toggle(); notes.markRead(); return true;
    case "almanac": hud.almanacP.toggle(); return true;
    case "planner": hud.plannerP.toggle(); return true;
    case "quests": setView(view === "quests" ? "earth" : "quests"); return true;
    case "ptable": hud.tableP.toggle(); return true;
    case "geology": toggleGeology(); return true;
    case "stats": openMenu("stats"); return true;
    case "pause": togglePause(); return true;
    case "speed1": case "speed2": case "speed3": case "speed4": case "speed5": setSpeed(SPEEDS[Number(action.slice(-1)) - 1]); return true;
    case "slower": setSpeed(SPEEDS[Math.max(0, SPEEDS.indexOf(speed || 1) - 1)]); return true;
    case "faster": setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, SPEEDS.indexOf(speed || 1) + 1)]); return true;
    case "follow": if (renderer.selected) actions.follow(renderer.selected); return true;
    case "perf": set("perfOverlay", !settings.perfOverlay); renderPerf(); return true;
    case "home": if (surface) { const w = world(); renderer.lookAt(w.camp.x + 1, w.camp.y + 1); } return true;
    case "nextIdle": actions.nextIdle(); return true;
    case "selectIdle": actions.selectIdle(); return true;
    case "nextStalled": actions.nextStalled(); return true;
    case "selectAll": if (surface) actions.selectMany([...world().workers]); return true;
    case "copy": if (hud.building) actions.copyStaff(hud.building); return true;
    case "paste": if (hud.building) actions.pasteStaff(hud.building); return true;
    case "demolish": if (hud.building) actions.demolish(hud.building); return true;
    case "rotateTab": { const tabs = ["stock", "people", "build"]; hud.colonyP.open(tabs[(tabs.indexOf(hud.colonyP.tab) + 1) % 3]); return true; }
    case "viewEarth": setView("earth"); return true;
    case "viewMoon": setView("moon"); return true;
    case "viewSpace": setView("space"); return true;
    case "viewMissions": setView("missions"); return true;
    case "viewTech": setView("tech"); return true;
    case "panelPeople": hud.colonyP.open("people"); return true;
    case "panelBuild": hud.colonyP.open("build"); return true;
    case "panelQueue": hud.queueP.toggle(); return true;
    case "toggleUI": toggleUI(); return true;
  }
  let m = action.match(/^setbm(\d)$/); if (m) { if (surface) setBookmark(Number(m[1]) - 1); return true; }
  m = action.match(/^bm(\d)$/); if (m) { if (surface) gotoBookmark(Number(m[1]) - 1); return true; }
  m = action.match(/^hot(\d)$/); if (m) { const id = hud.hotbarSlots()[Number(m[1]) - 1]; if (id && surface) actions.place(id); return true; }
  return false;
}
const HELD = ["panUp", "panDown", "panLeft", "panRight", "zoomIn", "zoomOut"];
// v0.327: swallow browser keys (reload, zoom, print, find) and the browser's right-click menu
addEventListener("keydown", (e) => { if (isBrowserChord(chordOf(e), import.meta.env.PROD, !!actionFor(chordOf(e)))) e.preventDefault(); }, true);
addEventListener("contextmenu", (e) => { if (blocksContextMenu(e.target)) e.preventDefault(); });
addEventListener("wheel", (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
addEventListener("keydown", (e) => {
  unlockAudio();
  if (screens.capturing) return;
  const typing = e.target instanceof Element && e.target.closest("input, textarea, select");
  if (palette.isOpen) return;
  if (screens.open) {
    if (e.key === "Escape") { e.preventDefault(); if (screens.page === "main" && !started) return; screens.back(); }
    return;
  }
  if (typing && e.key !== "Escape") return;
  const chord = chordOf(e);
  const a = actionFor(chord);
  if (!a) return;
  if (HELD.includes(a)) { held.add(a); e.preventDefault(); return; }
  if (run(a)) e.preventDefault();
});
addEventListener("keyup", (e) => { for (const a of HELD) if (keyFor(a).split("+").pop() === e.code) held.delete(a); });
addEventListener("blur", () => { held.clear(); altHeld = false; if (settings.pauseOnBlur && started && speed !== 0 && !screens.open) { pausedByMenu = false; setSpeed(0); notes.push("system", "Paused while you were away", when(), undefined, true); } });
let altHeld = false;
addEventListener("keydown", (e) => { if (e.key === "Alt") { altHeld = true; e.preventDefault(); } }, true);
addEventListener("keyup", (e) => { if (e.key === "Alt") { altHeld = false; e.preventDefault(); } }, true);

// ---------- settings take effect ----------
function applySettings(k?: string) {
  const root = document.documentElement;
  root.style.setProperty("--ui", String(settings.uiScale));
  root.style.setProperty("--fs", settings.textSize + "px");
  const theme = settings.theme === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : settings.theme;
  root.dataset.theme = theme;
  const st = status();
  root.style.setProperty("--good", st.good); root.style.setProperty("--bad", st.bad); root.style.setProperty("--warn", st.warn); root.style.setProperty("--info", st.info);
  root.classList.toggle("hc", settings.highContrast);
  root.classList.toggle("rm", settings.reducedMotion || !settings.animations);
  root.classList.toggle("bigcursor", settings.bigCursor);
  if (!k || ["master", "music", "effects", "ui", "ambience", "muteInBackground"].includes(k)) applyVolumes();
  if (started && k === "showMinimap") { const p = hud.panels.get("minimap"); if (settings.showMinimap) p.open(); else p.close(); }
  if (started && k === "showHotbar") setView(view);
  if (started && (k === "showTracker")) { if (settings.showTracker) hud.trackP.open(); else hud.trackP.close(); }
  if (k === "renderScale" && started) { renderer.resize(); solar.resize(); missions.resize(); }
  if (k === "uiScale" || k === "textSize") { hud?.panels.apply(); setTimeout(() => { fitTop(); dispatchEvent(new Event("resize")); }, 0); }
  if (k === "keys" && started) hud.renderHotbar();
  if (k === "rateUnit" && started) hud.rebuild();
  if (k === "fullscreen" || k === "windowSize") void applyWindow(k);
}
async function applyWindow(k: string) {
  try {
    const { getCurrentWindow, LogicalSize } = await import("@tauri-apps/api/window");
    const win = getCurrentWindow();
    if (k === "fullscreen") { await win.setFullscreen(settings.fullscreen); return; }
    if (settings.fullscreen) return;
    if (settings.windowSize === "max") { await win.maximize(); return; }
    await win.unmaximize();
    // never bigger than the screen it's on (less the taskbar and title bar)
    const { currentMonitor } = await import("@tauri-apps/api/window");
    const mon = await currentMonitor();
    let [w, h] = settings.windowSize.split("x").map(Number);
    if (mon) { const sw = mon.size.width / mon.scaleFactor, sh = mon.size.height / mon.scaleFactor; w = Math.min(w, Math.floor(sw - 16)); h = Math.min(h, Math.floor(sh - 80)); }
    await win.setSize(new LogicalSize(w, h)); await win.center();
  } catch {
    if (k === "fullscreen") { if (settings.fullscreen) void document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) void document.exitFullscreen(); }
  }
}
onSettings((k) => applySettings(k));
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => applySettings("theme"));
applySettings();
// the window opens the way it was left
if (settings.fullscreen) void applyWindow("fullscreen"); else void applyWindow("windowSize");
setCaptionHandler((text) => {
  if (!settings.captions) return;
  const el = $("caption"); el.textContent = text; el.classList.add("on");
  clearTimeout(captionT); captionT = window.setTimeout(() => el.classList.remove("on"), 2200);
});
let captionT = 0;

// ---------- first-run hints ----------
const HINTS = [
  "Space pauses. You can still give orders while paused. Keys 1 to 5 set the speed.",
  "Panels can be dragged anywhere, docked to either edge, resized and collapsed. Settings › Interface saves layouts.",
  "Ctrl K searches everything: buildings, people, resources, technologies and screens.",
  "Hover anything to see what it is. Hold Shift for more. J opens it in the encyclopedia.",
  "Shift + drag on the map selects several people at once. Then click a resource to send them all.",
  "Can't afford a building yet? Place it anyway: it joins the build queue and goes up when the materials arrive.",
  "Ctrl Z undoes building, demolishing and job changes. F5 quick saves, F9 quick loads.",
  "The ◇ next to a resource pins it to the tracker, so you can watch it from anywhere.",
  "Seasons change the land: snow in winter, falling leaves in autumn. Night comes too.",
];
let hintsSeen: number[] = [];
try { hintsSeen = JSON.parse(localStorage.getItem("sts-hints-seen") ?? "[]"); } catch { /* ignore */ }
// v0.326: the first tip waits until the opening has settled (What now already says what to click)
let hintT = 150;
function nextHint(dt: number) {
  const box = $("hintbox");
  if (!settings.hints || screens.open || !box.hidden) return;
  hintT -= dt;
  if (hintT > 0) return;
  const i = HINTS.findIndex((_, k) => !hintsSeen.includes(k));
  if (i < 0) return;
  hintT = 50;
  box.innerHTML = `<span class="hk">Tip ${hintsSeen.length + 1} of ${HINTS.length}</span><p>${esc(HINTS[i])}</p><div class="row-gap"><button type="button" class="primary" data-hint="ok">Got it</button><button type="button" data-hint="off">Turn off tips</button></div>`;
  box.hidden = false;
  box.dataset.i = String(i);
}
$("hintbox").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-hint]");
  if (!b) return;
  hintsSeen.push(Number($("hintbox").dataset.i));
  try { localStorage.setItem("sts-hints-seen", JSON.stringify(hintsSeen)); } catch { /* ignore */ }
  if (b.dataset.hint === "off") set("hints", false);
  $("hintbox").hidden = true; uiSound("close");
});

// ---------- music and ambience follow what's happening ----------
function situation(): Situation {
  if (screens.page === "main") return "menu";
  if (view === "space" || view === "missions") return game.s.missions.length && view === "missions" ? "launch" : "space";
  if (view === "moon") return "moon";
  if (game.s.health < 30 || (game.s.log[0]?.c === "bad" && game.s.t - lastBad < 60)) return "danger";
  if (world().launches.length) return "launch";
  if (view === "tech" || view === "quests") return "research";
  if (env.light < 0.25) return "night";
  if (renderer.placing || hud.queue.length) return "building";
  if (Math.abs(env.timeOfDay - env.sunrise) < 0.04) return "dawn";
  if (Math.abs(env.timeOfDay - env.sunset) < 0.035) return "dusk";
  const d0 = game.s.deaths[0];
  if (d0 && game.s.t - d0.t < 3600) return "lament";
  if (env.weather === "storm" && env.intensity > 0.4) return "storm";
  if (env.weather === "snow" || (renderer.snowCover() > 0.5 && env.light > 0.4)) return "snow";
  if (env.weather === "rain" || env.weather === "storm" || env.weather === "fog") return "rain";
  if (view === "earth" && scape && (scape.industry ?? 0) >= 0.7 && game.era >= 2) return "works";
  if (view === "earth" && scape?.ripe && (env.season === 1 || env.season === 2)) return "harvest";
  if (view === "earth" && scape && scape.wild > 0.35) return "explore";
  return "day";
}
let lastBad = -999;

// ---------- boot ----------
function boot() {
  const latest = saves.latest();
  const p = latest ? readSave(latest.id) : null;
  start(p);
  // if local storage was wiped, bring saves back from the files in AppData
  void restoreFromFiles(saves, localStorage).then((n) => { if (n) { notes.push("system", `Recovered ${n} save${n === 1 ? "" : "s"} from your saves folder`, ""); if (screens.open) screens.render(); } });
  started = false; // nothing is running until the player picks from the main menu
  setSpeed(0); lastSpeed = 1;
  screens.show("main");
  renderBookmarks();
  fitTop();
  document.body.classList.toggle("classic", false);
  document.body.classList.toggle("empty", EMPTY);
  document.title = "Sticks to Stars";
}
installRipples();
// 2026-12-07 restart: the real Earth's data loads first (about 120 MB, a second or two from disk)
{
  const veil = document.createElement("div");
  veil.className = "earth-loading"; veil.textContent = "Loading the Earth…";
  document.body.appendChild(veil);
  void loadEarth().catch((e) => { console.error("world data", e); }).then(() => { veil.remove(); boot(); });
}
let fitQueued = false;
new ResizeObserver(() => { if (fitQueued) return; fitQueued = true; requestAnimationFrame(() => { fitQueued = false; fitTop(); hud?.panels.apply(); }); }).observe(document.querySelector(".topbar")!);
addEventListener("resize", () => { if (!renderer) return; fitTop(); renderer.resize(); solar.resize(); missions.resize(); hud.panels.apply(); });
addEventListener("pointerdown", unlockAudio);
(window as unknown as { __game: () => unknown }).__game = () => ({ techIds: () => TECHS.map((t) => t.id), game, colony, renderer, hud, solar, setView, setSpeed, history, saves, screens, env: () => env, setCal: (t: number) => { game.s.t = t; colony.refreshEnv(); } });

// ---------- loop: the colony always runs, whatever you are looking at ----------
let last = performance.now(), uiT = 0, sampleT = 0, frameAcc = 0, scapeT = 9;
let scape: Soundscape | undefined;
const INDUSTRY = new Set(["uraniummill", "furnace", "steelmill", "blastfurnace", "cokeoven", "steamengine", "workshop", "powerstation", "refinery", "chipfab", "cellhouse", "airsep", "ammoniaplant", "potline", "arcfurnace", "aluminaworks", "valveworks", "pharmacy"]);
/** v0.39: what the screen shows, for the ambience: water, woods, fire, game, the unknown, people */
function soundscape(w: World): Soundscape {
  const [x0, y0, x1, y1] = renderer.viewTiles();
  const step = Math.max(1, Math.floor((x1 - x0) / 40));
  let n = 0, water = 0, shore = 0, forest = 0, wild = 0;
  for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) {
    n++;
    if (!w.isSeen(x, y)) { wild++; continue; }
    const t = w.tileAt(x, y);
    if (t === Tile.Water) water++;
    else { if (t === Tile.Forest) forest++; if (w.tileAt(x + 1, y) === Tile.Water || w.tileAt(x - 1, y) === Tile.Water || w.tileAt(x, y + 1) === Tile.Water || w.tileAt(x, y - 1) === Tile.Water) shore++; }
  }
  const inView = (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const fires = w.buildings.filter((b) => ((b.kind === "campfire" && (!w.fire || w.fire.uid !== b.uid || w.fire.stage === "lit")) || b.kind === "kiln" || b.kind === "clamp" || b.kind === "furnace" || b.kind === "limekiln" || b.kind === "balloonfield") && inView(b.x, b.y)).length;
  let wild_fire = 0; for (const [i] of w.burning) if (inView(i % w.w, (i / w.w) | 0)) wild_fire++;
  const game = w.nodes.filter((nd) => (nd.type === "game") && nd.amount > 0 && inView(nd.x, nd.y) && w.isSeen(nd.x, nd.y)).length;
  const people = w.units.filter((u) => inView(u.x, u.y)).length;
  let industry = 0, mills = 0, rail = 0, mines = 0, smith = 0, herd = 0, looms = 0, ripe = 0, bees = 0, hum = 0;
  const busy = new Set(w.units.filter((u) => u.state === "station" && u.timer > 0 && u.building != null).map((u) => u.building));
  for (const b of w.buildings) {
    if (!inView(b.x, b.y)) continue;
    if (b.kind === "mineshaft" && busy.has(b.uid)) mines++;
    else if ((b.kind === "workshop" || b.kind === "smithy") && busy.has(b.uid)) smith++;
    else if (b.kind === "pasture") herd++;
    else if ((b.kind === "loomhouse" || b.kind === "potteryard") && busy.has(b.uid)) looms++;
    else if (b.kind === "farm" && b.field?.stage === "ripe") ripe++;
    else if (b.kind === "apiary" && w.nectarFlow > 0) bees++;
    else if ((b.kind === "fissionplant" || b.kind === "enrichmentplant") && busy.has(b.uid)) hum++;
    if (INDUSTRY.has(b.kind)) industry++;
    else if (b.kind === "waterwheel" || b.kind === "windmill") mills++;
    else if (b.kind === "engineshed") rail++;
  }
  const k = Math.max(1, n);
  return { water: water / k, shore: shore / k, forest: forest / k, wild: wild / k, fire: Math.min(1.4, fires * 0.6 + wild_fire * 0.08), game: Math.min(1, game * 0.5), people: Math.min(1, people / 4), industry: Math.min(1.5, industry * 0.35), mills: Math.min(1, mills * 0.5), rail: rail ? 1 : 0, mines: Math.min(1, mines * 0.6), smith: Math.min(1, smith * 0.6), herd: Math.min(1, herd * 0.6), looms: Math.min(1, looms * 0.6), blasting: w.game.has("blasting"), firesetting: w.game.has("fire_setting"), ripe, ice: w.surface === "earth" ? w.riverIce : 0, bees: Math.min(1, bees * 0.7), hum: Math.min(1, hum * 0.6), roof: EMPTY ? Math.min(1, w.buildings.filter((b) => SHELTER[b.kind] && !((b.work ?? 0) > 0) && inView(b.x, b.y)).length * 0.6) : 0 };
}
const SIM_DT = 1 / 60, MAX_STEPS = 14, SIM_BUDGET_MS = 10;
let simAcc = 0, skyT = 0, snow = 0, moonLit = 0;
const perf = { fps: 60, frameMs: 16, simMs: 0, steps: 0, behind: 0, drawMs: 0 };
function perfStats() { return { fps: Math.round(perf.fps), frameMs: +perf.frameMs.toFixed(2), simMs: +perf.simMs.toFixed(2), drawMs: +perf.drawMs.toFixed(2), steps: perf.steps, behind: perf.behind > 30 }; }
function renderPerf() {
  const el = $("perf");
  el.hidden = !settings.perfOverlay;
  if (el.hidden) return;
  const w = started ? world() : null;
  el.innerHTML = `<b>${Math.round(perf.fps)}</b> fps · frame ${perf.frameMs.toFixed(1)} ms<br>sim ${perf.simMs.toFixed(2)} ms · ${perf.steps} steps · draw ${perf.drawMs.toFixed(1)} ms<br>${w ? `${w.units.length} people · ${w.buildings.length} buildings · ${w.nodes.length} resources` : ""}${perf.behind > 30 ? `<br><span class="bad">Simulation can't keep up at this speed</span>` : ""}`;
}
// the job card: click a person and pick their job right there, beside them
let jobKey = "";
function jobPick() {
  let el = document.getElementById("jobpick");
  if (!el) {
    el = document.createElement("div"); el.id = "jobpick"; el.className = "jobpick"; el.hidden = true;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-pick]");
      const u = renderer.selected;
      if (!b || !u) return;
      if (b.dataset.pick === "x") { actions.select(null); return; }
      actions.setJob(u, b.dataset.pick || null);
      jobKey = "";
    });
  }
  const w = world(), u = renderer.selected;
  if (!u || !w.units.includes(u) || renderer.multi.size > 1 || view !== (w.surface === "moon" ? "moon" : "earth")) { el.hidden = true; jobKey = ""; return; }
  const jobs = w.jobsHere().filter((j) => !j.stations || j.stations.some((st) => game.s.builds[st]));
  const key = `${u.id}:${u.job}:${jobs.map((j) => j.id).join()}`;
  if (key !== jobKey) {
    jobKey = key;
    const cur = u.job ? JOB[u.job] : undefined;
    el.innerHTML = `<div class="jp-head"><b>${esc(u.name)}</b><span>${cur ? esc(cur.name) : "No job yet: pick one"}</span><button type="button" class="icon" data-pick="x" aria-label="Close">✕</button></div>
      <div class="jp-jobs">${jobs.map((j) => `<button type="button" class="jp-job ${u.job === j.id ? "on" : ""}" data-pick="${j.id}" data-tip="job:${j.id}"><span class="dot" style="background:${j.color}"></span>${esc(j.name)}</button>`).join("")}${u.job ? `<button type="button" class="jp-job stop" data-pick="">Stop work</button>` : ""}</div>`;
  }
  el.hidden = false;
  // beside the person, kept on screen
  const r = canvas.getBoundingClientRect(), cam = renderer.cam, z = cam.zoom;
  const sx = r.left + r.width / 2 + (renderer.ux(u) * T - cam.x) * z, sy = r.top + r.height / 2 + (renderer.uy(u) * T - cam.y) * z;
  const ew = el.offsetWidth, eh = el.offsetHeight;
  const left = Math.max(8, Math.min(innerWidth - ew - 8, sx + 22)), top = Math.max(70, Math.min(innerHeight - eh - 90, sy - eh / 2));
  el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

function frame(now: number) {
  requestAnimationFrame(frame);
  if (!game) { last = now; return; } // the Earth is still loading
  const fStart = performance.now();
  const cap = settings.frameCap;
  frameAcc += now - last;
  if (cap > 0 && frameAcc < 1000 / cap - 1) { last = now; return; }
  const dt = Math.min(0.1, frameAcc / 1000);
  frameAcc = 0;
  last = now;
  if (game) game.s.pace = settings.pace;
  const surface = view === "earth" || view === "moon";
  const running = started && !screens.open && speed > 0;

  // calendar: seasons, day and night, weather
  env = colony.env;
  game.s.year = env.year + 1 + env.yearFrac; // one clock: the calendar
  skyT -= dt;
  if (skyT <= 0) { skyT = 1; snow = snowCover({ t: game.s.t, seed: colony.earth.seed, loc: game.s.loc }); moonLit = moonlight(env.skyMs, env.lat, env.lon); }
  renderer.showNames = settings.showNames || altHeld;
  renderer.env = view === "earth" ? { season: env.season, seasonProgress: env.seasonProgress, light: env.light, weather: env.weather, intensity: env.intensity, timeOfDay: env.timeOfDay, sunrise: env.sunrise, sunset: env.sunset, snow, moon: moonLit } : null;

  if (surface && !screens.open && !palette.isOpen) {
    const pan = 600 * dt * settings.panSpeed / renderer.cam.zoom;
    const go = (x: number, y: number) => { renderer.hold(); renderer.cam.x += x; renderer.cam.y += y; };
    if (held.has("panUp")) go(0, -pan);
    if (held.has("panDown")) go(0, pan);
    if (held.has("panLeft")) go(-pan, 0);
    if (held.has("panRight")) go(pan, 0);
    if (held.has("zoomIn")) renderer.zoomAt(innerWidth / 2, innerHeight / 2, 1 + dt * 2 * settings.zoomSpeed);
    if (held.has("zoomOut")) renderer.zoomAt(innerWidth / 2, innerHeight / 2, 1 / (1 + dt * 2 * settings.zoomSpeed));
    if (settings.edgeScroll && mouse.inside && !down && document.hasFocus()) {
      const m = 10;
      if (mouse.x < m) go(-pan, 0); if (mouse.x > innerWidth - m) go(pan, 0);
      if (mouse.y < m) go(0, -pan); if (mouse.y > innerHeight - m) go(0, pan);
    }
    renderer.clampCamera();
    renderer.update(dt, !!down && dragged);
  }

  if (running) {
    const hadMoon = !!colony.moon;
    const badBefore = game.s.log[0];
    // fixed simulation steps, whatever the frame rate; never spend more than a slice of the frame on them
    simAcc += dt * speed;
    // at high warp each step covers more game time, so the step count per frame stays small
    const step = Math.min(0.5, Math.max(SIM_DT, speed / 600));
    const t0 = performance.now();
    let steps = 0;
    while (simAcc >= step && steps < MAX_STEPS && !game.s.over) {
      for (const s of [colony.earth, colony.moon]) if (s) for (const u of s.units) { u.px = u.x; u.py = u.y; }
      colony.tick(step); simAcc -= step; steps++;
      if (performance.now() - t0 > SIM_BUDGET_MS) break;
    }
    const behind = simAcc > step * 4;
    if (behind) simAcc = step * 4; // drop what we can't catch up on rather than spiral
    renderer.alpha = Math.min(1, simAcc / step);
    perf.simMs = perf.simMs * 0.9 + (performance.now() - t0) * 0.1; perf.steps = steps; perf.behind = behind ? perf.behind + 1 : 0;
    playtime += dt;
    if (game.s.log[0] !== badBefore && game.s.log[0]?.c === "bad") lastBad = game.s.t;
    if (started) watchConditions();
    if (!hadMoon && colony.moon) { wireSurvival(colony.moon); celebrate("A base on the Moon", "Your people live on another world", "green"); hud.rebuild(); notes.push("missions", "The Moon base is open", when(), { surface: "moon" }); }
    saveT += dt;
    // restart #11: an autosave every game day (and on quitting); the full game keeps its real-time autosave
    if (EMPTY) { const day = Math.floor(game.s.t / DAY); if (day !== savedDay) { if (savedDay >= 0) autosave(); savedDay = day; } }
    else if (settings.autosaveMinutes > 0 && saveT > settings.autosaveMinutes * 60) { saveT = 0; autosave(); }
    workQueue();
  }
  uiT += dt; sampleT += dt; scapeT += dt;
  if (warpTagT > 0) { warpTagT -= dt; if (warpTagT <= 0) $("warpwhy").hidden = true; }
  if (uiT > 0.25 && started) {
    uiT = 0;
    hud.refresh();
    tips.refresh();
    if (surface) renderFlights();
    if (view === "space") solar.refreshPanel();
    { const vt = $("vt-space"), open = skyMapOpen(game), t = open ? "Solar system" : "The sky ?"; if (vt.textContent !== t) { vt.textContent = t; vt.classList.toggle("unknown", !open); } }
    if (view === "missions") missions.refresh();
    if (view === "tech") tree.refresh();
    if (view === "quests") qtree.refresh();
    $("clock").innerHTML = `<span class="ck-y">Y${env.year + 1} · </span><b>${dateText(env)}</b> · ${hudClock(env)}<span class="ck-w"> · ${WEATHER_ICON[env.weather]} ${esc(tempText(game, env.kelvin))}</span>`;
    $("clock").dataset.tip = `text:Year ${env.year + 1}, ${env.dayOfMonth} ${MONTHS[env.month]} · ${env.seasonName} · ${WEATHER_NAME[env.weather]} · ${locationOf(game.s.loc).name} · ${clockTip(env)}. Click for the almanac (C)`;
    $("undobtn").toggleAttribute("disabled", !history.canUndo); $("undobtn").dataset.tip = `text:${history.canUndo ? `Undo: ${history.peekUndo()}` : "Nothing to undo"} (${pretty(keyFor("undo"))})`;
    $("redobtn").toggleAttribute("disabled", !history.canRedo); $("redobtn").dataset.tip = `text:${history.canRedo ? `Redo: ${history.peekRedo()}` : "Nothing to redo"} (${pretty(keyFor("redo"))})`;
    if (surface) renderBookmarks();
  }
  if (surface && started) jobPick();
  if (sampleT > 5 && running) { sampleT = 0; hud.sample(); }
  if (started) { listen(); nextHint(dt); }
  setMusicContext({ situation: situation(), era: game.era, season: env.season });
  if (scapeT > 1) { scapeT = 0; scape = view === "earth" && started && screens.page !== "main" ? soundscape(colony.earth) : undefined; }
  setAmbience({ near: scape, surface: screens.page === "main" ? "none" : view === "earth" ? "earth" : view === "moon" ? "moon" : "none", season: env.season, light: env.light, weather: env.weather, intensity: env.intensity, zoom: renderer.cam.zoom, sinceDawn: (env.timeOfDay - env.sunrise) * 24, region: EMPTY ? soundRegion(game.s.loc) : game.s.loc, windMs: EMPTY ? env.wind : undefined, herd: herdOf(game.s.loc, game.has("crop_exchange"))?.animal });
  if (surface) {
    if (running) workSounds(dt);
    const d0 = performance.now();
    renderer.draw(now);
    perf.drawMs = perf.drawMs * 0.9 + (performance.now() - d0) * 0.1;
    { const mp = hud.panels.get("minimap"); if (mp.st.open && !mp.st.collapsed) renderer.drawMinimap(mini); }
  }
  if (view === "space") solar.draw(dt, now);
  if (view === "missions") missions.draw(now);
  perf.frameMs = perf.frameMs * 0.9 + (performance.now() - fStart) * 0.1;
  if (dt > 0) perf.fps = perf.fps * 0.95 + (1 / dt) * 0.05;
}
setInterval(renderPerf, 500);

// ---------- crash safety ----------
let emergencyAt = 0;
installErrorHandlers((msg) => {
  notes.push("warning", `Something went wrong (${msg.slice(0, 80)}). The game kept going${started ? " and made an emergency save" : ""}. Settings › System › Copy debug info has the details.`, started ? when() : "");
  if (started && Date.now() - emergencyAt > 60_000) { emergencyAt = Date.now(); try { saves.write(null, "Emergency save", "manual", payload(), info()); } catch (e) { record("emergency save failed: " + (e as Error).message); } }
});

// ---------- updates ----------
let offered = "";
function offerUpdate(u: UpdateInfo) {
  if (offered === u.version) return;
  offered = u.version;
  notes.push("system", `Version ${u.version} is ready. Install it from Settings › System (it restarts the game and keeps your save).`, started ? when() : "", undefined, true);
  pendingUpdate = u;
}
let pendingUpdate: UpdateInfo | null = null;
async function installUpdate() {
  if (!pendingUpdate) return;
  if (started) autosave();
  notes.push("system", `Installing ${pendingUpdate.version}…`, started ? when() : "", undefined, true);
  try { await pendingUpdate.install(); } catch (e) { notes.push("warning", `The update didn't install: ${(e as Error).message}`, started ? when() : ""); }
}
if (canAutoUpdate() && settings.autoUpdate) setTimeout(() => { void checkForUpdate().then((u) => { if (u) offerUpdate(u); }); }, 4000);
const WEATHER_ICON: Record<string, string> = { clear: "☀", cloudy: "☁", rain: "☂", storm: "⚡", snow: "❄", fog: "≋" };
requestAnimationFrame(frame);
addEventListener("beforeunload", () => { if (started) autosave(); });
document.addEventListener("visibilitychange", () => applyVolumes());
addEventListener("focus", () => applyVolumes());

/** v0.119: the HUD clock reads only as well as the colony's best timekeeper */
function hudClock(env: Moment) { return readClock(bestClock(game.has).shows, env.timeOfDay, env.light > 0.3 && env.weather === "clear"); }
function clockTip(env: Moment) {
  const air = env.kelvin - 273.15, felt = windChill(air, env.wind ?? 0);
  return `${clockTip0(env)}${felt < air - 0.5 ? ` · Wind ${Math.round((env.wind ?? 0) * 3.6)} km/h: out in it, it feels like ${Math.round(felt)} °C` : ""}`;
}
function clockTip0(env: Moment) {
  const k = bestClock(game.has);
  if (!k.tech) return "Time told by the Sun's height: research sundials for the hour";
  return `Time told by ${k.name}${k.drift > 60 ? `, wandering about ${Math.round(k.drift / 60)} minutes a day` : k.drift >= 1 ? `, true to ${k.drift} seconds a day` : `, true to a fraction of a second a day`}${k.shows === 1 && !(env.light > 0.3 && env.weather === "clear") ? "; no shadow to read now" : ""}`;
}
