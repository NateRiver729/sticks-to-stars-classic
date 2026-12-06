// Every player setting in one place. Settings are global (not per save) and live in localStorage.
// Code reads `settings.x`; changing something goes through set() so listeners (audio, CSS, renderer) react.

export type Theme = "dark" | "light" | "auto";
export type NumberFormat = "short" | "full" | "scientific" | "engineering";
export type TempUnit = "C" | "K" | "F";
export type Colorblind = "none" | "protan" | "deutan" | "tritan";
export type Quality = "low" | "medium" | "high";

export interface Settings {
  // graphics
  fullscreen: boolean;
  windowSize: string;
  renderScale: number;
  frameCap: number;
  quality: Quality;
  animations: boolean;
  weather: boolean;
  dayNight: boolean;
  /** v0.34: the hand-painted, high-detail ground (off on slow machines) */
  detailedGround: boolean;
  // interface
  uiScale: number;
  textSize: number;
  theme: Theme;
  tooltipDelay: number;
  numberFormat: NumberFormat;
  tempUnit: TempUnit;
  rateUnit: "s" | "min" | "h" | "day";
  dateStyle: "year" | "ce";
  showMinimap: boolean;
  showHotbar: boolean;
  showTracker: boolean;
  showNames: boolean;
  // audio
  master: number;
  music: number;
  effects: number;
  ambience: number;
  ui: number;
  musicVariety: number;
  muteInBackground: boolean;
  // gameplay
  /** work speed: 1 = the original quick pace, 0.1 = ten times slower */
  pace: number;
  autosaveMinutes: number;
  autosaveSlots: number;
  autoUpdate: boolean;
  perfOverlay: boolean;
  pauseOn: Record<string, boolean>;
  warpStopOn: Record<string, boolean>;
  edgeScroll: boolean;
  confirmPrompts: boolean;
  hints: boolean;
  pauseOnBlur: boolean;
  /** show stock as counts or as real mass */
  amounts: "count" | "mass";
  /** metric or imperial for masses and lengths */
  unitSystem: "metric" | "imperial";
  // controls
  panSpeed: number;
  zoomSpeed: number;
  invertZoom: boolean;
  keys: Record<string, string>;
  // accessibility
  colorblind: Colorblind;
  highContrast: boolean;
  reducedMotion: boolean;
  bigCursor: boolean;
  captions: boolean;
}

export const DEFAULTS: Settings = {
  fullscreen: false,
  windowSize: "max",
  renderScale: 1,
  frameCap: 0,
  quality: "high",
  animations: true,
  weather: true,
  dayNight: true,
  detailedGround: true,
  uiScale: 1,
  textSize: 13,
  theme: "dark",
  tooltipDelay: 350,
  numberFormat: "short",
  tempUnit: "C",
  rateUnit: "h",
  dateStyle: "year",
  showMinimap: true,
  showHotbar: true,
  showTracker: true,
  showNames: false,
  master: 0.8,
  music: 0.5,
  effects: 0.8,
  ambience: 0.5,
  ui: 0.5,
  musicVariety: 0.5,
  muteInBackground: true,
  pace: 0.1,
  autosaveMinutes: 2,
  autosaveSlots: 3,
  autoUpdate: true,
  perfOverlay: false,
  pauseOn: { disaster: true, arrival: false, era: false, idle: false, death: true, injury: false, hungry: false, cold: false, storage: false, sample: false, dawn: false, find: false, sick: false, flood: true, ripe: false },
  warpStopOn: { disaster: true, arrival: true, era: true, idle: false, death: true, injury: true, hungry: true, cold: true, storage: true, sample: false, dawn: false, find: true, sick: true, flood: true, ripe: true },
  edgeScroll: false,
  confirmPrompts: true,
  hints: true,
  pauseOnBlur: false,
  amounts: "count",
  unitSystem: "metric",
  panSpeed: 1,
  zoomSpeed: 1,
  invertZoom: false,
  keys: {},
  colorblind: "none",
  highContrast: false,
  reducedMotion: false,
  bigCursor: false,
  captions: false,
};

const KEY = "sts-settings";
type Listener = (key: keyof Settings) => void;
const listeners: Listener[] = [];

function loadSettings(): Settings {
  const s: Settings = structuredClone(DEFAULTS);
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) {
      if (raw[k] === undefined) continue;
      if (typeof DEFAULTS[k] === "object") Object.assign(s[k] as object, raw[k]);
      else if (typeof raw[k] === typeof DEFAULTS[k]) (s as unknown as Record<string, unknown>)[k] = raw[k];
    }
    // before v0.27 the frame cap defaulted to 60: lift it so high-refresh screens get every frame
    if (raw.fcv !== 2 && raw.frameCap === 60) s.frameCap = 0;
    // older v0.04 audio prefs
    const old = JSON.parse(localStorage.getItem("sts-audio") ?? "null");
    if (old && raw.music === undefined) { if (old.music === false) s.music = 0; if (old.sound === false) s.effects = 0; }
  } catch { /* storage blocked: use defaults */ }
  return s;
}

export const settings: Settings = loadSettings();

export function set<K extends keyof Settings>(key: K, value: Settings[K]) {
  settings[key] = value;
  persist();
  for (const l of listeners) l(key);
}

/** For nested records like pauseOn and keys. */
export function setIn<K extends "pauseOn" | "warpStopOn" | "keys">(key: K, sub: string, value: Settings[K][string] | undefined) {
  const rec = settings[key] as Record<string, unknown>;
  if (value === undefined) delete rec[sub]; else rec[sub] = value;
  persist();
  for (const l of listeners) l(key);
}

export function resetSettings(keys?: (keyof Settings)[]) {
  for (const k of keys ?? (Object.keys(DEFAULTS) as (keyof Settings)[])) (settings as unknown as Record<string, unknown>)[k] = structuredClone(DEFAULTS[k]);
  persist();
  for (const k of keys ?? (Object.keys(DEFAULTS) as (keyof Settings)[])) for (const l of listeners) l(k);
}

export function onSettings(l: Listener) { listeners.push(l); }

function persist() { try { localStorage.setItem(KEY, JSON.stringify({ ...settings, fcv: 2 })); } catch { /* ignore */ } }

/** Device pixels per CSS pixel for canvases, after the render-resolution setting. */
export function dpr() { return Math.max(0.5, devicePixelRatio * settings.renderScale); }

export function motionOK() { return settings.animations && !settings.reducedMotion; }

/** Status colours that stay distinct for each kind of colour blindness. */
export const STATUS_COLORS: Record<Colorblind, { good: string; bad: string; warn: string; info: string }> = {
  none: { good: "#7cc98a", bad: "#e2675c", warn: "#e9a23b", info: "#79b4dd" },
  protan: { good: "#5aa9e6", bad: "#e8a33d", warn: "#f2e35b", info: "#b9a8f0" },
  deutan: { good: "#4f9fe8", bad: "#f08a24", warn: "#f5e04f", info: "#c2a6f2" },
  tritan: { good: "#3fb7a6", bad: "#e8537a", warn: "#f29bb6", info: "#7fb0d8" },
};
export function status() { return STATUS_COLORS[settings.colorblind]; }
