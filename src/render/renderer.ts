import { EMPTY } from "../core/mode";
import { LAY_MIN, LIGHT_TILES } from "../world/fire";
import { SHELTER } from "../world/shelter";
/** restart #7: how far along a building site is, 0..1 */
const siteProgress = (b: { kind: string; work?: number }) => SHELTER[b.kind] ? Math.max(0, Math.min(1, 1 - (b.work ?? 0) / SHELTER[b.kind].min)) : 1;
/** restart #7: the bare frame of a site: corner poles and a ridge going up as the work goes on */
function drawSiteFrame(c: CanvasRenderingContext2D, x: number, y: number, size: number, p: number) {
  const a = c.globalAlpha; c.globalAlpha = 1; c.strokeStyle = "#7a5634"; c.lineWidth = 1.6; c.lineCap = "round";
  const w = size * T, by = y + w - 3, h = 6 + 16 * p;
  c.beginPath(); c.moveTo(x + 5, by); c.lineTo(x + w / 2, by - h); c.lineTo(x + w - 5, by); c.moveTo(x + 9, by + 1); c.lineTo(x + w / 2, by - h + 2); c.stroke();
  c.fillStyle = "rgba(90,70,40,.35)"; c.beginPath(); c.ellipse(x + w / 2, by, w * 0.42, 3.5, 0, 0, 7); c.fill();
  c.globalAlpha = a;
}
// Draws the world onto the main canvas each frame.
import { predatorOf } from "../science/predators";
import { clayOf, kilnC, ware } from "../science/ceramics";
import { rankOf } from "../science/coal";
const COAL_TINT: Record<string, string> = { lignite: "#4a3a2a", subbituminous: "#2e2c2a", bituminous: "#24252a", anthracite: "#16181e" };
import { setCampProps, setHideFrame, setNutShell, setSundial, setFireSetting, setGrazer, setHerd, setHutStyle, setScript, type Tool } from "./sprites";
/** v0.111: what each trade carries (gatherers, hunters, woodcutters and miners get theirs from what they work) */
const JOB_TOOL: Record<string, Tool> = Object.fromEntries([
  ...["farmer", "gardener"].map((j) => [j, "hoe"]),
  ...["digger", "sanddigger", "panner"].map((j) => [j, "spade"]),
  ...["smith", "builder", "brickmaker", "tanner"].map((j) => [j, "hammer"]),
  ...["smelter", "lead", "copper", "tin", "bronze", "iron", "furnaceman", "openhearth", "thomas", "bessemer", "crucible", "puddling", "coker", "beehive", "charcoal", "collier", "limeburner", "lime", "saltboiler", "sugarboiler", "steelworker", "asher", "potman"].map((j) => [j, "poker"]),
  ["glassmaker", "blowpipe"],
  ...["scholar", "scribe", "thinker", "naturalist", "researcher", "lunarscientist", "chemist", "pharmacist"].map((j) => [j, "book"]),
  ["herder", "crook"], ["icecutter", "saw"],
  ...["engineer", "rocketeer", "engineman", "driller", "tubemaker", "operator"].map((j) => [j, "spanner"]),
  ...["gatherer", "forager"].map((j) => [j, "basket"]),
]);
import { mediumOf } from "../data/writing";
import { CROP } from "../data/crops";
import { ROCKS } from "../science/rocks";
import { BUILDING } from "../data/buildings";
import { JOB, type PlacedBuilding, type Unit, type World, SURVEY_CELL, roofTop } from "../world/world";
import { Tile } from "../world/map";
import { aquiferOf } from "../data/water";

export type Lens = "" | "rock" | "air" | "water" | "ground" | "timber";
export const LENSES: Lens[] = ["rock", "air", "water", "ground", "timber"];
/** durability class 1..5, green to red */
export const DURABILITY_COLOR = ["", "#2e9e4f", "#7cc24a", "#e2c84a", "#e08a3a", "#d0453a"];
import { drawBuilding, drawCart, drawCritter, drawGuy, drawLampPost, drawRod, drawDog, drawCat, drawBalloon, drawBiplane, drawNode, drawRocket, RESOURCE_COLOR, setScene, T } from "./sprites";
import { lampFor } from "../data/lighting";
import { ROADS } from "../data/roads";
import { faunaOf, floraOf, herdOf, hutOf, nutsOf, treesOf } from "../data/fauna";
import { CHUNK, CPX, TerrainChunks, tinted } from "./terrain";
import { earth } from "../world/earth";
import { tileToLatLon } from "../world/ground";
import { dpr, motionOK, settings } from "../core/settings";
import { STRUCTURE } from "../data/construction";

/** What the sky is doing, from the calendar. */

export interface Env { season: number; seasonProgress: number; light: number; weather: string; intensity: number; timeOfDay?: number; sunrise?: number; sunset?: number; /** snow on the ground, 0..1 */ snow?: number; /** moonlight at night, 0..1 */ moon?: number }
export interface Queued { kind: string; x: number; y: number }
interface Particle { x: number; y: number; vx: number; vy: number; r: number; s: number; c: number }

export interface Camera { x: number; y: number; zoom: number }

const SKIN = ["#e0b48f", "#c68d63", "#8d5a3b", "#f1c9a5", "#a8714b"];
const HAIR = ["#2b1d14", "#5a3a22", "#1c1c1c", "#a0662e", "#d9c08a"];

type RGB = [number, number, number];
const PALETTE: Record<"earth" | "moon", Record<number, RGB>> = {
  earth: { [Tile.Water]: [44, 92, 136], [Tile.Sand]: [214, 196, 140], [Tile.Grass]: [104, 150, 72], [Tile.Forest]: [74, 118, 56], [Tile.Hill]: [100, 132, 72] },
  // shadowed crater floor, dark mare, grey highland, bright ejecta, crater rim
  moon: { [Tile.Water]: [52, 54, 62], [Tile.Sand]: [96, 96, 102], [Tile.Grass]: [146, 146, 152], [Tile.Forest]: [178, 178, 184], [Tile.Hill]: [124, 122, 126] },
};
/** terrain is pre-painted at this many pixels per tile, then scaled up */
const TP_SMALL = 8;
/** 2026-12-07 restart: below this zoom the real Earth is drawn as a map (see drawFar); the far limit shows ~800 km */
const FAR_Z = 0.42, MIN_Z_REAL = 0.0018;
const TILE_M_R = 10;
/** pre-painted terrain pixels per tile: big real-Earth windows get fewer so the picture stays a sane size */
const tpOf = (w: { w: number }) => (w.w > 400 ? 2 : TP_SMALL);

/** v0.331: one mark per reason a building has stopped: ↑ output full, ⚡ no power, ° too cold a furnace, ~ season, ? inputs */
const STALL_GLYPH: Record<string, string> = { full: "↑", inputs: "?", power: "⚡", heat: "°", season: "~", flooded: "≈", exhausted: "×", noherd: "∅", tubes: "!" };

export class Renderer {
  cam: Camera;
  private terrain: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  hoverTile: { x: number; y: number } | null = null;
  /** restart #8: a tile What now pointed at, ringed for a few seconds */
  private pointAt: { x: number; y: number; at: number } | null = null;
  flashTile(x: number, y: number) { this.pointAt = { x, y, at: performance.now() }; }
  placing: string | null = null;
  /** road tool: "gravel", "paved" or "remove" */
  road: string | null = null;
  selected: Unit | null = null;
  selectedBuilding: PlacedBuilding | null = null;
  /** people picked with drag-select */
  multi = new Set<Unit>();
  /** selection rectangle in screen px while dragging */
  dragBox: { x0: number; y0: number; x1: number; y1: number } | null = null;
  /** buildings waiting in the build queue */
  queued: Queued[] = [];
  env: Env | null = null;
  /** zoom eases toward this, keeping the point under the cursor still */
  private zoomGoal = 0;
  private zoomAnchor = { x: 0, y: 0 };
  /** camera glides here (centering on someone, bookmarks) */
  private glide: { x: number; y: number } | null = null;
  vel = { x: 0, y: 0 };
  /** the camera keeps this person in view until you move it */
  followUnit: Unit | null = null;
  showNames = false;
  private parts: Particle[] = [];
  private flash = 0;
  /** v0.96: the lightning strike being drawn, and when it was first seen */
  private seenBolt?: World["bolt"];
  /** v0.102: a satellite burning up: how many have, and when the last streak began */
  private seenReentry = -1;
  private reentryAt = -1e9;
  private boltAt = 0;
  private softs = new Map<World, HTMLCanvasElement>();
  private snows = new Map<World, HTMLCanvasElement>();

  private cams = new Map<World, Camera>();
  private terrains = new Map<World, HTMLCanvasElement>();

  constructor(private canvas: HTMLCanvasElement, private world: World) {
    this.ctx = canvas.getContext("2d")!;
    this.cam = this.camFor(world);
    this.terrain = this.terrainFor(world);
  }

  get current() { return this.world; }

  /** Switch which surface is shown. Each keeps its own camera. */
  setWorld(w: World) {
    if (w === this.world) return;
    this.world = w;
    this.cam = this.camFor(w);
    this.terrain = this.terrainFor(w);
    this.placing = null;
    this.selected = null;
    this.selectedBuilding = null;
    this.multi.clear();
    this.zoomGoal = 0; this.glide = null; this.vel = { x: 0, y: 0 };
  }

  /** Zoom toward a screen point, eased. */
  zoomAt(sx: number, sy: number, factor: number) {
    const base = this.zoomGoal || this.cam.zoom;
    this.zoomGoal = Math.max(this.world.real ? MIN_Z_REAL : 0.6, Math.min(3, base * factor));
    this.zoomAnchor = { x: sx, y: sy };
    if (!motionOK()) this.stepZoom(1);
  }
  /** Move the camera smoothly to a tile position. */
  lookAt(tx: number, ty: number) {
    this.glide = { x: tx * T, y: ty * T };
    this.vel = { x: 0, y: 0 };
    if (!motionOK()) { this.cam.x = this.glide.x; this.cam.y = this.glide.y; this.glide = null; this.clampCamera(); }
  }
  private stepZoom(k: number) {
    if (!this.zoomGoal) return;
    const before = this.toWorld(this.zoomAnchor.x, this.zoomAnchor.y);
    // v0.200: ease in log space, so zooming in and out feel the same speed
    this.cam.zoom = Math.exp(Math.log(this.cam.zoom) + (Math.log(this.zoomGoal) - Math.log(this.cam.zoom)) * k);
    if (Math.abs(this.cam.zoom - this.zoomGoal) < 0.002) { this.cam.zoom = this.zoomGoal; this.zoomGoal = 0; }
    const after = this.toWorld(this.zoomAnchor.x, this.zoomAnchor.y);
    this.cam.x += before.x - after.x; this.cam.y += before.y - after.y;
    this.clampCamera();
  }
  /** Eased zoom, glide and pan inertia. Call once a frame. */
  update(dt: number, dragging: boolean) {
    const k = 1 - Math.exp(-dt * 10);
    this.stepZoom(k);
    if (this.followUnit) {
      const u = this.followUnit;
      if (!this.world.units.includes(u)) this.followUnit = null;
      else { this.cam.x += (this.ux(u) * T - this.cam.x) * k * 0.6; this.cam.y += (this.uy(u) * T - this.cam.y) * k * 0.6; this.clampCamera(); }
    } else if (this.glide) {
      this.cam.x += (this.glide.x - this.cam.x) * k * 0.55; this.cam.y += (this.glide.y - this.cam.y) * k * 0.55;
      if (Math.hypot(this.glide.x - this.cam.x, this.glide.y - this.cam.y) < 1) this.glide = null;
      this.clampCamera();
    } else if (!dragging && motionOK() && Math.hypot(this.vel.x, this.vel.y) > 1) {
      this.cam.x += this.vel.x * dt; this.cam.y += this.vel.y * dt;
      const f = Math.exp(-dt * 5); this.vel.x *= f; this.vel.y *= f;
      this.clampCamera();
    }
  }
  /** Stop gliding when the player takes over. */
  hold() { this.glide = null; this.vel = { x: 0, y: 0 }; this.followUnit = null; }
  /** Cameras for saving: one per surface. */
  camsOut(): Record<string, Camera> { const o: Record<string, Camera> = {}; for (const [w, c] of this.cams) o[w.surface] = { ...c }; return o; }
  camIn(w: World, c?: Camera) { if (!c) return; const cam = this.camFor(w); Object.assign(cam, c); if (w === this.world) this.clampCamera(); }

  private camFor(w: World) {
    let c = this.cams.get(w);
    if (!c) { c = { x: (w.camp.x + 1) * T, y: (w.camp.y + 1) * T, zoom: 1.6 }; this.cams.set(w, c); }
    return c;
  }
  private chunks = new Map<World, TerrainChunks>();
  /** the detailed ground, painted a chunk at a time as it comes into view (within a time budget per frame) */
  private drawChunks(c: CanvasRenderingContext2D, w: World, x0: number, y0: number, x1: number, y1: number) {
    let tc = this.chunks.get(w);
    if (!tc) { tc = new TerrainChunks(w); this.chunks.set(w, tc); }
    const start = performance.now(), budget = this.firstChunks ? 400 : 10;
    const cx0 = Math.floor(x0 / CHUNK), cx1 = Math.min(tc.cols - 1, Math.floor((x1 - 1) / CHUNK)), cy0 = Math.floor(y0 / CHUNK), cy1 = Math.min(tc.rows - 1, Math.floor((y1 - 1) / CHUNK));
    // nearest the middle first
    const mx = (cx0 + cx1) / 2, my = (cy0 + cy1) / 2, list: [number, number][] = [];
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) list.push([cx, cy]);
    list.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
    let missing = 0;
    // v0.130: zoomed out, draw from a smaller copy of each chunk: shrinking a full 768-pixel chunk every frame was most of the frame time
    const pxTile = Math.abs(c.getTransform().a) * T;
    const level = pxTile * 4 <= CPX ? 2 : pxTile * 2 <= CPX ? 1 : 0;
    for (const [cx, cy] of list) {
      let cv = tc.get(cx, cy);
      if (!cv && (tc.threaded || performance.now() - start < budget)) cv = tc.request(cx, cy);
      if (!cv) { missing++; continue; }
      const src = level ? this.mipOf(cv, level) : cv;
      c.drawImage(src, 0, 0, src.width, src.height, cx * CHUNK * T, cy * CHUNK * T, (cv.width / CPX) * T, (cv.height / CPX) * T);
    }
    if (!missing) this.firstChunks = false;
  }
  private firstChunks = true;
  private mips = new WeakMap<object, (HTMLCanvasElement | undefined)[]>();
  /** a chunk scaled down by 2^level, made once and kept as long as the chunk is */
  private mipOf(cv: CanvasImageSource & { width: number; height: number }, level: number): CanvasImageSource & { width: number; height: number } {
    let m = this.mips.get(cv);
    if (!m) { m = []; this.mips.set(cv, m); }
    if (m[level]) return m[level]!;
    const from = level > 1 ? this.mipOf(cv, level - 1) : cv;
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(from.width / 2)); out.height = Math.max(1, Math.round(from.height / 2));
    const oc = out.getContext("2d")!; oc.imageSmoothingEnabled = true; oc.imageSmoothingQuality = "high";
    oc.drawImage(from, 0, 0, out.width, out.height);
    m[level] = out;
    return out;
  }
  private terrainFor(w: World) {
    let t = this.terrains.get(w);
    if (!t) { t = this.paintTerrain(w); this.terrains.set(w, t); }
    return t;
  }

  private paintTerrain(w: World) {
    const W = w.w, H = w.h, pal = PALETTE[w.surface], TP = tpOf(w);
    // 1px per tile, then scaled up smoothly so biomes blend
    const soft = document.createElement("canvas");
    soft.width = W; soft.height = H;
    const sc = soft.getContext("2d")!;
    const img = sc.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const [r, g, b] = w.tint ? tinted(pal[w.tiles[i]] as [number, number, number], w.tiles[i], w.tint[i]) : pal[w.tiles[i]];
      const k = 0.9 + w.shade[i] * 0.18;
      img.data[i * 4] = r * k; img.data[i * 4 + 1] = g * k; img.data[i * 4 + 2] = b * k; img.data[i * 4 + 3] = 255;
    }
    sc.putImageData(img, 0, 0);
    this.softs.set(w, soft);
    const cv = document.createElement("canvas");
    cv.width = W * TP; cv.height = H * TP;
    const c = cv.getContext("2d")!;
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    c.drawImage(soft, 0, 0, W, H, 0, 0, W * TP, H * TP);
    if (TP < 4) return cv; // the big real-Earth window: the detailed chunks carry the grain
    const rand = mulberry(w.seed);
    const k = TP / T;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = w.tiles[y * W + x];
      if (w.surface === "moon") {
        // pebbles and tiny craters
        if (rand() < 0.25) { c.fillStyle = "rgba(60,60,66,.45)"; c.beginPath(); c.arc(x * TP + rand() * TP, y * TP + rand() * TP, 0.6 + rand() * 1.4, 0, 7); c.fill(); }
        if (t === Tile.Hill) { c.fillStyle = "rgba(220,220,226,.25)"; c.fillRect(x * TP + rand() * TP, y * TP + rand() * TP, 2, 1); }
      } else if (t === Tile.Grass || t === Tile.Forest) {
        for (let i = 0; i < 3; i++) {
          c.strokeStyle = t === Tile.Forest ? "rgba(40,80,30,.45)" : "rgba(150,190,100,.4)"; c.lineWidth = 0.6;
          const px = x * TP + rand() * TP, py = y * TP + rand() * TP;
          c.beginPath(); c.moveTo(px, py); c.lineTo(px + (rand() - 0.5) * 3 * k, py - (3 + rand() * 3) * k); c.stroke();
        }
      } else if (t === Tile.Hill) {
        for (let i = 0; i < 2; i++) { c.fillStyle = "rgba(90,86,76,.5)"; c.fillRect(x * TP + rand() * TP, y * TP + rand() * TP, 1, 1); }
      }
    }
    return cv;
  }

  /** v0.131: the canvas's box, measured once a frame: asking the page for it after the HUD has changed forces a layout each time */
  private rectCache?: DOMRect;
  rect() { return (this.rectCache ??= this.canvas.getBoundingClientRect()); }
  resize() {
    this.rectCache = undefined;
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.round(r.width * dpr());
    this.canvas.height = Math.round(r.height * dpr());
  }

  /** Roads and worn paths, joined to their neighbours. */
  private drawRoads(c: CanvasRenderingContext2D, w: World, x0: number, y0: number, x1: number, y1: number) {
    const W = w.w, R = w.roads;
    const paths = new Map<number, Path2D>(), dots: [number, number][] = [], marks: [number, number, number][] = [];
    for (let pass = 0; pass < 2; pass++) for (let y = Math.max(0, y0); y < Math.min(w.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) {
      const r = R[y * W + x];
      if (!r) continue;
      const k = ROADS[r], cx = (x + 0.5) * T, cy = (y + 0.5) * T;
      if (k.bridge) {
        // deck across the whole tile, planks or stones or girders
        if (pass === 0) { c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(x * T + 2, y * T + 4, T - 2, T - 2); continue; }
        c.fillStyle = k.color; c.fillRect(x * T, y * T + 3, T, T - 6);
        c.fillStyle = k.edge;
        if (r === 4) for (let i = 0; i < 4; i++) c.fillRect(x * T + i * (T / 4), y * T + 3, 1, T - 6);
        else if (r === 5) { c.beginPath(); c.arc(cx, y * T + T + 2, T * 0.42, Math.PI, 0); c.fill(); }
        else { c.fillRect(x * T, y * T + 3, T, 2); c.fillRect(x * T, y * T + T - 5, T, 2); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x * T + i * T / 3, y * T + 5); c.lineTo(x * T + (i + 1) * T / 3, y * T + T - 5); c.lineWidth = 1.5; c.strokeStyle = k.edge; c.stroke(); } }
        continue;
      }
      if (k.rail === "canal") {
        // v0.84: a clay-lined channel toward each canal neighbour and into the river it is fed from, towpath edges either side
        const nb = [[1, 0], [0, 1], [-1, 0], [0, -1]].filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < W && ny < w.h && (ROADS[R[ny * W + nx]]?.rail === "canal" || w.tileAt(nx, ny) === 0); });
        const dirs = nb.length ? nb : [[1, 0]];
        for (const [dx, dy] of dirs) {
          const ex = cx + dx * T / 2, ey = cy + dy * T / 2;
          c.lineCap = "round";
          if (pass === 0) { c.strokeStyle = "#8a7a5e"; c.lineWidth = T * 0.74; c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke(); continue; }
          c.strokeStyle = "#3f6f96"; c.lineWidth = T * 0.46; c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke();
          c.strokeStyle = `rgba(200,225,245,${0.18 + 0.08 * Math.sin(performance.now() / 650 + x + y)})`; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - dy * 3, cy + dx * 3); c.lineTo(ex - dy * 3, ey + dx * 3); c.stroke();
        }
        continue;
      }
      if (k.rail) {
        // ballast, then sleepers and two rails toward each rail neighbour
        const nb = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]].filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; const o = ROADS[R[ny * W + nx]]?.rail; return nx >= 0 && ny >= 0 && nx < W && ny < w.h && !!o && o !== "canal"; });
        const dirs = nb.length ? nb : [[1, 0]];
        for (const [dx, dy] of dirs) {
          const len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, px = -uy, py = ux, ex = cx + dx * T / 2, ey = cy + dy * T / 2;
          if (pass === 0) { c.strokeStyle = k.rail === "steel" ? "#7a766c" : "#6e624e"; c.lineWidth = T * 0.5; c.lineCap = "round"; c.beginPath(); c.moveTo(cx, cy); c.lineTo(ex, ey); c.stroke(); continue; }
          c.strokeStyle = "#5a3e28"; c.lineWidth = 2.5; c.lineCap = "butt";
          for (let s = 0.15; s < 0.55 * len; s += 0.3) { const sx = cx + ux * s * T, sy = cy + uy * s * T; c.beginPath(); c.moveTo(sx - px * T * 0.2, sy - py * T * 0.2); c.lineTo(sx + px * T * 0.2, sy + py * T * 0.2); c.stroke(); }
          c.strokeStyle = k.rail === "steel" ? "#c8ccd4" : "#9a7a52"; c.lineWidth = 1.4;
          for (const o of [-0.12, 0.12]) { c.beginPath(); c.moveTo(cx + px * T * o, cy + py * T * o); c.lineTo(ex + px * T * o, ey + py * T * o); c.stroke(); }
        }
        continue;
      }
      // plain roads and worn paths: gathered into one stroke per kind, so overlaps don't darken into beads
      const key = pass * 64 + r;
      let p = paths.get(key);
      if (!p) { p = new Path2D(); paths.set(key, p); }
      p.moveTo(cx, cy); p.lineTo(cx + 0.01, cy);
      const road = (nx: number, ny: number) => nx >= 0 && ny >= 0 && nx < W && ny < w.h && !!R[ny * W + nx] && !ROADS[R[ny * W + nx]].bridge && !ROADS[R[ny * W + nx]].rail;
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
        const nx = x + dx, ny = y + dy;
        if (!road(nx, ny)) continue;
        // a diagonal only where there's no corner already joining them, so paths don't cross-hatch
        if (dx && dy && (road(x + dx, y) || road(x, y + dy))) continue;
        p.moveTo(cx, cy); p.lineTo(cx + dx * T, cy + dy * T);
      }
      if (pass === 1 && r === 3) dots.push([cx, cy]);
      if (pass === 1 && (r === 9 || r === 11)) marks.push([cx, cy, r]);
    }
    c.lineCap = "round"; c.lineJoin = "round";
    for (const [key, p] of [...paths].sort((a, b) => a[0] - b[0])) {
      const pass = key >= 64 ? 1 : 0, r = key % 64, k = ROADS[r];
      c.strokeStyle = pass === 0 ? k.edge : k.color; c.lineWidth = ((r === 1 ? 0.22 : 0.34) * T + (pass === 0 ? 2 : 0)) * 2;
      c.stroke(p);
    }
    c.fillStyle = "rgba(90,80,70,.25)";
    for (const [cx, cy] of dots) { c.fillRect(cx - 4, cy - 1, 3, 2); c.fillRect(cx + 1, cy + 2, 3, 2); }
    // v0.65: a painted centre dash on asphalt, plank joints on timber trackways
    for (const [cx, cy, r] of marks) {
      if (r === 9) { c.fillStyle = "rgba(240,230,200,.7)"; c.fillRect(cx - 3, cy - 0.5, 6, 1); }
      else { c.fillStyle = "rgba(60,40,20,.45)"; for (const d of [-6, 0, 6]) c.fillRect(cx + d - 0.5, cy - 5, 1, 10); }
    }
    c.lineJoin = "miter";
    c.lineCap = "butt";
  }

  /** v0.91: map lenses (V cycles): the rock under the soil, the air, ground water, what the ground carries, the woods */
  lens: Lens = "";
  get geology() { return this.lens === "rock"; }
  private airGrid?: { at: number; x0: number; y0: number; x1: number; y1: number; v: Float32Array };
  private drawLens(c: CanvasRenderingContext2D, w: World, x0: number, y0: number, x1: number, y1: number) {
    const L = this.lens;
    if (L === "timber") {
      for (const n of w.nodes) {
        if (n.type !== "tree" || n.amount < 1 || n.x < x0 || n.x >= x1 || n.y < y0 || n.y >= y1 || !w.isRevealed(n)) continue;
        const wd = w.woodOf(n);
        c.fillStyle = DURABILITY_COLOR[wd.durability]; c.globalAlpha = 0.75;
        c.beginPath(); c.ellipse((n.x + 0.5 + n.ox) * T, (n.y + 0.9 + n.oy) * T, 11, 5, 0, 0, 7); c.fill();
      }
      c.globalAlpha = 1;
      return;
    }
    let grid: Float32Array | undefined;
    if (L === "air") {
      const g = this.airGrid, now = performance.now();
      if (!g || now - g.at > 700 || g.x0 !== x0 || g.y0 !== y0 || g.x1 !== x1 || g.y1 !== y1) {
        const v = new Float32Array((x1 - x0) * (y1 - y0));
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) v[(y - y0) * (x1 - x0) + (x - x0)] = w.airAt(x, y);
        this.airGrid = { at: now, x0, y0, x1, y1, v };
      }
      grid = this.airGrid!.v;
    }
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * w.w + x;
      if (!w.seen[i]) continue;
      let col = "";
      if (L === "air") {
        const v = grid![(y - y0) * (x1 - x0) + (x - x0)];
        if (v < 20) continue;
        const k = Math.min(1, Math.log10(v / 20) / 2);
        col = `hsla(${Math.round(55 - 50 * k)},${70 + 10 * k}%,${50 - 22 * k}%,${0.18 + 0.42 * k})`;
      } else if (L === "water") {
        if (w.tiles[i] === Tile.Water) continue;
        const d = w.distToWater(x, y) <= 2 ? 2 : aquiferOf(w.rockAt(x, y)).depth;
        col = `rgba(60,140,230,${Math.max(0.08, 0.6 - d / 45)})`;
      } else if (L === "ground") {
        if (w.tiles[i] === Tile.Water) continue;
        const k = Math.max(0, Math.min(1, Math.log10(w.bearingAt(x, y) / 75) / Math.log10(10000 / 75)));
        col = `hsla(${Math.round(k * 120)},75%,${42 - 8 * Math.abs(k - 0.5)}%,.62)`;
      }
      c.fillStyle = col; c.fillRect(x * T, y * T, T, T);
    }
  }
  private geos = new Map<World, HTMLCanvasElement>();
  /** Rock types as flat colors with soft edges. Painted once per world. */
  private geologyFor(w: World) {
    let cv = this.geos.get(w);
    if (cv) return cv;
    const W = w.w, H = w.h, TP = tpOf(w);
    const small = document.createElement("canvas"); small.width = W; small.height = H;
    const sc = small.getContext("2d")!, img = sc.createImageData(W, H);
    const rgb = ROCKS.map((r) => [1, 3, 5].map((i) => parseInt(r.color.slice(i, i + 2), 16)));
    for (let i = 0; i < W * H; i++) { const [r, g, b] = rgb[w.rock[i]] ?? [128, 128, 128]; img.data[i * 4] = r; img.data[i * 4 + 1] = g; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255; }
    sc.putImageData(img, 0, 0);
    cv = document.createElement("canvas"); cv.width = W * TP; cv.height = H * TP;
    const c = cv.getContext("2d")!; c.imageSmoothingEnabled = true; c.drawImage(small, 0, 0, W * TP, H * TP);
    this.geos.set(w, cv);
    return cv;
  }

  /** Snow cover for winter: white with drifts, icy water. Painted once per world. */
  private snowFor(w: World) {
    let cv = this.snows.get(w);
    if (cv) return cv;
    const S = 1, W = w.w, H = w.h, TP = tpOf(w);
    cv = document.createElement("canvas"); cv.width = W * S; cv.height = H * S;
    const c = cv.getContext("2d")!;
    const img = c.createImageData(W * S, H * S), rand = mulberry(w.seed ^ 0x5eed);
    for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) {
      const t = w.tiles[Math.floor(y / S) * W + Math.floor(x / S)], i = (y * W * S + x) * 4;
      const water = t === Tile.Water;
      const drift = 0.75 + 0.25 * Math.sin(x * 0.5 + Math.sin(y * 0.3) * 2) * Math.cos(y * 0.4) + rand() * 0.05;
      img.data[i] = water ? 200 : 240; img.data[i + 1] = water ? 225 : 244; img.data[i + 2] = water ? 240 : 250;
      img.data[i + 3] = Math.round(255 * (water ? 0.6 : Math.min(1, 0.82 + (drift - 0.75) * 0.5)));
    }
    c.putImageData(img, 0, 0);
    const big = document.createElement("canvas"); big.width = W * TP; big.height = H * TP;
    const bc = big.getContext("2d")!; bc.imageSmoothingEnabled = true; bc.drawImage(cv, 0, 0, W * TP, H * TP);
    this.snows.set(w, big);
    return big;
  }

  /** How much snow lies on the ground, 0..1, from the season. */
  snowCover() {
    const e = this.env;
    if (!e || this.world.surface !== "earth") return 0;
    if (e.snow != null) return e.snow; // from the real weather of the last few weeks
    if (e.season === 3) return Math.min(1, e.seasonProgress * 4) * (e.seasonProgress > 0.85 ? (1 - e.seasonProgress) / 0.15 * 0.6 + 0.4 : 1);
    if (e.season === 0 && e.seasonProgress < 0.12) return 0.4 * (1 - e.seasonProgress / 0.12);
    return 0;
  }

  /** v0.55: the part of the world the minimap shows: what has been seen, with a margin, grown as people explore */
  private mmBox?: { v: number; w: World; x: number; y: number; bw: number; bh: number };
  private minimapBox(aspect: number) {
    const w = this.world;
    if (this.mmBox && this.mmBox.v === w.seenVersion && this.mmBox.w === w) return this.mmBox;
    let x0 = w.w, y0 = w.h, x1 = 0, y1 = 0;
    if (w.seenCount >= w.seen.length) { x0 = 0; y0 = 0; x1 = w.w; y1 = w.h; }
    else for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) if (w.seen[y * w.w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) { x0 = 0; y0 = 0; x1 = w.w; y1 = w.h; }
    // a margin of the unknown around it, at least 40 tiles across, and the canvas's shape
    let bw = Math.max(40, x1 - x0 + 16), bh = Math.max(40 / aspect, y1 - y0 + 16);
    if (bw / bh > aspect) bh = bw / aspect; else bw = bh * aspect;
    bw = Math.min(bw, w.w); bh = Math.min(bh, w.h);
    const x = Math.max(0, Math.min(w.w - bw, (x0 + x1) / 2 - bw / 2)), y = Math.max(0, Math.min(w.h - bh, (y0 + y1) / 2 - bh / 2));
    this.mmBox = { v: w.seenVersion, w, x, y, bw, bh };
    return this.mmBox;
  }
  /** The small overview map. Returns nothing; clicks are mapped with minimapToWorld. */
  drawMinimap(cv: HTMLCanvasElement) {
    const w = this.world, soft = this.softs.get(w);
    const c = cv.getContext("2d")!, W = cv.width, H = cv.height;
    const box = this.minimapBox(W / H), sx = W / box.bw, sy = H / box.bh, ox = box.x, oy = box.y;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#0b0d14"; c.fillRect(0, 0, W, H);
    // the terrain picture is a fixed number of pixels per tile, so crop it by the same fraction
    if (soft) { c.imageSmoothingEnabled = true; const kx = soft.width / w.w, ky = soft.height / w.h; c.drawImage(soft, ox * kx, oy * ky, box.bw * kx, box.bh * ky, 0, 0, W, H); }
    const snow = this.snowCover();
    if (snow > 0) { c.globalAlpha = snow * 0.6; c.fillStyle = "#eef2f8"; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (w.seenCount < w.seen.length) { c.imageSmoothingEnabled = true; const FS = this.fogScale(w); c.drawImage(this.fogFor(w), ox * FS, oy * FS, box.bw * FS, box.bh * FS, 0, 0, W, H); }
    for (const b of w.buildings) { const s = BUILDING[b.kind].size; c.fillStyle = "#e9a23b"; c.fillRect((b.x - ox) * sx, (b.y - oy) * sy, Math.max(2, s * sx), Math.max(2, s * sy)); }
    for (const u of w.units) { c.fillStyle = u.job ? "#ffffff" : "#ff6b5b"; c.fillRect((u.x - ox) * sx - 1, (u.y - oy) * sy - 1, 2.5, 2.5); }
    const r = this.rect(), z = this.cam.zoom;
    const vw = r.width / z / T, vh = r.height / z / T;
    c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 1;
    c.strokeRect((this.cam.x / T - vw / 2 - ox) * sx, (this.cam.y / T - vh / 2 - oy) * sy, vw * sx, vh * sy);
  }
  minimapToWorld(cv: HTMLCanvasElement, mx: number, my: number) {
    const r = cv.getBoundingClientRect(), box = this.minimapBox(cv.width / cv.height);
    return { x: box.x + ((mx - r.left) / r.width) * box.bw, y: box.y + ((my - r.top) / r.height) * box.bh };
  }

  /** A small picture of the current view for the saves page. */
  thumbnail() {
    try {
      const cv = document.createElement("canvas"); cv.width = 192; cv.height = 112;
      const c = cv.getContext("2d")!;
      const W = this.canvas.width, H = this.canvas.height, k = Math.min(W / 192, H / 112);
      c.drawImage(this.canvas, (W - 192 * k) / 2, (H - 112 * k) / 2, 192 * k, 112 * k, 0, 0, 192, 112);
      return cv.toDataURL("image/jpeg", 0.7);
    } catch { return undefined; }
  }

  /** screen px (CSS) -> world px */
  toWorld(sx: number, sy: number) {
    const z = this.cam.zoom, d = this.canvas.width / Math.max(1, this.rect().width) || dpr();
    const w = this.canvas.width / d, h = this.canvas.height / d;
    return { x: (sx - w / 2) / z + this.cam.x, y: (sy - h / 2) / z + this.cam.y };
  }

  /** the tiles on screen now: [x0, y0, x1, y1] */
  viewTiles() {
    const r = this.rect(), a = this.toWorld(0, 0), b = this.toWorld(r.width, r.height);
    return [Math.max(0, Math.floor(a.x / T)), Math.max(0, Math.floor(a.y / T)), Math.min(this.world.w - 1, Math.ceil(b.x / T)), Math.min(this.world.h - 1, Math.ceil(b.y / T))];
  }

  clampCamera() {
    this.cam.zoom = Math.max(this.world.real ? MIN_Z_REAL : 0.6, Math.min(3, this.cam.zoom));
    if (this.world.real) return; // no edge: the window follows the camera
    this.cam.x = Math.max(0, Math.min(this.world.w * T, this.cam.x));
    this.cam.y = Math.max(0, Math.min(this.world.h * T, this.cam.y));
  }

  /** 2026-12-07 restart: keep the real-Earth window round the view, and forget what was painted when it moves */
  private seenWindow = new Map<World, number>();
  private followWindow(w: World) {
    // far out the overview map does the work; the detailed window catches up once you zoom back in
    const sh = this.cam.zoom >= 0.12 ? w.follow(this.cam.x / T, this.cam.y / T) : null;
    if (sh) {
      this.cam.x -= sh.dx * T; this.cam.y -= sh.dy * T;
      if (this.glide) { this.glide.x -= sh.dx * T; this.glide.y -= sh.dy * T; }
    }
    if (this.seenWindow.get(w) !== w.windowVersion) {
      if (this.seenWindow.has(w)) { this.terrains.delete(w); this.chunks.delete(w); this.softs.delete(w); this.snows.delete(w); this.geos.delete(w); this.terrain = this.terrainFor(w); }
      this.seenWindow.set(w, w.windowVersion);
    }
  }

  draw(time: number) {
    this.rectCache = undefined;
    this.look = undefined;
    this.followWindow(this.world);
    const c = this.ctx, w = this.world, g = w.game, cam = this.cam;
    const t = time / 1000;
    const dpr = this.canvas.width / Math.max(1, this.rect().width) || 1;
    const W = this.canvas.width, H = this.canvas.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const moon = w.surface === "moon";
    c.fillStyle = moon ? "#05060a" : "#1d3f5e"; c.fillRect(0, 0, W, H);
    if (moon) for (let i = 0; i < 120; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + ((i * 37) % 7) / 10})`; c.fillRect((i * 997) % W, (i * 631) % H, 1.5, 1.5); }
    const z = cam.zoom * dpr;
    // v0.74: the ground shakes in an earthquake
    const sh = w.shake > 0 && motionOK() ? Math.min(1, w.shake) * 5 * z : 0, sx = sh ? (Math.random() - 0.5) * sh : 0, sy = sh ? (Math.random() - 0.5) * sh : 0;
    c.setTransform(z, 0, 0, z, W / 2 - cam.x * z + sx, H / 2 - cam.y * z + sy);
    c.imageSmoothingEnabled = true;

    // 2026-12-07 restart: zoomed out over the real Earth, a calmer map view (see drawFar)
    if (w.real && cam.zoom < FAR_Z) { this.drawFar(c, w, W, H, z); return; }

    // visible area in tiles
    const MW = w.w;
    const x0 = Math.max(0, Math.floor((cam.x - W / 2 / z) / T) - 2), x1 = Math.min(w.w, Math.ceil((cam.x + W / 2 / z) / T) + 2);
    const y0 = Math.max(0, Math.floor((cam.y - H / 2 / z) / T) - 2), y1 = Math.min(w.h, Math.ceil((cam.y + H / 2 / z) / T) + 3);
    { const TP = tpOf(w); c.drawImage(this.terrain, x0 * TP, y0 * TP, (x1 - x0) * TP, (y1 - y0) * TP, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T); }
    if (settings.detailedGround !== false) this.drawChunks(c, w, x0, y0, x1, y1);

    // water: glints that drift with the wind, foam lapping at the shore, and now and then a fish
    const wind = !this.env ? 1 : this.env.weather === "storm" ? 3 : this.env.weather === "rain" ? 1.6 : this.env.weather === "cloudy" || this.env.weather === "snow" ? 1.1 : 0.6;
    setHutStyle(hutOf(this.world.game.s.loc).style);
    setFireSetting(this.world.game.has("fire_setting") && !this.world.game.has("blasting"));
    { const gg = this.world.game, e = this.world.surface === "earth"; setCampProps({ spears: e && gg.has("spears"), fish: e && gg.has("fishing") && gg.has("preserving"), baskets: e && gg.has("baskets"), torches: e && gg.has("torches"), bow: e && gg.has("bow"), quern: e && gg.has("farming") && !gg.has("water_wheel") ? (gg.has("rotary_quern") ? "rotary" : "saddle") : undefined }); }
    setHideFrame(this.world.surface === "earth" && this.world.game.has("hide_curing") && this.world.game.s.r.hides > 0.5 && !this.world.game.s.builds.hiderack);
    { const e = this.world.env; setSundial(this.world.game.has("sundials"), e?.timeOfDay ?? 0.5, e && e.weather === "clear" ? Math.max(0, Math.min(1, (e.light - 0.25) * 2)) : 0); }
    setScript(mediumOf(this.world.game.s.loc, this.world.game.has("paper")).name);
    setNutShell(nutsOf(this.world.game.s.loc).shell);
    setHerd(herdOf(this.world.game.s.loc, this.world.game.has("crop_exchange"))?.animal ?? "");
    setGrazer(faunaOf(this.world.game.s.loc).grazer, floraOf(this.world.game.s.loc), treesOf(this.world.game.s.loc));
    setScene(wind, this.env?.season ?? 1, this.env && settings.dayNight ? Math.max(0, Math.min(1, (1 - this.env.light) * 1.3)) : 0);
    if (!moon) {
      // v0.90: river ice, grey and glassy while thin, white and snow-dusted once it bears weight
      const ice = w.riverIce, frozen = ice > 0.5, snow = frozen ? this.snowCover() : 0;
      if (frozen) {
        // one sheet over all the water in view, following the shore: a round core per tile, joined to its wet neighbours
        const wet = (x: number, y: number) => w.tiles[y * MW + x] === Tile.Water;
        c.save(); c.beginPath();
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          if (!wet(x, y)) continue;
          const X = x * T, Y = y * T;
          c.moveTo(X + T / 2 + T * 0.58, Y + T / 2); c.arc(X + T / 2, Y + T / 2, T * 0.58, 0, Math.PI * 2);
          if (wet(x + 1, y)) c.rect(X + T / 2, Y + T * 0.02, T, T * 0.96);
          if (wet(x, y + 1)) c.rect(X + T * 0.02, Y + T / 2, T * 0.96, T);
          if (wet(x + 1, y) && wet(x, y + 1) && wet(x + 1, y + 1)) c.rect(X + T / 2, Y + T / 2, T, T);
        }
        c.clip("nonzero");
        const a = Math.min(0.9, 0.3 + ice / 25);
        c.fillStyle = ice < 10 ? `rgba(150,175,190,${a})` : `rgba(${Math.round(205 + snow * 40)},${Math.round(222 + snow * 28)},${Math.round(234 + snow * 18)},${a})`;
        c.fillRect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
        // cracks and pressure ridges, the same each winter, and a fishing hole here and there
        c.strokeStyle = ice < 10 ? "rgba(70,95,115,.5)" : "rgba(120,150,175,.55)"; c.lineWidth = 0.8;
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          if (!wet(x, y)) continue;
          const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453 % 1, hh = h < 0 ? -h : h;
          c.beginPath(); c.moveTo(x * T + hh * T, y * T); c.lineTo(x * T + (1 - hh) * T * 0.8, y * T + T * 0.55); c.lineTo(x * T + T * (0.3 + hh * 0.5), y * T + T); c.stroke();
          if (hh > 0.6) { c.beginPath(); c.moveTo(x * T, y * T + hh * T); c.lineTo(x * T + T * 0.45, y * T + T * (1 - hh * 0.6)); c.stroke(); }
          if (ice >= 10 && hh > 0.88) { c.fillStyle = "rgba(30,40,50,.55)"; c.beginPath(); c.ellipse(x * T + 14, y * T + 16, 3, 1.8, 0, 0, 7); c.fill(); }
        }
        c.restore();
      }
      c.lineWidth = 1.2;
      const salmon = w.fishRun;
      if (!frozen) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        if (w.tiles[y * MW + x] !== Tile.Water) continue;
        const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453 % 1, hh = h < 0 ? -h : h;
        for (let k = 0; k < 2; k++) {
          const p = Math.sin(t * 1.5 + x * 1.7 + y * 2.3 + k * 2.1);
          if (p > 0.55) {
            const px = x * T + 6 + ((Math.sin(x * 3.1 + k) * 0.5 + 0.5) * 18 + t * 3 * wind) % 22, py = y * T + 8 + k * 12 + Math.cos(y * 2.7 + k) * 4;
            c.strokeStyle = `rgba(220,240,255,${(p - 0.55) * 0.6})`; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 6 + wind * 2, py); c.stroke();
          }
        }
        // a fish jumps: a little arc, then rings spreading out
        // v0.134: when the salmon run, fish leap everywhere, bigger and pink-silver
        if (hh > (salmon ? 0.55 : 0.93)) {
          const ph = (t * (salmon ? 0.23 : 0.11) + hh * 37) % 1, fx = x * T + 16, fy = y * T + 18;
          if (ph < 0.04) { const a = ph / 0.04; c.fillStyle = salmon ? "#d9a49a" : "#9fb3c0"; c.beginPath(); c.ellipse(fx - 6 + a * 12, fy - Math.sin(a * Math.PI) * (salmon ? 13 : 9), salmon ? 4.5 : 3, salmon ? 1.7 : 1.3, (a - 0.5) * 1.6, 0, 7); c.fill(); }
          else if (ph < 0.3) { const a = (ph - 0.04) / 0.26; for (const s of [1, 0.6]) { c.strokeStyle = `rgba(230,245,255,${(1 - a) * 0.5})`; c.beginPath(); c.ellipse(fx + 6, fy, 3 + a * 12 * s, (3 + a * 12 * s) * 0.45, 0, 0, 7); c.stroke(); } }
        }
      }
    }

    // a dying Earth browns the land
    const decay = moon ? 0 : 1 - g.s.health / 100;
    if (decay > 0.02) { c.fillStyle = `rgba(120,86,40,${decay * 0.45})`; c.fillRect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T); }

    // seasons: fresh green spring, golden summer, orange autumn, snow in winter
    const env = this.env;
    if (!moon && env) {
      const tint = SEASON_TINT[env.season];
      if (tint) { c.fillStyle = tint; c.fillRect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T); }
      const snow = this.snowCover();
      if (snow > 0.01) {
        c.globalAlpha = snow * 0.85;
        const TP = tpOf(w);
        c.drawImage(this.snowFor(w), x0 * TP, y0 * TP, (x1 - x0) * TP, (y1 - y0) * TP, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
        c.globalAlpha = 1;
      }
    }

    // mud after rain darkens open ground; roads and paths on top
    if (!moon && w.mud > 0.04) { c.fillStyle = `rgba(84,62,36,${Math.min(0.22, w.mud * 0.22)})`; c.fillRect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T); }
    // floodwater over the low ground by the river
    if (!moon && w.flooded.size) {
      c.fillStyle = `rgba(70,120,160,${0.55 + Math.sin(t * 2) * 0.05})`;
      for (const i of w.flooded) { const fx = i % w.w, fy = (i / w.w) | 0; if (fx >= x0 && fx < x1 && fy >= y0 && fy < y1) c.fillRect(fx * T, fy * T, T, T); }
    }
    if (!moon) this.drawRoads(c, w, x0, y0, x1, y1);
    // v0.83: aqueducts on their arcades, from the spring in the hills to the fountain house
    if (!moon) for (const b of w.buildings) {
      if (b.kind !== "aqueduct") continue;
      const src = w.aqueductFlow(b).src;
      if (!src) continue;
      const ax = (src.x + 0.5) * T, ay = (src.y + 0.5) * T, bx = (b.x + 0.5) * T, by2 = (b.y + 0.3) * T;
      const len = Math.hypot(bx - ax, by2 - ay), ux = (bx - ax) / len, uy = (by2 - ay) / len, nx = -uy, ny = ux;
      const steps = Math.max(1, Math.floor(len / (T * 0.5)));
      // shadow, then piers with dark arch openings between them, then the channel on top with water in it
      c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = 9; c.beginPath(); c.moveTo(ax + 4, ay + 6); c.lineTo(bx + 4, by2 + 6); c.stroke();
      for (let i = 0; i <= steps; i++) {
        const px = ax + ux * len * (i / steps), py = ay + uy * len * (i / steps);
        c.fillStyle = "#a59a86"; c.fillRect(px - 2.5 + nx * 2, py - 1 + ny * 2, 5, 7);
        if (i < steps) { const mx = px + ux * len / steps / 2, my = py + uy * len / steps / 2; c.fillStyle = "rgba(40,32,24,.55)"; c.beginPath(); c.arc(mx + nx * 2, my + 5 + ny * 2, 3.2, Math.PI, 0); c.fill(); }
      }
      c.strokeStyle = "#c8bea8"; c.lineWidth = 6; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by2); c.stroke();
      c.strokeStyle = "#8f8574"; c.lineWidth = 1; c.beginPath(); c.moveTo(ax + nx * 3, ay + ny * 3); c.lineTo(bx + nx * 3, by2 + ny * 3); c.stroke();
      c.strokeStyle = `rgba(90,150,200,${0.75 + Math.sin(t * 3) * 0.1})`; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by2); c.stroke();
      // the spring basin at the head
      c.fillStyle = "#8e8a80"; c.beginPath(); c.ellipse(ax, ay, 7, 4.5, 0, 0, 7); c.fill();
      c.fillStyle = "#4a86b8"; c.beginPath(); c.ellipse(ax, ay - 0.5, 4.5, 2.6, 0, 0, 7); c.fill();
    }
    // v0.75: scorched ground after a wildfire, greening again over three months
    if (!moon && w.burnt) {
      const B = w.burnt;
      for (let y = Math.max(0, y0); y < Math.min(w.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w.w, x1); x++) {
        const v = B[y * w.w + x]; if (v <= 0.01) continue;
        c.fillStyle = `rgba(34,28,22,${0.55 * v})`; c.fillRect(x * T, y * T, T, T);
      }
    }

    // v0.219: like the concept, someone sent on an errand leaves a dotted trail to where they're going
    // (everyone you've selected too, a little brighter)
    {
      c.lineWidth = 1.6; c.setLineDash([3, 5]); c.lineCap = "round";
      for (const u of w.units) {
        const sel = u === this.selected || this.multi.has(u);
        if (!u.path.length || (!u.once && !sel)) continue;
        const end = u.path[u.path.length - 1];
        if (Math.max(Math.abs(end[0] - u.x), Math.abs(end[1] - u.y)) < 1.2) continue;
        c.strokeStyle = sel ? "rgba(255,214,140,.75)" : "rgba(255,214,140,.38)";
        c.lineDashOffset = -time / 60;
        c.beginPath(); c.moveTo(this.ux(u) * T, this.uy(u) * T);
        for (const [px, py] of u.path) c.lineTo(px * T, py * T);
        c.stroke();
        c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(end[0] * T, end[1] * T, 2.6, 0, 7); c.fill();
      }
      c.setLineDash([]); c.lineDashOffset = 0; c.lineCap = "butt";
    }
    // geology view: what rock lies under the soil
    if (this.geology && !moon) {
      c.globalAlpha = 0.62;
      const TP = tpOf(w); c.drawImage(this.geologyFor(w), x0 * TP, y0 * TP, (x1 - x0) * TP, (y1 - y0) * TP, x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
      c.globalAlpha = 1;
      // squares prospectors have searched
      c.strokeStyle = "rgba(255,240,200,.35)"; c.lineWidth = 1; c.setLineDash([4, 4]);
      for (const cell of w.surveyed) {
        const cc = w.cellCenter(cell), half = SURVEY_CELL / 2;
        c.strokeRect((cc.x - half) * T + 1, (cc.y - half) * T + 1, SURVEY_CELL * T - 2, SURVEY_CELL * T - 2);
      }
      c.setLineDash([]);
    }

    if (this.lens && this.lens !== "rock" && !moon) this.drawLens(c, w, x0, y0, x1, y1);

    // build queue ghosts
    for (const q of this.queued) {
      const size = BUILDING[q.kind].size;
      c.globalAlpha = 0.35; drawBuilding(c, q.kind, q.x * T, q.y * T, size, t, false, {}); c.globalAlpha = 1;
      c.strokeStyle = "rgba(121,180,221,.8)"; c.setLineDash([4, 4]); c.lineWidth = 1.5; c.strokeRect(q.x * T, q.y * T, size * T, size * T); c.setLineDash([]);
    }

    // build area while placing
    if (this.placing) {
      c.strokeStyle = "rgba(233,162,59,.6)"; c.setLineDash([8, 6]); c.lineWidth = 2;
      { const bc = w.buildCenter(this.placing); c.beginPath(); c.arc(bc.x * T, bc.y * T, w.buildRadius(this.placing) * T, 0, 7); } c.stroke(); c.setLineDash([]);
    }

    // everything that stands up gets sorted by its foot so things overlap correctly
    const items: { y: number; draw: () => void }[] = [];
    const busyNodes = new Set<number>();
    const busyBuildings = new Set<number>();
    for (const u of w.units) {
      if (u.state === "work" && u.node) busyNodes.add(u.node);
      if (u.state === "station" && u.timer > 0 && u.building) busyBuildings.add(u.building);
    }
    for (const n of w.nodes) {
      if (n.x < x0 || n.x >= x1 || n.y < y0 || n.y >= y1 || n.amount < 1 || !w.isRevealed(n)) continue;
      const px = (n.x + 0.5 + n.ox) * T, py = (n.y + 0.9 + n.oy) * T;
      items.push({ y: py, draw: () => drawNode(c, n.type, px, py, n.scale, Math.min(1, n.amount / n.max), t, busyNodes.has(n.id), n.type === "rock" && w.surface === "earth" ? w.rockAt(n.x, n.y).color : n.type === "coal" && w.surface === "earth" ? COAL_TINT[rankOf(w.coalMJ(n)).id] : n.type === "tree" && w.surface === "earth" ? w.woodOf(n).id : n.type === "oil" ? (g.has("waterflooding") ? "flood" : g.has("beam_pumps") ? "pump" : undefined) : undefined) });
    }
    // v0.94: street lamps along the made roads
    const lamp = !moon ? lampFor(g.has) : undefined;
    if (lamp) for (const i of w.lampTiles()) {
      const lx = i % w.w, ly = (i / w.w) | 0;
      if (lx < x0 || lx >= x1 || ly < y0 || ly >= y1 + 1) continue;
      const px = lx * T + 4, py = ly * T + T - 3;
      items.push({ y: py, draw: () => drawLampPost(c, lamp.id, px, py, w.lampsLit > 0, t) });
    }
    const stock = EMPTY ? 0 : Object.values(g.s.r).reduce((a, b) => a + b, 0); // restart #4: the heaps show what's been gathered, not crates
    const rods = w.surface === "earth" && g.has("lightning_rods");
    const rocketReady = w.surface === "earth" && (g.s.r.parts >= 8 && g.s.r.fuel >= 40);
    for (const b of w.buildings) {
      const size = BUILDING[b.kind].size;
      if (b.x + size < x0 || b.x > x1 || b.y + size < y0 || b.y > y1 + 2) continue;
      items.push({ y: (b.y + size) * T - 1, draw: () => { const site = (b.work ?? 0) > 0; if (site) { c.globalAlpha = 0.25 + 0.6 * siteProgress(b); drawSiteFrame(c, b.x * T, b.y * T, size, siteProgress(b)); } drawBuilding(c, b.kind, b.x * T, b.y * T, size, t, busyBuildings.has(b.uid) || (w.powerUsed.get(b.uid) ?? 0) > 0, { fire: w.fire?.uid === b.uid ? { stage: w.fire.stage, kg: w.fire.kg } : undefined, stock: b.kind === "gasworks" ? g.s.r.gas : b.kind === "library" ? g.s.r.texts : b.kind === "icehouse" ? g.s.iceKg ?? 0 : stock, cone: b.kind === "icehouse" && g.has("yakhchal") && (g.s.loc === "nile" || g.s.loc === "outback" || g.s.loc === "aegean"), pot: b.kind === "potteryard" ? potColor(g.s.loc, g.has) : undefined, glow: b.kind === "glasshouse" && w.glassCoal > 0, wood: b.kind === "camp" && w.surface === "earth" ? { kg: g.s.r.wood, m: g.s.grade.woodM ?? 0.45, shed: g.has("woodsheds") } : undefined, rocketReady, spin: w.powerAvail.get(b.uid) ?? 0, sw: b.machine?.parts.switching, field: b.field && { stage: b.field.stage, grown: b.field.crop && CROP[b.field.crop] ? b.field.gdd / CROP[b.field.crop].gdd : 0, weeds: b.field.weeds, crop: b.field.crop, salt: b.field.ece ?? 0.5, stooks: b.field.stooks ?? 0, last: b.field.last, scare: g.has("scarecrows"), birds: !!b.field.crop && CROP[b.field.crop]?.res === "grain" && (b.field.stage === "ripe" || b.field.gdd >= 0.8 * (CROP[b.field.crop]?.gdd ?? 1e9)) } }); c.globalAlpha = 1; this.drawPile(b.uid, (b.x + size) * T, (b.y + size) * T); if (rods && STRUCTURE[b.kind]) drawRod(c, (b.x + size / 2) * T, roofTop(b.y, size) * T + 2, w.bolt?.uid === b.uid && time - this.boltAt < 600); } });
    }
    // 2026-12-07 restart #4: what the person brings home lies in two heaps by the starting spot
    if (EMPTY && !moon) for (const b of w.buildings) if (b.kind === "camp") {
      const sx = (b.x + 2.7) * T, sy = (b.y + 2.25) * T, kx = (b.x - 0.3) * T, ky = (b.y + 2.35) * T;
      if (g.s.r.sticks >= 1) items.push({ y: sy, draw: () => drawStickHeap(c, sx, sy, g.s.r.sticks) });
      if (g.s.r.stones >= 1) items.push({ y: ky, draw: () => drawStoneHeap(c, kx, ky, g.s.r.stones, w.rockAt(b.x, b.y).color) });
    }
    if (!moon && motionOK()) this.updateCritters(w, x0, y0, x1, y1, t);
    // v0.67: the animals that really live there
    const fauna = faunaOf(w.game.s.loc), grazer = fauna.grazer, small = fauna.small;
    for (const k of this.critters) if (k.x >= x0 && k.x < x1 && k.y >= y0 && k.y < y1) items.push({ y: k.y * T, draw: () => drawCritter(c, k.kind === "deer" ? grazer : k.kind === "hare" ? small : k.kind, k.x * T, k.y * T, k.f, k.moving, t + k.s, k.s / 10) });
    const sleepers = new Map<string, { x: number; y: number; n: number }>(), dogs = w.surface === "earth" && g.has("dogs"), cats = w.surface === "earth" && g.has("cats");
    for (const u of w.units) {
      if (u.x < x0 - 1 || u.x > x1 + 1 || u.y < y0 - 1 || u.y > y1 + 1) continue;
      if (u.state === "sleep") {
        // asleep indoors: hidden, with a few Zs drifting up from the roof
        const k = `${Math.round(u.x)},${Math.round(u.y)}`, e = sleepers.get(k);
        if (e) e.n++; else sleepers.set(k, { x: u.x, y: u.y, n: 1 });
        if (u === this.selected) items.push({ y: this.uy(u) * T, draw: () => this.drawUnit(u) });
        continue;
      }
      items.push({ y: this.uy(u) * T, draw: () => this.drawUnit(u) });
      // v0.99: a dog at every hunter's heel
      if (dogs && u.job === "hunter") {
        const dx = this.ux(u) * T - u.facing * 9, dy = this.uy(u) * T + 3, moving = u.state === "walk";
        items.push({ y: dy, draw: () => drawDog(c, dx, dy, u.facing, moving, t + u.id, DOG_COAT[u.id % DOG_COAT.length]) });
      }
    }
    // v0.104: a balloon up on its tether over each working balloon ground, or the survey plane circling the country
    for (const b of w.buildings) {
      if (b.kind !== "balloonfield" || !busyBuildings.has(b.uid)) continue;
      const k = (b.ascent ?? 0) / 240, up = Math.min(1, k * 3, (1 - k) * 4);
      const gx = b.x * T + 9, gy = b.y * T + 2 * T - 52;
      if (g.has("aerial_survey")) { const a = t * 0.25 + b.uid, px = (b.x + 1) * T + Math.cos(a) * 9 * T, py = (b.y + 1) * T + Math.sin(a) * 6 * T - 40; items.push({ y: (y1 + 50) * T, draw: () => drawBiplane(c, px, py, a + Math.PI / 2) }); continue; }
      items.push({ y: (y1 + 50) * T, draw: () => drawBalloon(c, (b.x + 1) * T + 8, (b.y + 2) * T - 18, up, gx, gy, g.has("hydrogen_balloons") ? "hydrogen" : "hot", t + b.uid) });
    }
    // v0.99: cats on their rounds of the granaries, and one at camp
    if (cats) for (const b of w.buildings) {
      if (b.kind !== "granary" && b.kind !== "camp") continue;
      const size = BUILDING[b.kind].size, ph = (t * 0.05 + b.uid * 0.37) % 1, walk = ph < 0.55, a = walk ? (ph / 0.55) * Math.PI * 2 : 0;
      const kx = (b.x + size / 2) * T + Math.cos(a) * size * T * 0.55, ky = (b.y + size) * T + 4 + Math.sin(a) * 5;
      if (kx < x0 * T || kx > x1 * T || ky < y0 * T || ky > (y1 + 2) * T) continue;
      items.push({ y: ky, draw: () => drawCat(c, kx, ky, walk ? (Math.sin(a) > 0 ? -1 : 1) : 1, walk, t + b.uid, CAT_COAT[b.uid % CAT_COAT.length]) });
    }
    for (const s of sleepers.values()) items.push({ y: s.y * T + 1, draw: () => {
      c.fillStyle = "rgba(230,232,255,.85)"; c.textAlign = "center";
      for (let i = 0; i < Math.min(3, s.n + 1); i++) {
        const ph = ((t * 0.35 + i / 3) % 1);
        c.globalAlpha = Math.sin(ph * Math.PI) * 0.9;
        c.font = `600 ${7 + ph * 5}px 'IBM Plex Sans', sans-serif`;
        c.fillText("z", s.x * T + 6 + ph * 8 + Math.sin(ph * 6 + i) * 2, s.y * T - 26 - ph * 16);
      }
      c.globalAlpha = 1;
    } });
    for (const u of this.multi) {
      if (!w.units.includes(u)) { this.multi.delete(u); continue; }
      c.strokeStyle = "rgba(121,180,221,.9)"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(this.ux(u) * T, this.uy(u) * T + 1, 9, 4, 0, 0, 7); c.stroke();
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
    if (this.showNames || this.followUnit) {
      c.textAlign = "center"; c.font = "600 8px 'IBM Plex Sans', sans-serif";
      // keep labels below the top bar, and stack any that would overlap
      const m = c.getTransform(), bar = (document.querySelector(".topbar")?.getBoundingClientRect().bottom ?? 0) * dpr;
      const minY = (bar - m.f) / m.d + 2;
      const placed: [number, number, number, number][] = [];
      const shown = w.units.filter((u) => (this.showNames || u === this.followUnit) && u.x >= x0 && u.x <= x1 && u.y >= y0 && u.y <= y1).sort((a, b) => this.uy(b) - this.uy(a));
      for (const u of shown) {
        const tw = c.measureText(u.name).width, lx = this.ux(u) * T - tw / 2 - 3, lw = tw + 6;
        let ly = Math.max(minY, this.uy(u) * T - 30);
        for (let k = 0; k < 6; k++) { const hit = placed.find(([px, py, pw]) => lx < px + pw && px < lx + lw && Math.abs(py - ly) < 11.5); if (!hit) break; ly = hit[1] - 12; if (ly < minY) { ly = hit[1] + 12; } }
        placed.push([lx, ly, lw, 11]);
        c.fillStyle = "rgba(10,12,18,.75)"; c.fillRect(lx, ly, lw, 11);
        c.fillStyle = u.job ? "#e8e6df" : "#e9a23b"; c.fillText(u.name, this.ux(u) * T, ly + 8.5);
      }
    }

    if (this.selectedBuilding && w.buildings.includes(this.selectedBuilding)) {
      const b = this.selectedBuilding, size = BUILDING[b.kind].size;
      c.strokeStyle = "#e9a23b"; c.lineWidth = 2; c.setLineDash([6, 4]);
      c.strokeRect(b.x * T - 2, b.y * T - 2, size * T + 4, size * T + 4); c.setLineDash([]);
    }

    // v0.88: smoke from every chimney drifts downwind, rising by day and lying flat under a calm night's inversion
    {
      const dx = Math.cos(w.windDir), dy = Math.sin(w.windDir), flat = w.mixM < 150, lean = Math.min(1.6, 0.5 + wind * 0.4);
      for (const b of w.buildings) {
        const q = w.stacks.get(b.uid), size = BUILDING[b.kind].size;
        const old = busyBuildings.has(b.uid) && ["furnace", "steelmill", "refinery", "kiln"].includes(b.kind);
        if (!old && (!q || q.smoke + q.so2 < 0.05)) continue;
        if (b.x + size < x0 - 6 || b.x > x1 + 6 || b.y + size < y0 - 6 || b.y > y1 + 6) continue;
        const sx = b.kind === "steelmill" ? (b.x + size) * T - 12 : b.kind === "furnace" ? b.x * T + T / 2 + 6 : (b.x + size / 2) * T;
        const sy = b.kind === "steelmill" ? (b.y + size) * T - 58 : b.kind === "furnace" ? (b.y + size) * T - 40 : b.kind === "cokeoven" ? (b.y + size) * T - 14 : (b.y + size) * T - 22 - size * 8;
        const amt = q ? q.smoke + q.so2 : 2, len = 50 + Math.min(160, 40 * Math.log10(1 + amt)), n = Math.min(14, 5 + Math.round(Math.log10(1 + amt) * 3));
        const dark = q && q.smoke > q.so2 ? 55 : 95, a0 = Math.min(0.5, 0.22 + Math.log10(1 + amt) * 0.08);
        for (let i = 0; i < n; i++) {
          const k = (t * 0.35 + i / n + (b.uid * 0.17) % 1) % 1, rise = flat ? Math.min(k, 0.15) * len * 0.5 : Math.sqrt(k) * len * 0.55;
          const px = sx + dx * k * len * lean + Math.sin(k * 6 + i) * 4, py = sy + dy * k * len * lean * 0.6 - rise;
          c.fillStyle = `rgba(${dark},${dark - 3},${dark - 8},${a0 * (1 - k)})`;
          c.beginPath();
          if (flat) c.ellipse(px, py, 4 + k * 20, 3 + k * 5, 0, 0, 7); else c.arc(px, py, 4 + k * 12, 0, 7);
          c.fill();
        }
      }
    }

    // smoke curling from chimneys (more in the cold and at mealtimes) and sparks from the campfire
    if (!moon) {
      const tod = this.env?.timeOfDay ?? 0.5, meal = Math.max(0, 1 - Math.abs(tod - 0.3) / 0.06) + Math.max(0, 1 - Math.abs(tod - 0.78) / 0.08);
      const cold = this.env?.season === 3 ? 1 : this.env?.season === 2 || this.env?.season === 0 ? 0.6 : 0.3;
      const puff = Math.min(1, cold + meal);
      for (const b of w.buildings) {
        const size = BUILDING[b.kind].size;
        if (b.x + size < x0 || b.x > x1 || b.y + size < y0 || b.y > y1 + 2) continue;
        if (b.kind === "campfire") {
          if (w.fire?.uid === b.uid && w.fire.stage !== "lit") continue; // restart #6: no sparks from a cold hearth
          c.globalCompositeOperation = "lighter";
          for (let i = 0; i < 7; i++) {
            const k = (t * 0.6 + i / 7 + (i * 0.37) % 1) % 1, sx = (b.x + size / 2) * T + Math.sin(k * 9 + i * 2) * 5 + k * wind * 6, sy = (b.y + size) * T - 10 - k * 34;
            c.fillStyle = `rgba(255,${150 + i * 10},60,${(1 - k) * 0.8})`; c.fillRect(sx, sy, 1.6, 1.6);
          }
          c.globalCompositeOperation = "source-over";
          continue;
        }
        if (!["hut", "house"].includes(b.kind) || puff < 0.2) continue;
        const sx = b.kind === "hut" ? b.x * T + T / 2 : b.x * T + T * 0.7 + 0.5, sy = b.y * T - (b.kind === "hut" ? 3 : 5);
        for (let i = 0; i < 6; i++) {
          const k = (t * 0.22 + i / 6 + (b.uid * 0.13) % 1) % 1;
          c.fillStyle = `rgba(215,215,220,${0.28 * (1 - k) * puff})`;
          c.beginPath(); c.arc(sx + Math.sin(k * 4 + i + b.uid) * 3 + k * 22 * wind * Math.cos(w.windDir), sy - k * 40 + k * 12 * wind * Math.sin(w.windDir), 2 + k * 7, 0, 7); c.fill();
        }
      }
    }

    // placement ghost
    if (this.road && this.hoverTile && !moon) {
      const { x: tx, y: ty } = this.hoverTile;
      const ok = this.road === "remove" ? w.roads[ty * w.w + tx] > 0 : w.canRoad(this.road, tx, ty);
      c.fillStyle = ok ? "rgba(120,220,140,.35)" : "rgba(230,90,80,.35)";
      c.fillRect(tx * T + 2, ty * T + 2, T - 4, T - 4);
    }
    if (this.placing && this.hoverTile) {
      const b = BUILDING[this.placing], size = b.size;
      const tx = this.hoverTile.x - Math.floor((size - 1) / 2), ty = this.hoverTile.y - Math.floor((size - 1) / 2);
      const ok = w.canPlace(this.placing, tx, ty) && w.canBuild(this.placing);
      c.globalAlpha = 0.6;
      drawBuilding(c, this.placing, tx * T, ty * T, size, t, false, EMPTY && this.placing === "campfire" ? { fire: { stage: "lay", kg: 0 } } : {});
      c.globalAlpha = 1;
      // soft ground: it can go here, but it will sink and crack
      const soft = ok && w.overloadAt(this.placing, tx, ty) > 1;
      c.fillStyle = !ok ? "rgba(226,103,92,.3)" : soft ? "rgba(230,170,60,.3)" : "rgba(124,201,138,.25)";
      c.fillRect(tx * T, ty * T, size * T, size * T);
      c.strokeStyle = !ok ? "#e2675c" : soft ? "#e6aa3c" : "#7cc98a"; c.lineWidth = 2; c.strokeRect(tx * T, ty * T, size * T, size * T);
    } else if (this.hoverTile) {
      const node = w.nodeSeenAt(this.hoverTile.x, this.hoverTile.y);
      // restart: scenery (trees, bushes) gets no ring; a red ring only means "can't gather this yet" once there's something to unlock
      if (node && (!EMPTY || w.canHarvest(node))) { c.strokeStyle = w.canHarvest(node) ? "rgba(255,255,255,.7)" : "rgba(226,103,92,.8)"; c.lineWidth = 1.5; c.beginPath(); c.ellipse((node.x + 0.5) * T, (node.y + 0.85) * T, 13, 5, 0, 0, 7); c.stroke(); }
    }

    // restart #8: the spot What now pointed at pulses for 3 seconds
    if (this.pointAt && !moon) {
      const k = (performance.now() - this.pointAt.at) / 3000;
      if (k >= 1) this.pointAt = null;
      else { const p = (performance.now() / 400) % 1, x = (this.pointAt.x + 0.5) * T, y = (this.pointAt.y + 0.6) * T; c.strokeStyle = `rgba(255,214,120,${(1 - k) * (1 - p)})`; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, 10 + p * 22, 5 + p * 10, 0, 0, 7); c.stroke(); c.strokeStyle = `rgba(255,214,120,${1 - k})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 14, 6, 0, 0, 7); c.stroke(); }
    }
    // restart #7 (Z): hover a building going up, or the campfire being laid or lit, and a small progress bar shows under it
    if (EMPTY && this.hoverTile && !moon) {
      const hb = w.buildingAt(this.hoverTile.x, this.hoverTile.y);
      const f = hb && w.fire?.uid === hb.uid ? w.fire : undefined;
      const prog = hb && (hb.work ?? 0) > 0 ? siteProgress(hb) : f && f.stage === "lay" ? f.work / LAY_MIN : f && f.stage === "cold" && f.need ? f.work / f.need : -1;
      if (hb && prog >= 0) {
        const size = BUILDING[hb.kind].size, bw = Math.max(26, size * T * 0.9), bx = (hb.x + size / 2) * T - bw / 2, by = (hb.y + size) * T + 4;
        c.fillStyle = "rgba(10,12,20,.75)"; c.beginPath(); c.roundRect(bx - 2, by - 2, bw + 4, 8, 4); c.fill();
        c.fillStyle = f && f.stage === "cold" ? "#ff9a3c" : "#e9c46a"; c.beginPath(); c.roundRect(bx, by, Math.max(2, bw * Math.min(1, prog)), 4, 2); c.fill();
      }
    }

    // v0.75: the fire front: flames licking up, a glow and a drifting plume
    if (!moon && w.burning.size) {
      c.globalCompositeOperation = "lighter";
      for (const [i] of w.burning) {
        const x = i % w.w, y = (i / w.w) | 0; if (x < x0 - 2 || x > x1 + 2 || y < y0 - 2 || y > y1 + 2) continue;
        const gx = (x + 0.5) * T, gy = (y + 0.7) * T, gr = c.createRadialGradient(gx, gy, 0, gx, gy, T * 1.1);
        gr.addColorStop(0, "rgba(255,120,30,.14)"); gr.addColorStop(1, "rgba(255,140,40,0)"); c.fillStyle = gr; c.fillRect(gx - T * 1.3, gy - T * 1.3, T * 2.6, T * 2.6);
      }
      c.globalCompositeOperation = "source-over";
      for (const [i] of w.burning) {
        const x = i % w.w, y = (i / w.w) | 0; if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue;
        c.fillStyle = "rgba(30,20,14,.55)"; c.fillRect(x * T, y * T, T, T); // charring under the flames
        for (let k = 0; k < 4; k++) {
          const hx = ((i * 7 + k * 13) % 10) / 10, hy = ((i * 3 + k * 7) % 10) / 10;
          const fx = (x + 0.1 + hx * 0.8) * T, fy = (y + 0.35 + hy * 0.6) * T, h = 6 + 9 * Math.abs(Math.sin(t * (5 + k) + i * 0.7 + k * 2)), wd = 2.5 + (k % 2) * 1.5;
          c.fillStyle = "#c8341a"; c.beginPath(); c.moveTo(fx - wd, fy); c.quadraticCurveTo(fx + Math.sin(t * 9 + k + i) * 3, fy - h * 1.1, fx + wd, fy); c.fill();
          c.fillStyle = "#ff9a2a"; c.beginPath(); c.moveTo(fx - wd * 0.6, fy); c.quadraticCurveTo(fx + Math.sin(t * 9 + k + i) * 2, fy - h * 0.75, fx + wd * 0.6, fy); c.fill();
          c.fillStyle = "#ffe08a"; c.beginPath(); c.moveTo(fx - wd * 0.25, fy); c.quadraticCurveTo(fx, fy - h * 0.35, fx + wd * 0.25, fy); c.fill();
        }
        if (i % 2 === 0) { const a = (t * 0.25 + i * 0.137) % 1; c.fillStyle = `rgba(80,74,70,${0.3 * (1 - a)})`; c.beginPath(); c.arc((x + 0.5) * T + a * 26, (y + 0.2) * T - a * 80, 7 + a * 22, 0, 7); c.fill(); }
      }
    }
    // rockets
    for (const l of w.launches) {
      const k = Math.max(0, l.t - 0.6);
      const lift = k * k * 90;
      for (let i = 0; i < 12; i++) {
        const age = (l.t * 3 + i / 12) % 1;
        c.fillStyle = `rgba(220,220,225,${0.4 * (1 - age)})`;
        c.beginPath(); c.arc(l.x * T + Math.sin(i * 7) * age * 30, l.y * T + 6 - lift * 0.3 * age, 6 + age * 22, 0, 7); c.fill();
      }
      const BOOM = 1.9;
      if (l.fail && l.t > BOOM) {
        // v0.60: the booster comes apart: a fireball, then smoke and falling pieces
        const kb = Math.max(0, BOOM - 0.6), hy = l.y * T + 6 - kb * kb * 90, a = l.t - BOOM;
        const r = Math.min(40, 8 + a * 50), fade = Math.max(0, 1 - a / 3);
        c.fillStyle = `rgba(60,55,50,${0.55 * fade})`; c.beginPath(); c.arc(l.x * T + a * 6, hy - a * 10, r * 1.3, 0, 7); c.fill();
        if (a < 1.2) { c.fillStyle = `rgba(255,170,60,${0.9 * (1 - a / 1.2)})`; c.beginPath(); c.arc(l.x * T, hy, r, 0, 7); c.fill(); c.fillStyle = `rgba(255,240,180,${0.9 * (1 - a / 1.2)})`; c.beginPath(); c.arc(l.x * T, hy, r * 0.5, 0, 7); c.fill(); }
        c.fillStyle = `rgba(40,40,44,${fade})`;
        for (let i = 0; i < 9; i++) { const ang = i * 0.7, sp = 30 + (i % 3) * 14; c.fillRect(l.x * T + Math.cos(ang) * sp * a, hy - Math.sin(ang) * sp * a + 60 * a * a, 3, 2); }
        continue;
      }
      if (l.t < 6) drawRocket(c, l.x * T, l.y * T + 6 - lift, l.kind === "mars_colony" ? 1.6 : l.kind === "satellite" || l.kind === "sounding" ? 0.8 : 1.2, Math.min(1, l.t), t);
      // v0.116: the first stage comes back: falling tail first, the engine relit for the landing burn, legs out at the end
      if (l.land && l.t > 3.4) {
        const k = Math.min(1, (l.t - 3.4) / 3), ease = 1 - (1 - k) * (1 - k) * (1 - k), px = l.x * T + 14, top = l.y * T - 300, pad = l.y * T + 4;
        const by = top + (pad - top) * ease, crash = l.land === "crash";
        if (!(crash && k >= 1)) {
          c.fillStyle = "#e8e8ea"; c.fillRect(px - 2.5, by - 26, 5, 24); c.fillStyle = "#2a2a2e"; c.fillRect(px - 2.5, by - 26, 5, 2); // the booster, sooty at the top
          c.fillStyle = "#6a6a70"; c.fillRect(px - 3.5, by - 25, 1.5, 3); c.fillRect(px + 2, by - 25, 1.5, 3); // grid fins
          if (k > 0.8) { c.strokeStyle = "#3a3a40"; c.lineWidth = 1; c.beginPath(); c.moveTo(px - 2, by - 4); c.lineTo(px - 6, by); c.moveTo(px + 2, by - 4); c.lineTo(px + 6, by); c.stroke(); } // legs
          if (k > 0.45 && k < 1) { const f = 6 + Math.sin(t * 40) * 2; c.fillStyle = "rgba(255,200,90,.95)"; c.beginPath(); c.moveTo(px - 2, by - 2); c.lineTo(px, by - 2 + f); c.lineTo(px + 2, by - 2); c.fill(); }
        }
        if (crash && k >= 1) { const a = l.t - 6.4; if (a < 2.5) { c.fillStyle = `rgba(255,160,60,${Math.max(0, 0.9 - a / 1.5)})`; c.beginPath(); c.arc(px, pad - 6, 6 + a * 18, 0, 7); c.fill(); c.fillStyle = `rgba(60,55,50,${Math.max(0, 0.5 - a / 5)})`; c.beginPath(); c.arc(px + a * 5, pad - 12 - a * 10, 10 + a * 12, 0, 7); c.fill(); } }
        if (!crash && k >= 1 && l.t < 8) { for (let i = 0; i < 4; i++) { const a = ((l.t - 6.4) * 0.6 + i / 4) % 1; c.fillStyle = `rgba(230,230,235,${0.35 * (1 - a)})`; c.beginPath(); c.arc(px + (i - 1.5) * 6 * a * 2, pad - 2 - a * 6, 4 + a * 8, 0, 7); c.fill(); } }
      }
    }

    // the unknown: land nobody has seen yet lies under a dark veil with a soft edge
    if (w.seenCount < w.seen.length) {
      const fog = this.fogFor(w);
      c.imageSmoothingEnabled = true;
      // only the part on screen: scaling the whole world's veil every frame was the slowest thing on a big map
      const fx0 = Math.max(0, x0 - 1), fy0 = Math.max(0, y0 - 1), fx1 = Math.min(w.w, x1 + 1), fy1 = Math.min(w.h, y1 + 1);
      const FS = this.fogScale(w);
      if (fx1 > fx0 && fy1 > fy0) c.drawImage(fog, fx0 * FS, fy0 * FS, (fx1 - fx0) * FS, (fy1 - fy0) * FS, fx0 * T, fy0 * T, (fx1 - fx0) * T, (fy1 - fy0) * T);
    }

    // v0.331: a small badge over any building that has stopped, saying why at a glance (Factorio's status icons)
    this.drawStalls(c, w, x0, y0, x1, y1, time);

    // floating numbers
    // v0.120: drawn at screen size, not scaled with the zoom: at close zoom the scaled outline swamped the letters.
    // They ease up and fade out instead of sliding at a constant speed.
    if (w.popups.length) {
      const m = c.getTransform(), dpr = c.canvas.clientWidth ? c.canvas.width / c.canvas.clientWidth : 1;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      c.textAlign = "center"; c.textBaseline = "middle"; c.font = `600 ${Math.round(12 * dpr)}px 'IBM Plex Sans', sans-serif`;
      c.lineJoin = "round"; c.lineWidth = 3 * dpr; c.strokeStyle = "rgba(12,12,16,.7)";
      for (const p of w.popups) {
        const k = Math.min(1, p.t / 1.4), rise = 1 - (1 - k) * (1 - k);
        c.globalAlpha = Math.max(0, Math.min(1, p.t * 8, (1 - k) * 2.5));
        const x = m.a * p.x * T + m.e, y = m.d * p.y * T + m.f - rise * 28 * dpr;
        c.strokeText(p.text, x, y); c.fillStyle = p.color; c.fillText(p.text, x, y);
      }
      c.restore();
    }
    c.globalAlpha = 1;

    // haze over everything when Earth is very sick
    c.setTransform(1, 0, 0, 1, 0, 0);
    // v0.88: the town's smoke, a brown-yellow pall when it is trapped (London's "pea-souper")
    const pall = moon ? 0 : Math.min(0.45, (w.smoke + w.so2) / 2500);
    if (pall > 0.01) { c.fillStyle = `rgba(120,104,62,${pall})`; c.fillRect(0, 0, W, H); }
    if (!moon && (w.pollution > 0.3 || decay > 0.4)) {
      c.fillStyle = `rgba(110,100,80,${Math.min(0.25, w.pollution * 0.08 + Math.max(0, decay - 0.4) * 0.3)})`;
      c.fillRect(0, 0, W, H);
    }
    if (!moon && env) this.drawSky(env, W, H, z, x0, y0, x1, y1, time);
    if (moon && settings.dayNight) {
      // v0.66: the two-week lunar night, lit faintly blue by a full Earth overhead, with the base's lamps glowing
      const night = 1 - w.lunarSun;
      if (night > 0.02) {
        c.fillStyle = `rgba(6,10,26,${night * 0.55})`; c.fillRect(0, 0, W, H);
        c.globalCompositeOperation = "lighter";
        for (const b of w.buildings) {
          const size = BUILDING[b.kind].size, px = W / 2 + ((b.x + size / 2) * T - this.cam.x) * z, py = H / 2 + ((b.y + size / 2) * T - this.cam.y) * z, r = (30 + size * 20) * z;
          if (px < -r || py < -r || px > W + r || py > H + r) continue;
          const gr = c.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(200,220,255,${0.22 * night})`); gr.addColorStop(1, "rgba(200,220,255,0)");
          c.fillStyle = gr; c.fillRect(px - r, py - r, r * 2, r * 2);
        }
        c.globalCompositeOperation = "source-over";
      }
    }
    if (this.dragBox) {
      const b = this.dragBox;
      c.fillStyle = "rgba(121,180,221,.12)"; c.strokeStyle = "rgba(121,180,221,.9)"; c.lineWidth = 1 * dpr;
      const rx = Math.min(b.x0, b.x1) * dpr, ry = Math.min(b.y0, b.y1) * dpr, rw = Math.abs(b.x1 - b.x0) * dpr, rh = Math.abs(b.y1 - b.y0) * dpr;
      c.fillRect(rx, ry, rw, rh); c.strokeRect(rx, ry, rw, rh);
    }
  }

  private fog?: { c: OffscreenCanvas | HTMLCanvasElement; big?: OffscreenCanvas | HTMLCanvasElement; v: number; w: World; wv?: number; at?: number };
  /** pixels of veil per tile: fewer on a huge map */
  private fogScale(w: World) { return w.w * w.h > 250000 ? 2 : 4; }
  /** One pixel per tile: how unknown it is, blurred over two tiles so the edge of the known world is soft. */
  private fogFor(w: World) {
    if (this.fog && this.fog.v === w.seenVersion && this.fog.w === w && this.fog.big) return this.fog.big;
    // a big real-Earth window: redraw the veil at most three times a second (it costs a few ms)
    if (this.fog && this.fog.w === w && this.fog.big && this.fog.wv === w.windowVersion && w.real && performance.now() - (this.fog.at ?? 0) < 330) return this.fog.big;
    const cv = this.fog?.w === w ? this.fog.c : (typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w.w, w.h) : Object.assign(document.createElement("canvas"), { width: w.w, height: w.h }));
    const x = cv.getContext("2d") as CanvasRenderingContext2D;
    const img = x.createImageData(w.w, w.h), d = img.data, S = w.seen, W = w.w, H = w.h;
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      let un = 0, n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const yy = ty + dy, xx = tx + dx;
        if (yy < 0 || xx < 0 || yy >= H || xx >= W) continue;
        n++; if (!S[yy * W + xx]) un++;
      }
      const a = S[ty * W + tx] ? (un / n) * 0.75 : 0.82 + (un / n) * 0.18;
      const o = (ty * W + tx) * 4;
      d[o] = 8; d[o + 1] = 10; d[o + 2] = 16; d[o + 3] = Math.round(a * 255);
    }
    x.putImageData(img, 0, 0);
    // v0.200: blown up and blurred, so the edge of the known world is a soft mist, not a staircase of tiles
    const FS = this.fogScale(w);
    const big = this.fog?.w === w && this.fog.big ? this.fog.big : (typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W * FS, H * FS) : Object.assign(document.createElement("canvas"), { width: W * FS, height: H * FS }));
    const bx = big.getContext("2d") as CanvasRenderingContext2D;
    bx.clearRect(0, 0, W * FS, H * FS); bx.imageSmoothingEnabled = true;
    try { bx.filter = `blur(${FS * 0.9}px)`; } catch { /* no filters: still smoother than before */ }
    bx.drawImage(cv, 0, 0, W * FS, H * FS);
    bx.filter = "none";
    this.fog = { c: cv, big, v: w.seenVersion, w, wv: w.windowVersion, at: performance.now() };
    return big;
  }

  // ---- 2026-12-07 restart, item #3: zooming out over the real Earth ----
  private overviews = new Map<World, { cv: HTMLCanvasElement; gx0: number; gy0: number; tilesPerPx: number }>();
  /** The land for 400 km round the start, one pixel a kilometre, coloured from the real data: sea by depth,
   *  land by what grows there, lit from the north-west on the real heights. Painted once per game. */
  private overviewFor(w: World) {
    let o = this.overviews.get(w);
    if (o) return o;
    const E = earth(), org = w.origin!;
    const N = 1200, KM = 67; // a pixel every 670 m
    const cv = document.createElement("canvas"); cv.width = N; cv.height = N;
    const c = cv.getContext("2d")!, img = c.createImageData(N, N), d = img.data;
    const gx0 = -N / 2 * KM, gy0 = -N / 2 * KM;
    if (E) {
      const hgt = new Float32Array(N * N), info: { sea: boolean; tree: number; bare: number; snow: number }[] = new Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const p = tileToLatLon(org, gx0 + (i + 0.5) * KM, gy0 + (j + 0.5) * KM), s = E.spot(p.lat, p.lon);
        const wet = E.isWater(p.lat, p.lon);
        hgt[j * N + i] = s.height; info[j * N + i] = { sea: wet, tree: s.tree, bare: s.bare, snow: s.snow };
      }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = j * N + i, f = info[k], h = hgt[k];
        const gx = hgt[j * N + Math.min(N - 1, i + 1)] - hgt[j * N + Math.max(0, i - 1)], gy = hgt[Math.min(N - 1, j + 1) * N + i] - hgt[Math.max(0, j - 1) * N + i];
        const lit = Math.max(-0.4, Math.min(0.4, (-gx - gy) / 2000 * 1.5));
        let r: number, g: number, b: number;
        if (f.sea) { const dep = Math.min(1, Math.max(0, -h) / 3000); r = 34 - dep * 14; g = 92 - dep * 36; b = 136 - dep * 42; }
        else if (f.snow > 50) { r = 232; g = 236; b = 242; }
        else if (f.bare > 50) { r = 206; g = 180; b = 128; }
        else { const t = f.tree / 100; r = 128 - t * 58; g = 160 - t * 50; b = 84 - t * 30; if (h > 2500) { r = 140; g = 134; b = 120; } }
        const m = 1 + lit;
        d[k * 4] = Math.min(255, r * m); d[k * 4 + 1] = Math.min(255, g * m); d[k * 4 + 2] = Math.min(255, b * m); d[k * 4 + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    o = { cv, gx0, gy0, tilesPerPx: KM };
    this.overviews.set(w, o);
    return o;
  }
  /** Zoomed out: the region from the overview, the window's own land on top of it where it reaches, the
   *  fog, and people and buildings as marks big enough to find. */
  private drawFar(c: CanvasRenderingContext2D, w: World, W: number, H: number, z: number) {
    const ov = this.overviewFor(w);
    c.imageSmoothingEnabled = true;
    const ox = (ov.gx0 - w.ox) * T, oy = (ov.gy0 - w.oy) * T, side = ov.cv.width * ov.tilesPerPx * T;
    c.drawImage(ov.cv, ox, oy, side, side);
    // the unknown beyond the window: a veil over the whole map, lifted where people have been
    c.fillStyle = "rgba(8,10,16,.55)";
    c.fillRect(ox, oy, side, side);
    // the window's own land, painted at 2 px a tile, with its fog
    const TP = tpOf(w);
    c.drawImage(this.terrain, 0, 0, w.w * TP, w.h * TP, 0, 0, w.w * T, w.h * T);
    // its fog at the same strength as the veil outside, so unseen land in and out of the window looks alike
    if (w.seenCount < w.seen.length) { const FS = this.fogScale(w); c.globalAlpha = 0.64; c.drawImage(this.fogFor(w), 0, 0, w.w * FS, w.h * FS, 0, 0, w.w * T, w.h * T); c.globalAlpha = 1; }
    // buildings and people as marks that keep their size on screen
    const px = 1 / z;
    for (const b of w.buildings) { const def = BUILDING[b.kind], sz = Math.max((def?.size ?? 1) * T, 9 * px); c.fillStyle = "#e8a33c"; c.fillRect(b.x * T + T - sz / 2, b.y * T + T - sz / 2, sz, sz); c.strokeStyle = "rgba(0,0,0,.6)"; c.lineWidth = 1.5 * px; c.strokeRect(b.x * T + T - sz / 2, b.y * T + T - sz / 2, sz, sz); }
    for (const u of w.units) { c.fillStyle = "#fff4dc"; c.beginPath(); c.arc(this.ux(u) * T, this.uy(u) * T, Math.max(T * 0.3, 4 * px), 0, 7); c.fill(); c.strokeStyle = "rgba(0,0,0,.7)"; c.lineWidth = 1.2 * px; c.stroke(); }
    // night
    const env = this.env;
    if (env && settings.dayNight) {
      const dark = (1 - env.light) * (1 - 0.28 * (env.moon ?? 0));
      if (dark > 0.01) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = `rgba(10,14,34,${Math.min(0.7, dark * 0.75)})`; c.fillRect(0, 0, W, H); }
    }
    // scale bar
    c.setTransform(1, 0, 0, 1, 0, 0);
    const mPerPx = (TILE_M_R / (T * z)), nice = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000];
    const m = nice.find((v) => v / mPerPx > 90) ?? nice[nice.length - 1], len = m / mPerPx, dpr = W / Math.max(1, this.rect().width);
    const bx = 16 * dpr, by = H - 18 * dpr;
    c.fillStyle = "rgba(10,12,18,.65)"; c.fillRect(bx - 6 * dpr, by - 16 * dpr, len + 12 * dpr, 24 * dpr);
    c.fillStyle = "#e8e2d4"; c.fillRect(bx, by, len, 2 * dpr);
    c.font = `600 ${Math.round(11 * dpr)}px 'IBM Plex Mono', monospace`; c.textBaseline = "bottom";
    c.fillText(m >= 1000 ? `${m / 1000} km` : `${m} m`, bx, by - 3 * dpr);
  }

  /** Night, weather and falling things, drawn over the whole screen. */
  private drawSky(env: Env, W: number, H: number, z: number, x0: number, y0: number, x1: number, y1: number, time: number) {
    const c = this.ctx, w = this.world, cam = this.cam;
    // a full moon high in the sky lights the night a little (silvery, not warm)
    const dark = settings.dayNight && !this.lens ? (1 - env.light) * (1 - 0.28 * (env.moon ?? 0)) : 0;
    const wx = settings.weather;
    const dt = Math.min(0.05, (time - (this.lastSky || time)) / 1000);
    this.lastSky = time;
    // cloud cover and fog dim the day
    if (wx && (env.weather === "cloudy" || env.weather === "rain" || env.weather === "storm" || env.weather === "snow")) {
      c.fillStyle = `rgba(60,70,90,${0.12 + env.intensity * 0.12})`; c.fillRect(0, 0, W, H);
      // v0.224: wet, grey days wash the colour out of the land a little
      if (env.weather === "rain" || env.weather === "storm") {
        c.globalCompositeOperation = "saturation"; c.fillStyle = `rgba(128,128,128,${0.1 + env.intensity * 0.18})`; c.fillRect(0, 0, W, H);
        c.globalCompositeOperation = "source-over";
      }
    }
    // v0.215: even by day a burning campfire warms the ground around it, a soft amber pool the camp gathers in
    if (w.surface === "earth" && w.fireLit && dark < 0.6) {
      const k = (1 - dark / 0.6) * 0.07;
      c.globalCompositeOperation = "screen";
      for (const b of w.buildings) {
        if (b.kind !== "campfire") continue;
        const size = BUILDING[b.kind].size;
        if (b.x + size < x0 - 6 || b.x > x1 + 6 || b.y + size < y0 - 6 || b.y > y1 + 6) continue;
        const px = W / 2 + ((b.x + size / 2) * T - cam.x) * z, py = H / 2 + ((b.y + size / 2) * T - cam.y) * z, r = 190 * z * (1 + Math.sin(time / 400) * 0.02);
        const g = c.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, `rgba(255,180,80,${k * 3})`); g.addColorStop(0.6, `rgba(255,170,70,${k * 1.8})`); g.addColorStop(0.85, `rgba(255,170,70,${k * 0.5})`); g.addColorStop(1, "rgba(255,170,70,0)");
        c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2);
      }
      c.globalCompositeOperation = "source-over";
    }
    if (dark > 0.02) {
      c.fillStyle = `rgba(8,12,34,${dark * 0.62})`; c.fillRect(0, 0, W, H);
      // warm light from buildings and the fire at night
      c.globalCompositeOperation = "lighter";
      const toScreen = (px: number, py: number) => ({ x: W / 2 + (px - cam.x) * z, y: H / 2 + (py - cam.y) * z });
      for (const b of w.buildings) {
        const size = BUILDING[b.kind].size;
        if (b.x + size < x0 || b.x > x1 || b.y + size < y0 || b.y > y1) continue;
        if (EMPTY && b.kind === "camp") continue; // restart: the starting spot is only a pile, it gives no light
        if (b.kind === "campfire" && w.fire?.uid === b.uid && w.fire.stage !== "lit") { if (w.fire.stage !== "embers") continue; }
        const p = toScreen((b.x + size / 2) * T, (b.y + size / 2) * T);
        // restart #6: the campfire lights about 30 m round it (embers only a faint red glow)
        const ember = b.kind === "campfire" && w.fire?.uid === b.uid && w.fire.stage === "embers";
        const r = (b.kind === "campfire" ? (EMPTY ? (ember ? 1.2 : LIGHT_TILES + 1.6) * T : 110) : 40 + size * 22) * z * (b.kind === "campfire" ? 1 + Math.sin(time / 90) * 0.04 : 1);
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(255,${ember ? 110 : 170},80,${(b.kind === "glasshouse" ? (w.glassCoal > 0 ? 0.5 : 0) : b.kind === "campfire" && EMPTY ? (ember ? 0.3 : 0.55) : 0.28) * dark})`);
        if (b.kind === "campfire" && EMPTY && !ember) g.addColorStop(0.6, `rgba(255,160,70,${0.3 * dark})`);
        g.addColorStop(1, "rgba(255,170,80,0)");
        c.fillStyle = g; c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      }
      // v0.138: the camp's torches throw their own small pools of light
      if (w.surface === "earth" && w.game.has("torches")) for (const b of w.buildings) {
        if (b.kind !== "camp") continue;
        const size = BUILDING[b.kind].size;
        for (const dx of [-30, 30]) {
          const p = toScreen((b.x + size / 2) * T + dx, (b.y + size) * T - 28), r = 52 * z * (1 + Math.sin(time / 70 + dx) * 0.05);
          const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, `rgba(255,175,85,${0.32 * dark})`); g.addColorStop(1, "rgba(255,160,70,0)");
          c.fillStyle = g; c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        }
      }
      // v0.94: pools of light under the street lamps, in each lamp's colour
      const lamp = w.lampsLit > 0 ? lampFor(w.game.has) : undefined;
      if (lamp) {
        const [lr, lg, lb] = lamp.glow, rr = (lamp.id === "gas" ? 46 : lamp.id === "tungsten" ? 60 : 78) * z, a = (lamp.id === "gas" ? 0.3 : 0.36) * dark;
        for (const i of w.lampTiles()) {
          const lx = i % w.w, ly = (i / w.w) | 0;
          if (lx < x0 - 2 || lx > x1 + 2 || ly < y0 - 2 || ly > y1 + 2) continue;
          const p = toScreen(lx * T + (lamp.id === "gas" ? 4 : 12), ly * T + T - 6);
          const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
          g.addColorStop(0, `rgba(${lr},${lg},${lb},${a})`); g.addColorStop(1, `rgba(${lr},${lg},${lb},0)`);
          c.fillStyle = g; c.fillRect(p.x - rr, p.y - rr, rr * 2, rr * 2);
        }
      }
      // v0.121: eyes in the dark beyond the firelight, watching the camp: fewer once dogs keep guard
      if (w.surface === "earth" && dark > 0.4) {
        const pr = predatorOf(w.game.s.loc), night = Math.floor((w.game.s.t + 720) / 1440), n = Math.round((1 + pr.danger * 3) * (w.game.has("dogs") ? 0.5 : 1));
        const hh = (a: number, b: number) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
        const [er, eg, eb] = [1, 3, 5].map((i) => parseInt(pr.eyes.slice(i, i + 2), 16));
        for (let i = 0; i < n; i++) {
          const ang = hh(night, i) * 6.283 + Math.sin(time / 9000 + i) * 0.15, rad = 5 + hh(night, i + 50) * 4;
          const ex = w.camp.x + 1 + Math.cos(ang) * rad, ey = w.camp.y + 1 + Math.sin(ang) * rad * 0.8;
          if (ex < x0 - 1 || ex > x1 + 1 || ey < y0 - 1 || ey > y1 + 1) continue;
          const ph = (time / 1000 + hh(night, i + 99) * 40) % 9, open = ph < 6.6 ? 1 : ph < 6.75 ? 0 : ph < 8.2 ? (ph < 7.8 ? 0 : 1) : 1; // they blink, and now and then look away
          if (!open) continue;
          const p = toScreen(ex * T, ey * T), a = Math.min(1, (dark - 0.4) * 3), gap = 3.4 * z;
          for (const dx of [-gap, gap]) {
            const gr = c.createRadialGradient(p.x + dx, p.y, 0, p.x + dx, p.y, 4.5 * z);
            gr.addColorStop(0, `rgba(${er},${eg},${eb},${0.45 * a})`); gr.addColorStop(1, `rgba(${er},${eg},${eb},0)`);
            c.fillStyle = gr; c.fillRect(p.x + dx - 4.5 * z, p.y - 4.5 * z, 9 * z, 9 * z);
            c.fillStyle = `rgba(${Math.min(255, er + 40)},${Math.min(255, eg + 40)},${Math.min(255, eb + 60)},${a})`;
            c.beginPath(); c.ellipse(p.x + dx, p.y, 1.5 * z, 1.05 * z, dx < 0 ? 0.25 : -0.25, 0, 7); c.fill();
          }
        }
      }
      c.globalCompositeOperation = "source-over";
    }
    // v0.96: a lightning strike on a building: a forked bolt from the cloud base and a flash over everything
    if (w.bolt && w.bolt !== this.seenBolt) { this.seenBolt = w.bolt; this.boltAt = time; }
    const since = time - this.boltAt;
    if (w.bolt && since < 450 && motionOK()) {
      const bx = W / 2 + (w.bolt.x * T - cam.x) * z, by = H / 2 + (w.bolt.y * T - cam.y) * z - 6 * z;
      const fade = 1 - since / 450, flick = since < 90 || (since > 160 && since < 230) ? 1 : 0.45;
      c.fillStyle = `rgba(225,232,255,${0.35 * fade * flick})`; c.fillRect(0, 0, W, H);
      let seed = w.bolt.uid * 7919 + 13;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const path = (x0: number, y0: number, x1: number, y1: number, n: number) => { const pts: [number, number][] = [[x0, y0]]; for (let k = 1; k < n; k++) { const f = k / n; pts.push([x0 + (x1 - x0) * f + (rnd() - 0.5) * 26 * z, y0 + (y1 - y0) * f]); } pts.push([x1, y1]); return pts; };
      const main = path(bx + (rnd() - 0.5) * 120 * z, -10, bx, by, 14);
      const stroke = (pts: [number, number][], wdt: number, col: string) => { c.strokeStyle = col; c.lineWidth = wdt; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); };
      c.lineJoin = "round"; c.globalCompositeOperation = "lighter";
      stroke(main, 7 * z, `rgba(150,170,255,${0.35 * fade * flick})`);
      stroke(main, 2 * z, `rgba(255,255,255,${fade * flick})`);
      for (let f = 0; f < 3; f++) { const at = main[3 + Math.floor(rnd() * 7)]; const end: [number, number] = [at[0] + (rnd() - 0.5) * 90 * z, at[1] + (40 + rnd() * 60) * z]; stroke(path(at[0], at[1], end[0], end[1], 5), 1.2 * z, `rgba(220,230,255,${0.7 * fade * flick})`); }
      const g0 = c.createRadialGradient(bx, by, 0, bx, by, 40 * z); g0.addColorStop(0, `rgba(255,255,255,${0.8 * fade})`); g0.addColorStop(1, "rgba(160,180,255,0)");
      c.fillStyle = g0; c.fillRect(bx - 40 * z, by - 40 * z, 80 * z, 80 * z);
      c.globalCompositeOperation = "source-over";
    }
    // v0.102: a satellite re-entering: a slow fiery streak breaking up across the sky
    const re = w.game.s.reentries ?? 0;
    if (this.seenReentry < 0) this.seenReentry = re;
    if (re > this.seenReentry) { this.seenReentry = re; this.reentryAt = time; }
    const rs = (time - this.reentryAt) / 4000;
    if (rs >= 0 && rs < 1 && w.surface === "earth") {
      const sx = W * (0.12 + 0.76 * rs), sy = H * (0.2 + 0.16 * rs), vis = Math.min(1, 0.45 + dark * 1.2) * (rs < 0.1 ? rs * 10 : rs > 0.8 ? (1 - rs) * 5 : 1);
      const L = 90, dx = -L, dy = -L * 0.22;
      for (let k = 0; k < (rs > 0.45 ? 4 : 1); k++) {
        const ox = -k * 11, oy = k ? (k % 2 ? 4 : -4) : 0, hx = sx + ox, hy = sy + oy;
        const tail = c.createLinearGradient(hx, hy, hx + dx, hy + dy);
        tail.addColorStop(0, `rgba(255,236,190,${vis})`); tail.addColorStop(0.35, `rgba(255,150,70,${0.6 * vis})`); tail.addColorStop(1, "rgba(255,110,50,0)");
        c.strokeStyle = tail; c.lineCap = "round"; c.lineWidth = k ? 1.6 : 3; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + dx, hy + dy); c.stroke();
        const glow = c.createRadialGradient(hx, hy, 0, hx, hy, k ? 5 : 9); glow.addColorStop(0, `rgba(255,250,235,${vis})`); glow.addColorStop(1, "rgba(255,200,120,0)");
        c.fillStyle = glow; c.beginPath(); c.arc(hx, hy, k ? 5 : 9, 0, 7); c.fill();
      }
    }
    // v0.114: the aurora after a solar storm: folded curtains of green (oxygen at 557.7 nm), red above them (oxygen at
    // 630 nm, the colour seen far south in the great storms), rippling slowly along the top of the sky
    const au = w.aurora;
    if (au && w.surface === "earth" && dark > 0.35 && w.game.s.t < au.until) {
      const a = Math.min(1, (dark - 0.35) * 2.5) * (au.g >= 5 ? 1 : 0.75), sec = time / 1000;
      c.globalCompositeOperation = "lighter";
      // one gradient in unit space, stretched to each column's height
      const gr = c.createLinearGradient(0, 0, 0, 1);
      gr.addColorStop(0, au.g >= 5 ? "rgba(220,50,90,0.35)" : "rgba(120,60,160,0)");
      gr.addColorStop(0.45, "rgba(60,230,140,0.32)");
      gr.addColorStop(0.92, "rgba(120,255,170,0.5)");
      gr.addColorStop(1, "rgba(80,255,160,0)");
      c.fillStyle = gr;
      const cols = Math.ceil(W / 6);
      for (let i = 0; i < cols; i++) {
        const xx = i * 6, ph = xx / W;
        const fold = Math.sin(ph * 9 + sec * 0.25) * 0.5 + Math.sin(ph * 23 - sec * 0.6) * 0.3 + Math.sin(ph * 3.1 + sec * 0.1) * 0.6;
        // fine vertical rays along the curtain, shimmering
        const k = Math.max(0, 0.35 + 0.5 * fold) * a * (0.65 + 0.35 * Math.sin(i * 1.93 + sec * 1.3) * Math.sin(i * 0.71 - sec * 0.4));
        if (k <= 0.01) continue;
        const base = H * (0.3 + 0.08 * Math.sin(ph * 5 + sec * 0.2)), top = base - H * (0.26 + 0.1 * Math.max(0, fold));
        c.save(); c.globalAlpha = Math.min(1, k); c.translate(xx, top); c.scale(1, base - top); c.fillRect(0, 0, 6, 1); c.restore();
      }
      c.globalCompositeOperation = "source-over";
    }
    // v0.107: the space station passing over: a bright steady point crossing the sky in a few minutes, once an orbit,
    // seen after dusk and before dawn while it is still in sunlight high above
    const stn = w.game.s.station;
    if (stn && w.surface === "earth" && dark > 0.25) {
      const ph = (w.game.s.t % 92) / 6;
      if (ph < 1) {
        const sx = W * (0.05 + 0.9 * ph), sy = H * (0.5 - 0.28 * Math.sin(Math.PI * ph)), vis = Math.min(1, (dark - 0.25) * 3) * Math.min(1, ph * 8, (1 - ph) * 8);
        const r0 = 2.4 + Math.min(1.6, stn.modules * 0.15);
        // a faint trail behind it, the eye's memory of a moving light
        const tx = sx - W * 0.9 / 6 * 0.5, ty = H * (0.5 - 0.28 * Math.sin(Math.PI * Math.max(0, ph - 0.08)));
        const tr = c.createLinearGradient(sx, sy, tx, ty); tr.addColorStop(0, `rgba(255,250,235,${0.45 * vis})`); tr.addColorStop(1, "rgba(255,250,235,0)");
        c.strokeStyle = tr; c.lineWidth = r0 * 0.9; c.lineCap = "round"; c.beginPath(); c.moveTo(sx, sy); c.lineTo(tx, ty); c.stroke();
        const glow = c.createRadialGradient(sx, sy, 0, sx, sy, r0 * 4); glow.addColorStop(0, `rgba(255,252,240,${vis})`); glow.addColorStop(1, "rgba(255,250,230,0)");
        c.fillStyle = glow; c.beginPath(); c.arc(sx, sy, r0 * 4, 0, 7); c.fill();
        c.fillStyle = `rgba(255,255,255,${vis})`; c.beginPath(); c.arc(sx, sy, r0, 0, 7); c.fill();
      }
    }
    this.drawAmbience(env, W, H, z, dark, time, dt);
    this.drawAtmos(env, W, H, z, dark, time, dt, x0, y0, x1, y1);
    if (!wx) return;
    if (env.weather === "fog" && env.intensity > 0.02) { c.fillStyle = `rgba(200,205,215,${env.intensity * 0.42})`; c.fillRect(0, 0, W, H); }
    // particles live in screen space
    const q = settings.quality === "low" ? 0.35 : settings.quality === "medium" ? 0.7 : 1;
    const motion = motionOK();
    let want = 0, kind = 0; // 1 rain, 2 snow, 3 leaves
    if ((env.weather === "rain" || env.weather === "storm") && env.intensity > 0.05) { kind = 1; want = Math.round((env.weather === "storm" ? 420 : 240) * env.intensity * q); }
    else if (env.weather === "snow" && env.intensity > 0.05) { kind = 2; want = Math.round(260 * env.intensity * q); }
    else if (env.season === 2) { kind = 3; want = Math.round(26 * q); }
    else if (env.season === 0 && env.light > 0.5) { kind = 4; want = Math.round(14 * q); } // drifting blossom
    if (!motion) want = Math.min(want, 40);
    const ps = this.parts;
    while (ps.length < want) ps.push(this.spawn(kind, W, H, true));
    if (ps.length > want) ps.length = want;
    const d = W / Math.max(1, this.rect().width);
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (p.c !== kind) { ps[i] = this.spawn(kind, W, H, true); continue; }
      if (motion) { p.x += p.vx * dt * d; p.y += p.vy * dt * d; if (kind >= 2) p.x += Math.sin(time / 700 + p.s) * 12 * dt * d; }
      if (p.y > H + 10 || p.x < -20 || p.x > W + 20) { ps[i] = this.spawn(kind, W, H, false); continue; }
      if (kind === 1) { c.strokeStyle = `rgba(190,210,235,${0.12 + p.r * 0.36})`; c.lineWidth = d * (0.5 + p.r * 0.8); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.024 * d, p.y - p.vy * 0.024 * d); c.stroke(); }
      else if (kind === 2) { c.fillStyle = "rgba(250,252,255,.85)"; c.beginPath(); c.arc(p.x, p.y, p.r * d, 0, 7); c.fill(); }
      else {
        c.save(); c.translate(p.x, p.y); c.rotate(time / 500 + p.s);
        c.fillStyle = kind === 3 ? LEAF[Math.floor(p.s * 10) % LEAF.length] : "rgba(255,214,228,.9)";
        c.fillRect(-p.r * d, -p.r * 0.5 * d, p.r * 2 * d, p.r * d); c.restore();
      }
    }
    if (env.weather === "storm" && env.intensity > 0.4 && motion) {
      if (this.flash <= 0 && Math.random() < dt * 0.08) this.flash = 0.25;
      if (this.flash > 0) { this.flash -= dt; c.fillStyle = `rgba(230,235,255,${Math.max(0, this.flash) * 1.4})`; c.fillRect(0, 0, W, H); }
    }
  }
  private drawStalls(c: CanvasRenderingContext2D, w: World, x0: number, y0: number, x1: number, y1: number, time: number) {
    const m = c.getTransform(), dpr = c.canvas.clientWidth ? c.canvas.width / c.canvas.clientWidth : 1;
    let any = false;
    const stalls = w.stalls();
    if (!stalls.size) return;
    for (const b of w.buildings) {
      const size = BUILDING[b.kind].size;
      if (b.x + size < x0 || b.x > x1 || b.y + size < y0 || b.y > y1) continue;
      const why = stalls.get(b.uid);
      if (!why) continue;
      if (!any) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.textAlign = "center"; c.textBaseline = "middle"; any = true; }
      const glyph = STALL_GLYPH[why] ?? "!", r = 8 * dpr;
      const x = m.a * (b.x + size / 2) * T + m.e, y = m.d * b.y * T + m.f - 6 * dpr;
      // a slow breath, not a blink: calm enough to leave on screen
      const k = 0.75 + 0.25 * Math.sin(time / 700 + b.uid);
      c.globalAlpha = k;
      c.fillStyle = "rgba(14,16,24,.85)"; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.lineWidth = 1.5 * dpr; c.strokeStyle = why === "full" ? "#7fb3e6" : "#e9a23b"; c.stroke();
      c.fillStyle = "#f2efe6"; c.font = `700 ${Math.round(10 * dpr)}px 'IBM Plex Sans', sans-serif`; c.fillText(glyph, x, y + 0.5 * dpr);
    }
    if (any) { c.globalAlpha = 1; c.restore(); }
  }
  /** Crates of finished goods stacked beside a building, waiting for a hauler. */
  private drawPile(uid: number, x: number, y: number) {
    const pile = this.world.piles.get(uid);
    if (!pile) return;
    const c = this.ctx;
    let i = 0;
    for (const [k, v] of Object.entries(pile)) {
      const n = Math.min(6, Math.ceil(v! / 5));
      for (let j = 0; j < n; j++, i++) {
        const cx = x - 5 - (i % 4) * 7, cy = y + 2 - Math.floor(i / 4) * 6; // v0.154: along the front edge, clear of the yard's own work
        c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(cx - 3, cy + 1, 7, 2);
        c.fillStyle = "#8a6a44"; c.fillRect(cx - 3, cy - 5, 6, 6);
        c.fillStyle = RESOURCE_COLOR[k] ?? "#ccc"; c.fillRect(cx - 2, cy - 4, 4, 2);
        c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 0.6; c.strokeRect(cx - 3, cy - 5, 6, 6);
      }
    }
  }
  private lastSky = 0;
  /** deer, hares and butterflies: they keep their distance from people */
  critters: { kind: "deer" | "hare" | "butterfly" | "duck" | "heron"; x: number; y: number; tx: number; ty: number; f: number; s: number; moving: boolean; t: number }[] = [];
  private critterT = 0;
  private updateCritters(w: World, x0: number, y0: number, x1: number, y1: number, t: number) {
    const dt = Math.min(0.1, Math.max(0, t - (this.critterT || t))); this.critterT = t;
    const env = this.env, day = (env?.light ?? 1) > 0.35, warm = env ? env.season === 0 || env.season === 1 : true;
    const want = { deer: 3, hare: 4, butterfly: day && warm && env?.weather !== "rain" && env?.weather !== "storm" ? 8 : 0, duck: env?.season === 3 ? 0 : 6, heron: day ? 1 : 0 };
    const count = (k: string) => this.critters.filter((c) => c.kind === k).length;
    const r = Math.random;
    for (const kind of ["deer", "hare", "butterfly", "duck", "heron"] as const) {
      if (count(kind) >= want[kind] || r() > dt * 2) continue;
      // somewhere just in view, on open land, away from the camp
      const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), tile = w.tiles[(y | 0) * w.w + (x | 0)];
      const wet = (a: number, b: number) => w.tiles[(b | 0) * w.w + (a | 0)] === Tile.Water;
      const bank = (a: number, b: number) => wet(a + 1, b) || wet(a - 1, b) || wet(a, b + 1) || wet(a, b - 1);
      // v0.39: ducks paddle near the bank; a heron stands at the water's edge
      if (kind === "duck") { if (!wet(x, y) || (wet(x + 2, y) && wet(x - 2, y) && wet(x, y + 2) && wet(x, y - 2))) continue; }
      else if (kind === "heron") { if (wet(x, y) || !bank(x, y) || Math.hypot(x - w.camp.x, y - w.camp.y) < 10) continue; }
      else if (tile !== Tile.Grass && tile !== Tile.Forest) continue;
      if (kind !== "butterfly" && Math.hypot(x - w.camp.x, y - w.camp.y) < 10) continue;
      this.critters.push({ kind, x, y, tx: x, ty: y, f: 1, s: r() * 10, moving: false, t: 0 });
    }
    for (let i = this.critters.length - 1; i >= 0; i--) {
      const k = this.critters[i];
      if ((k.kind === "butterfly" || k.kind === "heron" || k.kind === "duck") && want[k.kind] === 0) { this.critters.splice(i, 1); continue; }
      if (k.x < x0 - 8 || k.x > x1 + 8 || k.y < y0 - 8 || k.y > y1 + 8) { this.critters.splice(i, 1); continue; }
      k.t -= dt;
      // too close to someone: run
      const near = k.kind === "butterfly" ? undefined : w.units.find((u) => Math.abs(u.x - k.x) < 3.5 && Math.abs(u.y - k.y) < 3.5);
      if (near && k.kind === "heron") { this.critters.splice(i, 1); continue; } // it lifts off and is gone
      if (near) { const a = Math.atan2(k.y - near.y, k.x - near.x); k.tx = k.x + Math.cos(a) * 6; k.ty = k.y + Math.sin(a) * 6; k.t = 2; }
      else if (k.t <= 0) {
        k.t = k.kind === "butterfly" ? 0.6 + r() : 2 + r() * 5;
        if (k.kind === "heron") { k.t = 6 + r() * 10; continue; } // herons stand very still
        const reach = k.kind === "butterfly" ? 1.5 : k.kind === "hare" ? 2 : 3;
        if (k.kind === "butterfly" || r() < 0.5) { k.tx = k.x + (r() - 0.5) * reach * 2; k.ty = k.y + (r() - 0.5) * reach * 2; }
      }
      const tile = w.tiles[(k.ty | 0) * w.w + (k.tx | 0)];
      if (k.kind === "duck" ? tile !== Tile.Water : k.kind !== "butterfly" && (tile === Tile.Water || tile === undefined || w.buildingAt(k.tx | 0, k.ty | 0))) { k.tx = k.x; k.ty = k.y; }
      const dx = k.tx - k.x, dy = k.ty - k.y, d = Math.hypot(dx, dy);
      const sp = (k.kind === "duck" ? (near ? 1.6 : 0.4) : near ? (k.kind === "hare" ? 6 : 5) : k.kind === "butterfly" ? 1.2 : k.kind === "hare" ? 1.6 : 0.8) * dt;
      k.moving = d > 0.05;
      if (k.moving) { const m = Math.min(1, sp / d); k.x += dx * m; k.y += dy * m; if (Math.abs(dx) > 0.01) k.f = dx > 0 ? 1 : -1; }
    }
  }
  private birds: { x: number; y: number; vx: number; vy: number; n: number; s: number }[] = [];
  private flies: { x: number; y: number; a: number; s: number }[] = [];
  /** Golden hours, drifting cloud shadows, birds by day and fireflies on warm nights. */
  private drawAmbience(env: Env, W: number, H: number, z: number, dark: number, time: number, dt: number) {
    const c = this.ctx, cam = this.cam, motion = motionOK(), d = W / Math.max(1, this.rect().width);
    // a soft cinematic vignette
    if (settings.quality !== "low") {
      const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.6);
      vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, `rgba(4,6,14,${0.22 + dark * 0.2})`);
      c.fillStyle = vg; c.fillRect(0, 0, W, H);
    }
    const tod = env.timeOfDay ?? 0.5;
    // warm light around sunrise and sunset
    // v0.197: a wider golden hour, rosier at dawn and deeper orange at dusk
    const dawnG = env.sunrise === undefined ? 0 : Math.max(0, 1 - Math.abs(tod - env.sunrise - 0.02) / 0.075);
    const duskG = env.sunset === undefined ? 0 : Math.max(0, 1 - Math.abs(tod - env.sunset + 0.02) / 0.075);
    if ((dawnG > 0.01 || duskG > 0.01) && settings.dayNight) {
      c.globalCompositeOperation = "soft-light";
      if (dawnG > 0.01) { c.fillStyle = `rgba(255,150,140,${dawnG * 0.42})`; c.fillRect(0, 0, W, H); }
      if (duskG > 0.01) { c.fillStyle = `rgba(255,140,50,${duskG * 0.5})`; c.fillRect(0, 0, W, H); }
      c.globalCompositeOperation = "source-over";
    }
    // cloud shadows drift across the land in world space
    if (settings.weather && env.light > 0.3 && (env.weather === "clear" || env.weather === "cloudy")) {
      const wt = time / 1000, n = env.weather === "cloudy" ? 9 : 5, ww = this.world.w * T, wh = this.world.h * T;
      for (let i = 0; i < n; i++) {
        const sx = ((i * 7919.3 + wt * 9 * T * 0.12) % ww + ww) % ww, sy = ((i * 3571.7 + wt * 4 * T * 0.12) % wh + wh) % wh;
        const x = W / 2 + (sx - cam.x) * z, y = H / 2 + (sy - cam.y) * z, r = (480 + (i % 3) * 200) * z;
        if (x < -r || y < -r || x > W + r || y > H + r) continue;
        // v0.212: a shadow darkens what is under it (multiply) instead of laying grey over it, and fades out softly
        const g = c.createRadialGradient(x, y, 0, x, y, r), k = 0.16 * env.light;
        const tint = (a: number) => `rgb(${Math.round(255 - 40 * a)},${Math.round(255 - 35 * a)},${Math.round(255 - 24 * a)})`;
        g.addColorStop(0, tint(k / 0.16)); g.addColorStop(0.5, tint(k / 0.16 * 0.6)); g.addColorStop(1, "rgb(255,255,255)");
        c.globalCompositeOperation = "multiply"; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = "source-over";
      }
    }
    if (!motion) return;
    // a small flock now and then on fine days
    if (env.light > 0.6 && env.weather !== "storm" && env.weather !== "rain" && env.season !== 3 && this.birds.length < 1 && Math.random() < dt * 0.04) {
      const fromLeft = Math.random() < 0.5, y = H * (0.15 + Math.random() * 0.6), n = 3 + Math.floor(Math.random() * 6);
      this.birds.push({ x: fromLeft ? -40 : W + 40, y, vx: (fromLeft ? 1 : -1) * (70 + Math.random() * 40), vy: (Math.random() - 0.5) * 18, n, s: Math.random() * 6 });
    }
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const f = this.birds[i];
      f.x += f.vx * dt * d; f.y += f.vy * dt * d;
      if (f.x < -120 || f.x > W + 120) { this.birds.splice(i, 1); continue; }
      c.strokeStyle = "rgba(30,30,36,.75)"; c.lineWidth = 1.4 * d;
      for (let k = 0; k < f.n; k++) {
        const row = Math.ceil(k / 2), side = k % 2 ? 1 : -1;
        const bx = f.x - Math.sign(f.vx) * row * 14 * d, by = f.y + side * row * 9 * d;
        const flap = Math.sin(time / 110 + k * 1.3 + f.s) * 4 * d, s = 6 * d;
        c.beginPath(); c.moveTo(bx - s, by - flap); c.quadraticCurveTo(bx - s * 0.4, by - 2 * d, bx, by); c.quadraticCurveTo(bx + s * 0.4, by - 2 * d, bx + s, by - flap); c.stroke();
        // a faint shadow far below
        c.fillStyle = "rgba(0,0,0,.08)"; c.beginPath(); c.ellipse(bx + 30 * d, by + 70 * d, 3 * d, 1.5 * d, 0, 0, 7); c.fill();
      }
    }
    // fireflies on spring and summer nights
    const want = dark > 0.45 && (env.season === 0 || env.season === 1) && env.weather !== "rain" && env.weather !== "storm" ? Math.round(36 * (settings.quality === "low" ? 0.4 : 1)) : 0;
    while (this.flies.length < want) this.flies.push({ x: Math.random() * W, y: Math.random() * H, a: Math.random() * 6, s: Math.random() * 6 });
    if (this.flies.length > want) this.flies.length = want;
    if (this.flies.length) {
      c.globalCompositeOperation = "lighter";
      for (const f of this.flies) {
        f.a += dt * (0.6 + (f.s % 1)); f.x += Math.cos(f.a * 1.3 + f.s) * 14 * dt * d; f.y += Math.sin(f.a + f.s * 2) * 10 * dt * d;
        if (f.x < 0) f.x += W; if (f.x > W) f.x -= W; if (f.y < 0) f.y += H; if (f.y > H) f.y -= H;
        const blink = Math.max(0, Math.sin(time / 600 + f.s * 5)) * Math.min(1, (dark - 0.45) * 4);
        if (blink < 0.05) continue;
        const r = 7 * d;
        const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        g.addColorStop(0, `rgba(220,255,140,${0.9 * blink})`); g.addColorStop(1, "rgba(220,255,140,0)");
        c.fillStyle = g; c.fillRect(f.x - r, f.y - r, r * 2, r * 2);
      }
      c.globalCompositeOperation = "source-over";
    }
  }
  private motes: { x: number; y: number; s: number }[] = [];
  private mist: { x: number; y: number; r: number; s: number }[] = [];
  private splashes: { x: number; y: number; t: number }[] = [];
  private petals: { x: number; y: number; s: number }[] = [];
  private meteor?: { x: number; y: number; vx: number; vy: number; t: number };
  /** v0.197: the air itself. A colour grade that drifts through the day (cool morning, warm afternoon, a violet
   *  blue hour after sunset), shafts of low sun, mist lying in the hollows at dawn, motes turning in summer
   *  light, the sun glinting off water, and rain splashing on the ground. No sprites: all light and air. */
  private drawAtmos(env: Env, W: number, H: number, z: number, dark: number, time: number, dt: number, x0: number, y0: number, x1: number, y1: number) {
    if (this.lens || settings.quality === "low") return;
    const c = this.ctx, cam = this.cam, w = this.world, motion = motionOK(), d = W / Math.max(1, this.rect().width);
    const tod = env.timeOfDay ?? 0.5, sr = env.sunrise ?? 0.25, ss = env.sunset ?? 0.75;
    const clear = env.weather === "clear" || env.weather === "cloudy";
    const day = Math.max(0, Math.min(1, (env.light - 0.3) / 0.5));
    // the grade: before noon a touch cool and clear, after noon a touch warm, and after sunset a violet blue hour
    if (settings.dayNight) {
      const noon = (sr + ss) / 2, am = Math.max(0, Math.min(1, (noon - tod) / Math.max(0.05, noon - sr))), pm = Math.max(0, Math.min(1, (tod - noon) / Math.max(0.05, ss - noon)));
      c.globalCompositeOperation = "soft-light";
      if (am > 0.02) { c.fillStyle = `rgba(150,190,255,${0.14 * am * day})`; c.fillRect(0, 0, W, H); }
      if (pm > 0.02) { c.fillStyle = `rgba(255,205,140,${0.16 * pm * day})`; c.fillRect(0, 0, W, H); }
      const blue = Math.max(0, 1 - Math.abs(tod - ss - 0.035) / 0.035) + Math.max(0, 1 - Math.abs(tod - sr + 0.035) / 0.035);
      if (blue > 0.02) { c.fillStyle = `rgba(110,90,200,${0.4 * Math.min(1, blue)})`; c.fillRect(0, 0, W, H); }
      c.globalCompositeOperation = "source-over";
    }
    // shafts of low sun, slanting in from the sun's side and drifting slowly
    const low = Math.max(0, 1 - Math.abs(tod - sr - 0.04) / 0.07) + Math.max(0, 1 - Math.abs(tod - ss + 0.04) / 0.07);
    if (settings.dayNight && clear && low > 0.02) {
      const fromLeft = tod < 0.5, a = Math.min(1, low) * (env.weather === "cloudy" ? 0.5 : 1);
      c.save(); c.globalCompositeOperation = "lighter";
      c.translate(fromLeft ? 0 : W, -H * 0.1); c.rotate(fromLeft ? 0.55 : -0.55);
      for (let i = 0; i < 6; i++) {
        const off = ((i * 263 + time / 90) % (W * 1.4)) - W * 0.2, bw = (60 + (i % 3) * 50) * d;
        // soft on both edges, so a shaft is a glow in the air, not a stripe
        const bx = (fromLeft ? 1 : -1) * off - bw / 2, g = c.createLinearGradient(bx, 0, bx + bw, 0);
        const al = 0.05 * a * (0.6 + 0.4 * Math.sin(time / 2700 + i * 1.7));
        g.addColorStop(0, "rgba(255,214,150,0)"); g.addColorStop(0.5, `rgba(255,214,150,${al})`); g.addColorStop(1, "rgba(255,214,150,0)");
        c.fillStyle = g; c.fillRect(bx, 0, bw, H * 1.6);
      }
      c.restore();
    }
    // mist lying low at dawn, thinning as the sun climbs; thicker in spring and autumn
    const mistA = settings.weather && clear ? Math.max(0, 1 - Math.abs(tod - sr - 0.03) / 0.08) * (env.season === 1 ? 0.5 : 1) : 0;
    if (mistA > 0.02) {
      while (this.mist.length < 6) this.mist.push({ x: Math.random() * w.w * T, y: Math.random() * w.h * T, r: 260 + Math.random() * 280, s: Math.random() * 6 });
      for (const m of this.mist) {
        if (motion) m.x += 6 * dt;
        let sx = W / 2 + (m.x - cam.x) * z, sy = H / 2 + (m.y - cam.y) * z;
        // keep a few banks always near the view
        if (sx < -m.r * z * 2 || sx > W + m.r * z * 2 || sy < -m.r * z || sy > H + m.r * z) { m.x = cam.x + (Math.random() - 0.5) * W / z; m.y = cam.y + (Math.random() - 0.5) * H / z; sx = W / 2 + (m.x - cam.x) * z; sy = H / 2 + (m.y - cam.y) * z; }
        // v0.212: fainter and wider, so it reads as air, not as grey blotches on the grass
        const r = m.r * z * 1.6, g = c.createRadialGradient(sx, sy, 0, sx, sy, r);
        g.addColorStop(0, `rgba(226,232,240,${0.03 * mistA})`); g.addColorStop(0.5, `rgba(226,232,240,${0.015 * mistA})`); g.addColorStop(1, "rgba(226,232,240,0)");
        c.save(); c.translate(sx, sy); c.scale(1.8, 0.6); c.translate(-sx, -sy); c.fillStyle = g; c.fillRect(sx - r, sy - r, r * 2, r * 2); c.restore();
      }
    }
    // motes turning in warm sunlight
    const moteN = settings.weather && clear && day > 0.5 && (env.season === 1 || env.season === 0) ? 28 : 0;
    while (this.motes.length < moteN) this.motes.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 100 });
    if (this.motes.length > moteN) this.motes.length = moteN;
    if (this.motes.length) {
      c.globalCompositeOperation = "lighter";
      for (const m of this.motes) {
        if (motion) { m.x += (Math.sin(time / 1900 + m.s) * 6 + 3) * dt * d; m.y += Math.cos(time / 2300 + m.s * 1.7) * 5 * dt * d; }
        if (m.x > W) m.x -= W; if (m.y < 0) m.y += H; if (m.y > H) m.y -= H;
        const tw = 0.5 + 0.5 * Math.sin(time / 500 + m.s * 3);
        c.fillStyle = `rgba(255,240,200,${0.35 * tw * day})`; c.beginPath(); c.arc(m.x, m.y, (0.8 + (m.s % 1)) * d, 0, 7); c.fill();
      }
      c.globalCompositeOperation = "source-over";
    }
    // the sun glinting off open water: a few short-lived sparkles on water tiles in view
    // v0.200: and by a bright moon, fewer and silver
    const moonlit = (env.moon ?? 0) > 0.5 && env.light < 0.15 && env.weather === "clear";
    if ((day > 0.4 && clear || moonlit) && w.surface === "earth") {
      const bucket = Math.floor(time / 260);
      const hh = (a: number, b: number) => { let h = Math.imul(a ^ 0x27d4eb2d, 0x165667b1) ^ Math.imul(b + 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
      c.globalCompositeOperation = "lighter";
      const step = z < 0.6 ? 2 : 1;
      for (let ty = Math.max(0, y0 | 0); ty <= Math.min(w.h - 1, y1 | 0); ty += step) for (let tx = Math.max(0, x0 | 0); tx <= Math.min(w.w - 1, x1 | 0); tx += step) {
        if (w.tiles[ty * w.w + tx] !== Tile.Water || !w.seen[ty * w.w + tx]) continue;
        const k = hh(tx * 7919 + ty, bucket);
        if (k > (moonlit ? 0.015 : 0.05 * day)) continue;
        const life = (time % 260) / 260, a = Math.sin(life * Math.PI) * (env.weather === "cloudy" ? 0.45 : 0.9);
        const px = W / 2 + ((tx + hh(tx, ty)) * T - cam.x) * z, py = H / 2 + ((ty + hh(ty, tx)) * T - cam.y) * z, r = (2.2 + k * 30) * z;
        c.strokeStyle = moonlit ? `rgba(200,215,255,${a * 0.8})` : `rgba(255,250,225,${a})`; c.lineWidth = 0.9 * d;
        c.beginPath(); c.moveTo(px - r, py); c.lineTo(px + r, py); c.moveTo(px, py - r * 0.6); c.lineTo(px, py + r * 0.6); c.stroke();
      }
      c.globalCompositeOperation = "source-over";
    }
    // v0.201: on a clear dark night the stars show in still water, twinkling, more of them on a moonless night
    const starry = settings.dayNight && env.weather === "clear" && dark > 0.45 && w.surface === "earth";
    if (starry) {
      const hh = (a: number, b: number) => { let h = Math.imul(a ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(b + 0x165667b1, 0x9e3779b9); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
      const n = 0.16 * (1 - 0.6 * (env.moon ?? 0)), step = z < 0.6 ? 2 : 1;
      c.globalCompositeOperation = "lighter";
      for (let ty = Math.max(0, y0 | 0); ty <= Math.min(w.h - 1, y1 | 0); ty += step) for (let tx = Math.max(0, x0 | 0); tx <= Math.min(w.w - 1, x1 | 0); tx += step) {
        if (w.tiles[ty * w.w + tx] !== Tile.Water || !w.seen[ty * w.w + tx]) continue;
        for (let j = 0; j < 3; j++) {
          const k = hh(tx * 3 + j, ty);
          if (k > n) continue;
          const tw = 0.55 + 0.45 * Math.sin(time / (380 + k * 4000) + k * 90 + j);
          const px = W / 2 + ((tx + hh(ty, tx * 3 + j)) * T - cam.x) * z, py = H / 2 + ((ty + hh(tx * 3 + j + 7, ty)) * T - cam.y) * z;
          const big = k < n * 0.15, sz = (big ? 1.8 : 1.2) * d;
          c.fillStyle = big ? `rgba(255,236,200,${0.85 * tw * dark})` : `rgba(210,225,255,${0.7 * tw * dark})`;
          c.fillRect(px, py, sz, sz);
        }
      }
      c.globalCompositeOperation = "source-over";
      // now and then a shooting star draws a thin line across the whole view
      if (motion && !this.meteor && Math.random() < dt / 24) {
        const fromL = Math.random() < 0.5;
        this.meteor = { x: fromL ? Math.random() * W * 0.5 : W * (0.5 + Math.random() * 0.5), y: Math.random() * H * 0.4, vx: (fromL ? 1 : -1) * (700 + Math.random() * 500) * d, vy: (180 + Math.random() * 200) * d, t: 0 };
      }
    }
    if (this.meteor) {
      const m = this.meteor; m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt;
      const life = 0.9, a = Math.sin(Math.min(1, m.t / life) * Math.PI) * (starry ? dark : 0.3);
      if (m.t > life) this.meteor = undefined;
      else {
        const g = c.createLinearGradient(m.x, m.y, m.x - m.vx * 0.12, m.y - m.vy * 0.12);
        g.addColorStop(0, `rgba(240,245,255,${0.85 * a})`); g.addColorStop(1, "rgba(200,215,255,0)");
        c.strokeStyle = g; c.lineWidth = 1.3 * d; c.lineCap = "round";
        c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x - m.vx * 0.12, m.y - m.vy * 0.12); c.stroke();
      }
    }
    // v0.201: in a storm, grey curtains of heavier rain sweep across the land with the wind
    if (settings.weather && env.weather === "storm") {
      c.save(); c.rotate(-0.25);
      for (let i = 0; i < 4; i++) {
        const span = W * 1.8, bw = (180 + i * 70) * d, bx = ((i * 577 + time / (6 + i * 2)) % span) - W * 0.4;
        const g = c.createLinearGradient(bx, 0, bx + bw, 0), a = 0.11 * env.intensity * (0.6 + 0.4 * Math.sin(time / 3100 + i));
        g.addColorStop(0, "rgba(70,80,100,0)"); g.addColorStop(0.5, `rgba(70,80,100,${a})`); g.addColorStop(1, "rgba(70,80,100,0)");
        c.fillStyle = g; c.fillRect(bx, -H * 0.3, bw, H * 1.8);
      }
      c.restore();
    }
    // v0.201: blossom drifting on spring air, pale pink and white, on fair days
    const petalN = settings.weather && clear && day > 0.4 && env.season === 0 && w.surface === "earth" ? 16 : 0;
    while (this.petals.length < petalN) this.petals.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 100 });
    if (this.petals.length > petalN) this.petals.length = petalN;
    for (const p of this.petals) {
      if (motion) { p.x += (14 + Math.sin(time / 1300 + p.s) * 10) * dt * d; p.y += (9 + Math.cos(time / 900 + p.s * 2) * 8) * dt * d; }
      if (p.x > W + 8) p.x -= W + 16; if (p.y > H + 8) p.y -= H + 16;
      const rot = time / 600 + p.s, wob = Math.abs(Math.sin(rot));
      c.fillStyle = (p.s | 0) % 3 ? `rgba(250,214,226,${0.7 * day})` : `rgba(255,248,250,${0.75 * day})`;
      c.beginPath(); c.ellipse(p.x, p.y, 2.2 * d, (0.6 + 1.2 * wob) * d, rot, 0, 7); c.fill();
    }
    // v0.200: aerial haze when zoomed far out: the distance goes soft and blue toward the top of the view
    if (z < 0.7 && settings.weather) {
      const hz = Math.min(1, (0.7 - z) / 0.5) * (0.35 + 0.65 * day);
      const g = c.createLinearGradient(0, 0, 0, H * 0.6);
      g.addColorStop(0, `rgba(150,175,210,${0.16 * hz})`); g.addColorStop(1, "rgba(150,175,210,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, H * 0.6);
    }
    // rain splashing: small rings opening on the ground
    if (settings.weather && motion && (env.weather === "rain" || env.weather === "storm") && env.intensity > 0.1) {
      const rate = (env.weather === "storm" ? 90 : 50) * env.intensity;
      for (let n = rate * dt; n > 0; n--) if (n >= 1 || Math.random() < n) this.splashes.push({ x: Math.random() * W, y: Math.random() * H, t: 0 });
      c.strokeStyle = "rgba(200,215,235,.5)"; c.lineWidth = 0.8 * d;
      for (let i = this.splashes.length - 1; i >= 0; i--) {
        const sp = this.splashes[i]; sp.t += dt;
        if (sp.t > 0.35) { this.splashes.splice(i, 1); continue; }
        const r = (1 + sp.t * 18) * d;
        c.globalAlpha = 1 - sp.t / 0.35; c.beginPath(); c.ellipse(sp.x, sp.y, r, r * 0.4, 0, 0, 7); c.stroke();
      }
      c.globalAlpha = 1;
    } else this.splashes.length = 0;
  }
  private spawn(kind: number, W: number, H: number, anywhere: boolean): Particle {
    const r = Math.random;
    const y = anywhere ? r() * H : -10;
    // v0.224: rain falls in depth: near drops are long, fast and bright, far ones short, slow and faint; the wind leans them all
    if (kind === 1) { const dp = 0.3 + r() * 0.7, wind = this.env?.weather === "storm" ? 2.6 : 1; return { x: r() * (W + 160 * wind), y, vx: -(50 + 40 * dp) * wind, vy: 420 + 620 * dp, r: dp, s: r(), c: kind }; }
    if (kind === 2) return { x: r() * W, y, vx: -8 + r() * 16, vy: 30 + r() * 40, r: 0.8 + r() * 1.8, s: r() * 6, c: kind };
    return { x: r() * W, y, vx: -20 + r() * 50, vy: 25 + r() * 25, r: 2 + r() * 2.5, s: r() * 6, c: kind };
  }

  /** how far between the last two simulation steps this frame falls, so people move smoothly at any refresh rate */
  alpha = 1;
  private lerpOk(u: Unit) { return u.px !== undefined && Math.abs(u.x - u.px) + Math.abs(u.y - u.py!) < 1.5; }
  ux(u: Unit) { return this.lerpOk(u) ? u.px! + (u.x - u.px!) * this.alpha : u.x; }
  uy(u: Unit) { return this.lerpOk(u) ? u.py! + (u.y - u.py!) * this.alpha : u.y; }
  private look?: { garb: "hide" | "linen" | "modern"; furs: boolean; metal: string };
  private drawUnit(u: Unit) {
    const job = u.job ? JOB[u.job] : undefined;
    const tool: Tool = (u.job && JOB_TOOL[u.job]) || (u.job === "hunter" ? "spear" : u.job === "fisher" ? "rod" : job?.nodes?.includes("tree") ? "axe" : job?.nodes?.some((n) => ["ore", "coal", "rock", "ilmenite", "ice", "coppervein", "galena", "tinlode"].includes(n)) ? "pick" : "none");
    if (!this.look) { // once a frame: what people wear follows the age and the season
      const g = this.world.game, era = g.era;
      // v0.111: tool heads follow the metals the colony knows: knapped stone, then bronze, iron and steel
      const metal = g.has("steel") ? "#c8ccd6" : g.has("iron_smelting") ? "#8f959e" : g.has("bronze_working") ? "#c8903c" : "#8d8b84";
      this.look = { garb: era >= 3 || g.has("spinning_jenny") ? "modern" : g.has("looms") || era >= 2 ? "linen" : "hide", furs: this.env?.season === 3 && g.has("sewn_clothing") && era < 4, metal };
    }
    const { garb, furs, metal } = this.look;
    const working = u.state === "work" || (u.state === "station" && u.timer > 0);
    const cart = this.world.cartOf(u);
    if (cart !== "none") drawCart(this.ctx, this.ux(u) * T, this.uy(u) * T, u.facing, cart, u.carry ? RESOURCE_COLOR[u.carry.res] ?? "#ccc" : undefined, u.anim, u.state === "walk");
    drawGuy(this.ctx, this.ux(u) * T, this.uy(u) * T, {
      shirt: job?.color ?? "#9a9488",
      skin: SKIN[u.id % SKIN.length],
      hair: HAIR[(u.id * 7) % HAIR.length],
      walking: u.state === "walk",
      working,
      anim: u.anim,
      facing: u.facing,
      carry: u.carry && cart === "none" ? RESOURCE_COLOR[u.carry.res] ?? "#ccc" : undefined,
      tool,
      metal,
      selected: this.selected === u || this.multi.has(u),
      suit: this.world.surface === "moon",
      sitting: (u.job === "thinker" && u.state === "station") || (u.job === "scholar" && u.state === "station"),
      garb, furs,
    });
    // v0.123: someone soaked through drips as they go
    if ((u.wet ?? 0) > 0.5 && this.world.surface === "earth") {
      const c = this.ctx, x = this.ux(u) * T, y = this.uy(u) * T, t = performance.now() / 700 + u.id * 0.17;
      c.fillStyle = `rgba(150,190,235,${0.5 + 0.4 * ((u.wet ?? 0) - 0.5)})`;
      for (let i = 0; i < 3; i++) { const k = (t + i / 3) % 1; c.fillRect(x - 4 + i * 4, y - 10 + k * 9, 0.9, 1.6); }
    }
  }
}

/** v0.100: fired jars: the clay's own colour, grey stoneware, white porcelain */
function potColor(loc: string | undefined, has: (t: string) => boolean) { const clay = clayOf(loc), w = ware(clay, kilnC(has)); return w === "porcelain" ? "#f6f8fa" : w === "stoneware" ? "#9a9488" : clay.fired; }
const DOG_COAT = ["#b8925a", "#8a7a6a", "#c9a46a", "#5a4a3c"];
const CAT_COAT = ["#b0905a", "#8c8478", "#c08048"];
const SEASON_TINT = ["rgba(150,220,110,.07)", "rgba(240,210,110,.08)", "rgba(210,110,30,.2)", "rgba(180,200,230,.12)"];
const LEAF = ["#d9772b", "#c4482a", "#e3a93a", "#b9662a", "#d8b04a"];

function mulberry(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** a seeded 0..1 for the heaps, so each stick and stone keeps its place as the heap grows */
const heapRand = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
/** 2026-12-07 restart #4: fallen sticks heaped by the starting spot, one stroke for every few sticks, rising into a mound */
function drawStickHeap(c: CanvasRenderingContext2D, x: number, y: number, sticks: number) {
  const n = Math.min(160, Math.ceil(sticks / 3)), R = T * (0.35 + 0.9 * Math.sqrt(n / 160));
  c.save();
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(x, y + 1, R * 1.05, R * 0.38, 0, 0, 7); c.fill();
  c.lineCap = "round";
  for (let i = 0; i < n; i++) {
    // later sticks land higher up the mound, nearer its middle
    const f = i / Math.max(1, n), a = heapRand(i, 1) * Math.PI * 2, r = Math.sqrt(heapRand(i, 2)) * R * (1 - f * 0.55);
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.36 - f * R * 0.55;
    const ang = heapRand(i, 3) * Math.PI, len = T * (0.28 + heapRand(i, 4) * 0.3);
    const tone = 70 + Math.floor(heapRand(i, 5) * 50);
    c.strokeStyle = `rgb(${tone + 40},${tone + 12},${tone - 20})`; c.lineWidth = Math.max(1, T * 0.055);
    c.beginPath(); c.moveTo(px - Math.cos(ang) * len / 2, py - Math.sin(ang) * len * 0.35 / 2); c.lineTo(px + Math.cos(ang) * len / 2, py + Math.sin(ang) * len * 0.35 / 2); c.stroke();
  }
  c.restore();
}
/** 2026-12-07 restart #4: loose stones heaped by the starting spot, one for each stone up to a cairn's worth */
function drawStoneHeap(c: CanvasRenderingContext2D, x: number, y: number, stones: number, color: string) {
  const n = Math.min(90, Math.ceil(stones)), R = T * (0.22 + 0.55 * Math.sqrt(n / 90));
  c.save();
  c.fillStyle = "rgba(0,0,0,.18)"; c.beginPath(); c.ellipse(x, y + 1, R * 1.1, R * 0.4, 0, 0, 7); c.fill();
  for (let i = 0; i < n; i++) {
    const f = i / Math.max(1, n), a = heapRand(i, 6) * Math.PI * 2, r = Math.sqrt(heapRand(i, 7)) * R * (1 - f * 0.6);
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.38 - f * R * 0.6, s = T * (0.07 + heapRand(i, 8) * 0.06);
    c.fillStyle = color; c.beginPath(); c.ellipse(px, py, s * 1.25, s, heapRand(i, 9) * 3, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,.18)"; c.beginPath(); c.ellipse(px - s * 0.3, py - s * 0.35, s * 0.55, s * 0.35, 0, 0, 7); c.fill();
    c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 0.7; c.beginPath(); c.ellipse(px, py, s * 1.25, s, heapRand(i, 9) * 3, 0, 7); c.stroke();
  }
  c.restore();
}
