// Sound is made in code with the Web Audio API; since the restart the music plays on recorded orchestra samples (audio/samples.ts).
// Buses: effects, interface, music and ambience, each with its own volume, into a master bus.
import { EPIC } from "./music";
import { useOrchestra } from "./synth";
import { loadOrchestra } from "./samples";
import { settings, onSettings } from "../core/settings";
import { Conductor, type MusicContext, type StingerKind, setMusicRegion } from "./music";
import type { Out } from "./synth";
import type { Track } from "./tracks";

export type Sfx = "click" | "order" | "deny" | "build" | "research" | "level" | "launch" | "arrive" | "chop" | "pick" | "dig" | "coin" | "alarm" | "thunder" | "demolish" | "undo" | "splash" | "spear" | "loom" | "scrape" | "knap" | "snap" | "drop" | "ignite" | "fizzle" | "drill" | "leaves";
export type UiSound = "click" | "hover" | "open" | "close" | "toggle" | "notify" | "error" | "type";

let ctx: AudioContext | null = null;
let master: GainNode, sfxBus: GainNode, uiBus: GainNode, musicBus: GainNode, ambBus: GainNode, reverb: ConvolverNode;
let noiseBuf: AudioBuffer;
let conductor: Conductor | null = null;
let focused = true;
/** called with a caption like "[Rocket engines roar]" when subtitles are on */
export let onCaption: (text: string) => void = () => {};
export function setCaptionHandler(f: (text: string) => void) { onCaption = f; }
let trackListener: (t: Track | null) => void = () => {};
export function onTrackChange(f: (t: Track | null) => void) { trackListener = f; conductor && (conductor.onChange = f); }

/** Browsers only allow sound after the first click or key press. */
export function unlockAudio() {
  if (ctx) { if (ctx.state === "suspended") void ctx.resume(); return; }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(master);
  sfxBus = ctx.createGain(); sfxBus.connect(comp);
  uiBus = ctx.createGain(); uiBus.connect(comp);
  musicBus = ctx.createGain(); musicBus.connect(comp);
  ambBus = ctx.createGain(); ambBus.connect(comp);
  reverb = ctx.createConvolver();
  // 2026-12-08 restart: a concert hall for the orchestra (longer, darker tail, a short pre-delay)
  const len = ctx.sampleRate * (EPIC ? 3.6 : 2.8), ir = ctx.createBuffer(2, len, ctx.sampleRate), pre = EPIC ? Math.round(ctx.sampleRate * 0.025) : 0;
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = pre; i < len; i++) { const x = Math.random() * 2 - 1; lp = EPIC ? lp + (x - lp) * (0.55 - 0.4 * (i / len)) : x; d[i] = lp * Math.pow(1 - i / len, EPIC ? 2.6 : 3.2); } }
  reverb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = EPIC ? 0.4 : 0.32; reverb.connect(wet); wet.connect(comp);
  if (EPIC) { useOrchestra(true); void loadOrchestra(ctx); }
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  applyVolumes(true);
  const out: Out = { ctx, dest: musicBus, wet: reverb, noise: noiseBuf };
  conductor = new Conductor(out, musicBus);
  conductor.variety = settings.musicVariety;
  conductor.onChange = trackListener;
  conductor.setContext(pendingContext);
  setInterval(() => { if (ctx?.state === "running") { conductor?.tick(); ambience.tick(); } }, 90);
  ambience.start();
}

const vol = (v: number) => v * v; // perceptual: sliders feel even
export function applyVolumes(now = false) {
  if (!ctx) return;
  const t = ctx.currentTime, k = now ? 0.001 : 0.08;
  const bg = settings.muteInBackground && !focused ? 0 : 1;
  master.gain.setTargetAtTime(vol(settings.master) * bg, t, k);
  sfxBus.gain.setTargetAtTime(vol(settings.effects) * 0.9, t, k);
  uiBus.gain.setTargetAtTime(vol(settings.ui) * 0.8, t, k);
  musicBus.gain.setTargetAtTime(vol(settings.music) * 0.9, t, k * 4);
  ambBus.gain.setTargetAtTime(vol(settings.ambience), t, k * 4);
}
onSettings((k) => {
  if (["master", "effects", "ui", "music", "ambience", "muteInBackground"].includes(k)) applyVolumes();
  if (k === "musicVariety" && conductor) conductor.variety = settings.musicVariety;
});
addEventListener("blur", () => { focused = false; applyVolumes(); });
addEventListener("focus", () => { focused = true; applyVolumes(); });
document.addEventListener("visibilitychange", () => { focused = !document.hidden; applyVolumes(); });

// ---------- building blocks ----------
function tone(freq: number, t: number, dur: number, opts: { type?: OscillatorType; vol?: number; bus?: AudioNode; attack?: number; slide?: number; wet?: boolean; filter?: number } = {}) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = opts.type ?? "sine";
  o.frequency.setValueAtTime(freq, t);
  if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * opts.slide), t + dur);
  const a = opts.attack ?? 0.005, v = opts.vol ?? 0.3;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node: AudioNode = o;
  if (opts.filter) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = opts.filter; o.connect(f); node = f; }
  node.connect(g);
  g.connect(opts.bus ?? sfxBus);
  if (opts.wet) g.connect(reverb);
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(t: number, dur: number, opts: { vol?: number; freq?: number; q?: number; type?: BiquadFilterType; bus?: AudioNode; sweep?: number; attack?: number } = {}) {
  if (!ctx) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = opts.type ?? "bandpass"; f.frequency.setValueAtTime(opts.freq ?? 1000, t); f.Q.value = opts.q ?? 1;
  if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.sweep, t + dur);
  const g = ctx.createGain();
  if (opts.attack) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(opts.vol ?? 0.3, t + opts.attack); }
  else g.gain.setValueAtTime(opts.vol ?? 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(opts.bus ?? sfxBus);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}

// ---------- effects ----------
const CAPTIONS: Partial<Record<Sfx, string>> = {
  launch: "[Rocket engines roar]", arrive: "[Arrival chime]", alarm: "[Alarm]", research: "[Discovery chime]",
  level: "[Fanfare: someone new arrives]", build: "[Hammering]", thunder: "[Thunder]", demolish: "[Building comes down]",
};
const lastPlayed: Partial<Record<string, number>> = {};
export function sfx(name: Sfx, v = 1) {
  if (settings.captions && CAPTIONS[name]) onCaption(CAPTIONS[name]!);
  if (!ctx || settings.effects <= 0) return;
  const t = ctx.currentTime;
  if ((lastPlayed[name] ?? -1) > t - 0.05) return; // don't stack the same sound in one instant
  lastPlayed[name] = t;
  switch (name) {
    case "click": tone(900, t, 0.06, { type: "triangle", vol: 0.12 * v }); break;
    case "order": tone(520, t, 0.09, { type: "triangle", vol: 0.16 * v }); tone(780, t + 0.06, 0.12, { type: "triangle", vol: 0.14 * v }); break;
    case "deny": tone(220, t, 0.18, { type: "square", vol: 0.06 * v, filter: 900 }); tone(180, t + 0.09, 0.2, { type: "square", vol: 0.06 * v, filter: 900 }); break;
    case "build": for (let i = 0; i < 3; i++) { noise(t + i * 0.13, 0.08, { vol: 0.35 * v, freq: 700, q: 3 }); tone(160 - i * 10, t + i * 0.13, 0.1, { type: "triangle", vol: 0.2 * v }); } break;
    case "demolish": noise(t, 0.9, { vol: 0.4 * v, freq: 300, type: "lowpass", sweep: 80 }); for (let i = 0; i < 4; i++) noise(t + 0.1 + i * 0.09, 0.12, { vol: 0.2 * v, freq: 1500 - i * 200, q: 2 }); break;
    case "undo": tone(700, t, 0.08, { type: "sine", vol: 0.1 * v, slide: 0.7 }); break;
    case "research": [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.6, { type: "sine", vol: 0.12 * v, wet: true })); break;
    case "level": [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.07, 0.9, { type: "triangle", vol: 0.12 * v, wet: true })); break;
    case "coin": tone(1320, t, 0.12, { type: "sine", vol: 0.06 * v }); break;
    case "chop": noise(t, 0.07, { vol: 0.22 * v, freq: 1800, q: 2 }); tone(240, t, 0.07, { type: "triangle", vol: 0.12 * v, slide: 0.6 }); break;
    case "pick": tone(2400 + Math.random() * 400, t, 0.09, { type: "square", vol: 0.05 * v, filter: 4000 }); noise(t, 0.05, { vol: 0.15 * v, freq: 3500, q: 4 }); break;
    case "dig": noise(t, 0.16, { vol: 0.2 * v, freq: 500, q: 0.8, sweep: 250 }); break;
    // v0.42: the Stone Age at work
    case "splash": noise(t, 0.25, { vol: 0.16 * v, freq: 1200, q: 0.7, sweep: 500 }); tone(600, t, 0.08, { type: "sine", vol: 0.05 * v, slide: 2 }); break;
    case "spear": noise(t, 0.12, { vol: 0.1 * v, freq: 2500, q: 1.5, sweep: 900 }); tone(140, t + 0.12, 0.06, { type: "triangle", vol: 0.14 * v, slide: 0.5 }); break;
    case "loom": tone(330 + Math.random() * 40, t, 0.04, { type: "triangle", vol: 0.1 * v, filter: 1800 }); tone(250, t + 0.16, 0.05, { type: "triangle", vol: 0.08 * v, filter: 1500 }); break;
    case "scrape": noise(t, 0.3, { vol: 0.08 * v, freq: 3000, q: 2, sweep: 2000 }); break;
    // 2026-12-07 restart #4: a dry stick snapping as it's picked up; an armful or stones set down on the heap
    // restart #6: the fire catches (a soft whoosh, then crackles); a drill try that fails (a dry rasp dying away); the drill spinning
    case "ignite": noise(t, 0.9, { vol: 0.3 * v, freq: 500, q: 0.7, sweep: 1400 }); for (let i = 0; i < 7; i++) noise(t + 0.25 + i * (0.08 + Math.random() * 0.12), 0.025, { vol: 0.16 * v, freq: 2200 + Math.random() * 1600, q: 4 }); break;
    case "fizzle": noise(t, 0.5, { vol: 0.12 * v, freq: 1600, q: 1.2, sweep: 500 }); break;
    // restart #12: an armful of dry leaves scooped up: a soft crunch, then crackles
    case "leaves": noise(t, 0.35, { vol: 0.1 * v, freq: 2600, q: 0.6, sweep: 1800 }); for (let i = 0; i < 6; i++) noise(t + 0.04 + i * (0.04 + Math.random() * 0.05), 0.03, { vol: 0.07 * v, freq: 3500 + Math.random() * 2500, q: 2.5 }); break;
    case "drill": for (let i = 0; i < 4; i++) noise(t + i * 0.11, 0.08, { vol: 0.08 * v, freq: 900 + (i % 2) * 300, q: 2.5 }); break;
    case "snap": noise(t, 0.035, { vol: 0.28 * v, freq: 2600 + Math.random() * 900, q: 3 }); noise(t + 0.03, 0.06, { vol: 0.1 * v, freq: 1400, q: 1.5 }); break;
    case "drop": noise(t, 0.18, { vol: 0.22 * v, freq: 420, q: 0.9, sweep: 200 }); for (let i = 0; i < 3; i++) noise(t + 0.04 + i * 0.05, 0.04, { vol: 0.09 * v, freq: 1800 + Math.random() * 800, q: 3 }); break;
    case "knap": tone(3200 + Math.random() * 800, t, 0.03, { type: "square", vol: 0.05 * v, filter: 6000 }); tone(1800, t + 0.01, 0.05, { type: "sine", vol: 0.05 * v, slide: 0.7 }); break;
    case "launch":
      noise(t, 6, { vol: 0.5 * v, freq: 120, type: "lowpass", sweep: 60 });
      noise(t, 3, { vol: 0.25 * v, freq: 900, q: 0.5, sweep: 300 });
      tone(55, t, 5, { type: "sawtooth", vol: 0.12 * v, filter: 200, slide: 0.7, attack: 0.4 });
      break;
    case "arrive": [659, 784, 988, 1319].forEach((f, i) => tone(f, t + i * 0.12, 1.2, { type: "sine", vol: 0.1 * v, wet: true })); break;
    case "alarm": for (let i = 0; i < 3; i++) tone(880, t + i * 0.3, 0.18, { type: "square", vol: 0.05 * v, filter: 2000 }); break;
    case "thunder": noise(t, 3.5, { vol: 0.45 * v, freq: 180, type: "lowpass", sweep: 50, attack: 0.08, bus: ambBus }); noise(t + 0.05, 0.4, { vol: 0.2 * v, freq: 900, q: 0.4, bus: ambBus }); break;
  }
}

/** Soft interface sounds on their own volume slider. */
export function ui(name: UiSound) {
  if (!ctx || settings.ui <= 0) return;
  const t = ctx.currentTime;
  if ((lastPlayed["ui" + name] ?? -1) > t - 0.03) return;
  lastPlayed["ui" + name] = t;
  const b = uiBus;
  switch (name) {
    case "click": tone(1200, t, 0.035, { type: "triangle", vol: 0.08, bus: b }); break;
    case "hover": tone(2400, t, 0.02, { type: "sine", vol: 0.02, bus: b }); break;
    case "open": tone(600, t, 0.08, { type: "sine", vol: 0.07, bus: b, slide: 1.6 }); break;
    case "close": tone(900, t, 0.08, { type: "sine", vol: 0.06, bus: b, slide: 0.6 }); break;
    case "toggle": tone(1000, t, 0.04, { type: "square", vol: 0.025, bus: b, filter: 2500 }); break;
    case "notify": tone(880, t, 0.25, { type: "sine", vol: 0.07, bus: b, wet: true }); tone(1320, t + 0.08, 0.3, { type: "sine", vol: 0.05, bus: b, wet: true }); break;
    case "error": tone(300, t, 0.12, { type: "triangle", vol: 0.08, bus: b }); break;
    case "type": tone(1800 + Math.random() * 300, t, 0.015, { type: "square", vol: 0.012, bus: b, filter: 3000 }); break;
  }
}

// ---------- music ----------
let pendingContext: MusicContext = { situation: "menu", era: 0, season: 0 };
export function setMusicContext(c: MusicContext) {
  pendingContext = c;
  conductor?.setContext(c);
}
export function stinger(kind: StingerKind) { if (settings.music > 0) conductor?.stinger(kind); }
export const musicPlayer = {
  current: () => conductor?.current?.track ?? null,
  pinned: () => conductor?.pinned ?? null,
  skip: () => conductor?.skip(),
  choose: (id: string) => conductor?.choose(id),
  unpin: () => conductor?.unpin(),
  ready: () => !!conductor,
};

// ---------- ambience ----------
export interface AmbienceState { surface: "earth" | "moon" | "none"; season: number; light: number; weather: string; intensity: number; zoom: number; /** hours from sunrise (negative before) */ sinceDawn?: number; /** v0.72: the starting place, for its own animal calls */ region?: string; /** restart #12: the wind here now, m/s */ windMs?: number; /** v0.82: what grazes the pastures here */ herd?: string; /** v0.39: what is on screen, each 0..1: open water, shoreline, woods, a fire, game, land nobody has seen */ near?: Soundscape }
export interface Soundscape { water: number; shore: number; forest: number; fire: number; game: number; wild: number; people: number; /** v0.54: machines, mills and engines in view */ industry?: number; mills?: number; rail?: number; /** v0.82: mines, smithies, pastures, looms and potters in view */ mines?: number; smith?: number; herd?: number; looms?: number; blasting?: boolean; firesetting?: boolean; /** v0.84: fields standing ripe or being reaped */ ripe?: number; /** v0.90: river ice, cm */ ice?: number; /** v0.106: bee gardens with bees flying, and reactors and cascades humming */ bees?: number; hum?: number; /** restart #12: roofs in view, for rain drumming on thatch */ roof?: number }

const ambience = {
  state: { surface: "none", season: 0, light: 1, weather: "clear", intensity: 0, zoom: 1 } as AmbienceState,
  wind: null as GainNode | null, windF: null as BiquadFilterNode | null,
  rain: null as GainNode | null, hum: null as GainNode | null,
  nextBird: 0, nextCricket: 0, nextOwl: 0, nextThunder: 0, nextFrog: 0, nextPecker: 0, nextCuckoo: 0, nextRustle: 0, nextCrackle: 0, nextWolf: 0, nextDeer: 0, nextBuzz: 0, nextGull: 0, nextPlop: 0, nextVoice: 0, nextClank: 0, nextCreak: 0, nextWhistle: 0, nextHiss: 0, nextRegion: 0, nextPick: 0, nextBlast: 0, nextAnvil: 0, nextHerd: 0, nextLoom: 0, nextIce: 0, nextHive: 0, nextHum: 0,
  machine: null as GainNode | null,
  lap: null as GainNode | null, lapF: null as BiquadFilterNode | null, fireBed: null as GainNode | null,
  roofRain: null as GainNode | null, nextDrip: 0,
  loop(freq: number, type: BiquadFilterType, q: number) {
    const s = ctx!.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx!.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(ambBus); s.start();
    return { g, f };
  },
  start() {
    const w = this.loop(500, "lowpass", 0.7); this.wind = w.g; this.windF = w.f;
    this.rain = this.loop(5000, "highpass", 0.5).g;
    this.hum = this.loop(90, "lowpass", 4).g;
    const l = this.loop(420, "lowpass", 1.2); this.lap = l.g; this.lapF = l.f;
    this.fireBed = this.loop(1400, "bandpass", 0.6).g;
    this.roofRain = this.loop(900, "bandpass", 0.9).g; // restart #12: rain on a thatched roof, duller and closer than rain in the open
    this.machine = this.loop(120, "bandpass", 3).g;
    // v0.199: the air's own chord. Four soft voices under everything, through a slowly breathing filter and the
    // reverb; the chord drifts with the day: open and hopeful at dawn, wide and bright by day, warm at dusk, deep at night
    const pf = ctx!.createBiquadFilter(); pf.type = "lowpass"; pf.frequency.value = 700; pf.Q.value = 0.4;
    const pg = ctx!.createGain(); pg.gain.value = 0; pf.connect(pg); pg.connect(ambBus); pg.connect(reverb);
    this.pad = pg; this.padF = pf;
    this.padV = [0, 1, 2, 3].map((i) => {
      const o = ctx!.createOscillator(); o.type = i % 2 ? "triangle" : "sine"; o.frequency.value = 220;
      const o2 = ctx!.createOscillator(); o2.type = "sine"; o2.frequency.value = 220; o2.detune.value = 7 + i * 2; // a slow chorus beat
      const g = ctx!.createGain(); g.gain.value = 0.25; o.connect(g); o2.connect(g); g.connect(pf); o.start(); o2.start();
      return [o, o2];
    });
  },
  pad: null as GainNode | null, padF: null as BiquadFilterNode | null, padV: [] as OscillatorNode[][], padChord: "", nextChime: 0,
  /** v0.199: which chord the air holds now */
  padTune(t: number, s: AmbienceState) {
    const since = s.sinceDawn ?? 6, dusk = s.light > 0.15 && s.light < 0.75 && since > 6;
    const key = s.surface === "moon" ? "moon" : s.light < 0.15 ? "night" : since < 2 ? "dawn" : dusk ? "dusk" : "day";
    if (key === this.padChord) return;
    this.padChord = key;
    // A2 = 110 Hz; each chord as semitones above it
    const CH: Record<string, number[]> = { dawn: [-4, 3, 7, 12], day: [5, 12, 14, 19], dusk: [3, 10, 14, 19], night: [0, 7, 14, 15], moon: [-5, 2, 7, 14] };
    CH[key].forEach((st, i) => { const f = 110 * Math.pow(2, st / 12); for (const o of this.padV[i] ?? []) o.frequency.setTargetAtTime(f, t, 6); });
  },
  /** v0.199: a far, soft bell now and then on a clear night, as if the stars rang */
  chime(t: number) {
    const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
    const base = 880 * Math.pow(2, (PENTA[Math.floor(Math.random() * PENTA.length)] - 12) / 12);
    tone(base, t, 2.6, { type: "sine", vol: 0.012, bus: ambBus, attack: 0.02, wet: true });
    tone(base * 2.01, t, 1.6, { type: "sine", vol: 0.004, bus: ambBus, attack: 0.02, wet: true });
    if (Math.random() < 0.5) tone(base * 1.5, t + 0.45, 2.2, { type: "sine", vol: 0.008, bus: ambBus, attack: 0.02, wet: true });
  },
  tick() {
    if (!ctx || !this.wind) return;
    const s = this.state, t = ctx.currentTime, earth = s.surface === "earth";
    // restart #12: the wind follows the real wind at the place when it's known, else the season
    const windy = earth ? (s.windMs != null ? 0.006 + 0.0065 * Math.min(16, s.windMs) : 0.02 + (s.season === 2 ? 0.05 : s.season === 3 ? 0.07 : 0.015)) + (s.weather === "storm" ? 0.12 * s.intensity : 0) + (s.weather === "snow" ? 0.04 * s.intensity : 0) : 0;
    this.wind.gain.setTargetAtTime(windy, t, 1.5);
    this.windF!.frequency.setTargetAtTime(350 + Math.sin(t * 0.13) * 200 + Math.sin(t * 0.37) * 90, t, 0.8);
    const wet = earth && (s.weather === "rain" || s.weather === "storm") ? s.intensity * (s.weather === "storm" ? 0.22 : 0.13) : 0;
    this.rain!.gain.setTargetAtTime(wet, t, 1.2);
    this.hum!.gain.setTargetAtTime(s.surface === "moon" ? 0.12 : 0, t, 1);
    const nr = s.near, close = Math.min(1.4, Math.max(0.4, s.zoom));
    // restart #12: rain drumming on the roofs in view, and drips off the eaves
    const onRoof = earth && nr?.roof && wet > 0 ? Math.min(1, nr.roof) * Math.min(1, wet * 6) * close : 0;
    this.roofRain!.gain.setTargetAtTime(onRoof * 0.07, t, 1);
    if (onRoof > 0 && t > this.nextDrip) { this.nextDrip = t + 0.15 + Math.random() * 0.6; tone(1200 + Math.random() * 900, t, 0.04, { type: "sine", vol: 0.012 * onRoof, bus: ambBus, slide: 0.6, attack: 0.002, wet: true }); }
    // water lapping on the bank, swelling and falling like small waves
    const lap = earth && nr && !((nr.ice ?? 0) > 0.5) ? Math.min(1, nr.shore * 6 + nr.water * 0.4) * close : 0; // v0.90: no lapping under ice
    this.lap!.gain.setTargetAtTime(lap * (0.05 + 0.035 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 2.3)), t, 0.3);
    this.lapF!.frequency.setTargetAtTime(380 + 160 * Math.sin(t * 0.9), t, 0.3);
    // a fire's soft roar under its crackle
    this.fireBed!.gain.setTargetAtTime(earth && nr ? nr.fire * 0.018 * close * (s.light < 0.4 ? 1.4 : 1) : 0, t, 0.6);
    // the low hum of a works: engines, blowers and line shafts
    this.machine!.gain.setTargetAtTime(earth && nr?.industry ? Math.min(1, nr.industry) * 0.05 * close : 0, t, 0.8);
    // v0.199: the air's chord, quieter in rain and storm, its filter breathing slowly
    if (this.pad && s.surface !== "none") {
      this.padTune(t, s);
      const storm = s.weather === "storm" ? 0.4 : s.weather === "rain" ? 0.7 : 1;
      this.pad.gain.setTargetAtTime(0.022 * storm * (s.light < 0.15 ? 1.2 : 1), t, 3);
      this.padF!.frequency.setTargetAtTime((s.light < 0.15 ? 480 : 820) + Math.sin(t * 0.07) * 220 + Math.sin(t * 0.023) * 140, t, 2);
    } else this.pad?.gain.setTargetAtTime(0, t, 1);
    if (t > this.nextChime) {
      this.nextChime = t + 7 + Math.random() * 14;
      if ((s.surface === "earth" && s.light < 0.12 && s.weather === "clear") || s.surface === "moon") this.chime(t);
    }
    if (!earth) return;
    if (nr) this.places(t, s, nr, close);
    const quiet = wet > 0.05 || s.season === 3;
    // the dawn chorus: for an hour or so after sunrise the birds sing far more
    const chorus = s.sinceDawn !== undefined && s.sinceDawn > -0.3 && s.sinceDawn < 1.2 && s.season !== 3 && wet < 0.05;
    if (t > this.nextBird) {
      this.nextBird = t + (chorus ? 0.25 + Math.random() * 0.9 : 1.5 + Math.random() * (s.season === 0 ? 3 : 6));
      if ((s.light > 0.6 || chorus) && !quiet && s.season !== 3) Math.random() < 0.35 ? this.warbler(t) : this.bird(t);
    }
    if (t > this.nextCuckoo) {
      this.nextCuckoo = t + 25 + Math.random() * 50;
      if (s.season === 0 && s.light > 0.5 && !quiet && (!s.region || s.region === "thames" || s.region === "aegean" || s.region === "taiga")) this.cuckoo(t);
    }
    // v0.72: the voices of each place
    if (t > this.nextRegion) {
      this.nextRegion = t + 14 + Math.random() * 30;
      if (wet < 0.05) this.regional(t, s, chorus);
    }
    if (t > this.nextPecker) {
      this.nextPecker = t + 18 + Math.random() * 40;
      if (s.light > 0.5 && !quiet) this.pecker(t);
    }
    if (t > this.nextFrog) {
      this.nextFrog = t + 0.5 + Math.random() * 1.5;
      if (s.light < 0.35 && (s.season === 0 || s.season === 1)) this.frog(t);
    }
    if (t > this.nextRustle) {
      this.nextRustle = t + 4 + Math.random() * 8;
      if (s.season !== 3 && wet < 0.05) this.rustle(t, s.season === 2 ? 1.4 : s.weather === "storm" ? 2 : 1);
    }
    if (t > this.nextCricket) {
      this.nextCricket = t + 0.6 + Math.random() * 0.8;
      if (s.light < 0.3 && (s.season === 1 || s.season === 2) && wet < 0.05) this.cricket(t);
    }
    if (t > this.nextOwl) {
      this.nextOwl = t + 20 + Math.random() * 40;
      if (s.light < 0.15) this.owl(t);
    }
    if (s.weather === "storm" && s.intensity > 0.4 && t > this.nextThunder) {
      this.nextThunder = t + 8 + Math.random() * 18;
      sfx("thunder", 0.6 + Math.random() * 0.4);
    }
  },
  /** sounds that belong to what is on screen: crackling fires, gulls over water, wolves out in the unknown */
  places(t: number, s: AmbienceState, nr: Soundscape, close: number) {
    const wet = s.weather === "rain" || s.weather === "storm";
    if (t > this.nextCrackle) {
      this.nextCrackle = t + 0.05 + Math.random() * 0.35 / Math.max(0.2, nr.fire);
      if (nr.fire > 0) this.crackle(t, nr.fire * close);
    }
    if (t > this.nextPlop) {
      this.nextPlop = t + 3 + Math.random() * 9;
      if (nr.water > 0.05 && s.light > 0.2 && s.season !== 3) this.plop(t, close);
    }
    if (t > this.nextGull) {
      this.nextGull = t + 14 + Math.random() * 30;
      if (nr.water > 0.25 && s.light > 0.5 && !wet) this.gull(t);
    }
    if (t > this.nextWolf) {
      this.nextWolf = t + 40 + Math.random() * 80;
      // wolves are heard where nobody has been, on cold clear nights most of all
      if (nr.wild > 0.25 && s.light < 0.2 && !wet && !["outback", "rift", "plains", "amazon", "andes"].includes(s.region ?? "")) this.wolf(t, nr.wild * (s.season === 3 ? 1.3 : 1));
    }
    if (t > this.nextDeer) {
      this.nextDeer = t + 20 + Math.random() * 40;
      if (nr.game > 0 && (s.light < 0.6 || s.season === 2)) this.deer(t, close);
    }
    if (t > this.nextBuzz) {
      this.nextBuzz = t + 2 + Math.random() * 5;
      if ((s.season === 1 || s.season === 0) && s.light > 0.6 && !wet && nr.forest < 0.6) this.buzz(t, close);
    }
    if (t > this.nextClank) {
      this.nextClank = t + 0.6 + Math.random() * 1.2;
      if (nr.industry) this.clank(t, Math.min(1, nr.industry) * close);
    }
    if (t > this.nextHiss) {
      this.nextHiss = t + 5 + Math.random() * 10;
      if (nr.industry && nr.industry > 0.3) this.hiss(t, close);
    }
    if (t > this.nextCreak) {
      this.nextCreak = t + 3 + Math.random() * 5;
      if (nr.mills) this.creak(t, Math.min(1, nr.mills) * close);
    }
    if (t > this.nextWhistle) {
      this.nextWhistle = t + 30 + Math.random() * 60;
      if (nr.rail) this.whistle(t);
    }
    // v0.82: the sounds of work
    if (t > this.nextPick) {
      this.nextPick = t + 0.5 + Math.random() * 1.4;
      if (nr.mines) this.pick(t, Math.min(1, nr.mines) * close);
    }
    if (t > this.nextBlast) {
      this.nextBlast = t + 40 + Math.random() * 60;
      if (nr.mines && nr.blasting) this.blast(t, close);
      else if (nr.mines && nr.firesetting && Math.random() < 0.5) this.fireFace(t, close);
    }
    if (t > this.nextAnvil) {
      this.nextAnvil = t + 1.2 + Math.random() * 2.5;
      if (nr.smith) this.anvil(t, Math.min(1, nr.smith) * close);
    }
    if (t > this.nextHerd) {
      this.nextHerd = t + 8 + Math.random() * 16;
      if (nr.herd && s.herd && s.light > 0.15) this.herdCall(t, s.herd, Math.min(1, nr.herd) * close);
    }
    if (t > this.nextLoom) {
      this.nextLoom = t + 1.5 + Math.random() * 2;
      if (nr.looms) this.loom(t, Math.min(1, nr.looms) * close);
    }
    // v0.106: the hum of a bee garden in flow: many wings beating together, rising and falling
    if (t > this.nextHive) {
      this.nextHive = t + 1.2 + Math.random() * 1.5;
      if (nr.bees) this.hive(t, Math.min(1, nr.bees) * close);
    }
    // v0.106: transformers and cascade compressors: a steady mains hum with its second harmonic
    if (t > this.nextHum) {
      this.nextHum = t + 2.6;
      if (nr.hum) this.mainsHum(t, Math.min(1, nr.hum) * close);
    }
    // v0.90: thick ice sings as it cracks in the cold: falling, laser-like chirps and a deep boom
    if ((nr.ice ?? 0) >= 5 && nr.water + nr.shore > 0.02 && t > this.nextIce) {
      this.nextIce = t + 7 + Math.random() * 20;
      this.iceSing(t, Math.min(1, (nr.water + nr.shore * 3) * 2) * close);
    }
    if (t > this.nextVoice) {
      this.nextVoice = t + 6 + Math.random() * 14;
      if (nr.people > 0 && s.light > 0.25 && close > 0.9) this.voice(t, nr.people);
    }
  },
  /** a crack running through river ice: the high frequencies arrive first, so it falls like a ricochet */
  iceSing(t: number, k: number) {
    const n = 1 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const d = i * (0.15 + Math.random() * 0.3);
      tone(2600 + Math.random() * 1500, t + d, 0.35 + Math.random() * 0.2, { type: "sine", vol: 0.012 * k, bus: ambBus, wet: true, slide: 0.12 });
    }
    if (Math.random() < 0.5) tone(48 + Math.random() * 20, t, 1.4, { type: "sine", vol: 0.04 * k, bus: ambBus, slide: 0.7 });
  },
  /** an iron pick biting stone at the bottom of a shaft: a bright tink and a dull knock */
  pick(t: number, k: number) {
    tone(2000 + Math.random() * 700, t, 0.05, { type: "triangle", vol: 0.006 * k, bus: ambBus, wet: true });
    noise(t, 0.06, { vol: 0.01 * k, freq: 700, q: 2, bus: ambBus });
  },
  /** a charge of powder going off underground: a thump felt more than heard, and rubble settling */
  blast(t: number, k: number) {
    noise(t, 1.8, { vol: 0.09 * k, freq: 160, q: 0.7, type: "lowpass", bus: ambBus, sweep: 60 });
    tone(55, t, 1.2, { type: "sine", vol: 0.05 * k, bus: ambBus, slide: 0.6 });
    for (let i = 0; i < 5; i++) noise(t + 0.6 + Math.random() * 1.2, 0.08, { vol: 0.008 * k, freq: 1500 + Math.random() * 1500, q: 3, bus: ambBus });
  },
  /** a fire against the rock face, and the hiss and crack of water thrown on it */
  fireFace(t: number, k: number) {
    for (let i = 0; i < 6; i++) noise(t + i * 0.12 + Math.random() * 0.1, 0.04, { vol: 0.012 * k, freq: 2500 + Math.random() * 2000, q: 4, bus: ambBus });
    noise(t + 0.9, 1.2, { vol: 0.02 * k, freq: 4000, type: "highpass", bus: ambBus, attack: 0.05 });
  },
  /** hammer on anvil: two ringing strikes and a lighter tap between */
  anvil(t: number, k: number) {
    for (const [d, v] of [[0, 1], [0.32, 0.45], [0.55, 1]] as const) {
      tone(1180 + Math.random() * 40, t + d, 0.5, { type: "sine", vol: 0.01 * k * v, bus: ambBus, wet: true });
      tone(2950, t + d, 0.25, { type: "sine", vol: 0.004 * k * v, bus: ambBus });
    }
  },
  /** the local herd: sheep bleat, cattle low, horses whinny, llamas hum */
  herdCall(t: number, kind: string, k: number) {
    if (kind === "sheep") { const f = 330 + Math.random() * 120; for (let i = 0; i < 4; i++) tone(f * (1 + (i % 2) * 0.04), t + i * 0.09, 0.11, { type: "sawtooth", vol: 0.006 * k, bus: ambBus, filter: 1600, wet: true }); }
    else if (kind === "cattle" || kind === "zebu") tone(kind === "zebu" ? 135 : 115, t, 1.3, { type: "sawtooth", vol: 0.01 * k, bus: ambBus, slide: 0.82, attack: 0.25, filter: 520, wet: true });
    else if (kind === "horse") { tone(900, t, 0.7, { type: "sawtooth", vol: 0.005 * k, bus: ambBus, slide: 0.55, attack: 0.05, filter: 2000, wet: true }); for (let i = 0; i < 4; i++) tone(520 - i * 30, t + 0.6 + i * 0.08, 0.08, { type: "sawtooth", vol: 0.004 * k, bus: ambBus, filter: 1500 }); }
    else if (kind === "llama") tone(310 + Math.random() * 40, t, 0.9, { type: "sine", vol: 0.008 * k, bus: ambBus, slide: 1.12, attack: 0.3, wet: true });
  },
  /** the beater knocking the weft home on a loom, and the clay weights clicking */
  loom(t: number, k: number) {
    tone(260, t, 0.06, { type: "square", vol: 0.006 * k, bus: ambBus, filter: 700 });
    tone(250, t + 0.22, 0.06, { type: "square", vol: 0.005 * k, bus: ambBus, filter: 700 });
    if (Math.random() < 0.5) tone(1400 + Math.random() * 300, t + 0.3, 0.03, { type: "triangle", vol: 0.003 * k, bus: ambBus });
  },
  /** a hammer or a valve somewhere in the works */
  clank(t: number, k: number) {
    tone(180 + Math.random() * 120, t, 0.05, { type: "square", vol: 0.012 * k, bus: ambBus, filter: 1200, wet: true });
    if (Math.random() < 0.3) tone(900 + Math.random() * 300, t + 0.04, 0.03, { type: "triangle", vol: 0.008 * k, bus: ambBus, wet: true });
  },
  /** steam let off from an engine */
  hiss(t: number, k: number) {
    if (!ctx || !noiseBuf) return;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 3000;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03 * k, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    s.connect(f); f.connect(g); g.connect(ambBus); s.start(t, Math.random() * 0.5); s.stop(t + 1.7);
  },
  /** the wooden groan of a water wheel or windmill turning */
  creak(t: number, k: number) {
    tone(110 + Math.random() * 40, t, 0.5, { type: "sawtooth", vol: 0.006 * k, bus: ambBus, slide: 1.15, attack: 0.15, filter: 600 });
  },
  /** a locomotive's whistle in the distance */
  whistle(t: number) {
    for (const [f, d] of [[740, 0], [880, 0]] as const) tone(f, t + d, 1.4, { type: "sine", vol: 0.012, bus: ambBus, attack: 0.08, wet: true });
    tone(660, t + 1.6, 0.6, { type: "sine", vol: 0.01, bus: ambBus, attack: 0.05, wet: true });
  },
  /** a pop and a hiss from the fire */
  crackle(t: number, k: number) {
    tone(1800 + Math.random() * 3000, t, 0.006 + Math.random() * 0.01, { type: "square", vol: 0.01 * Math.min(1, k), bus: ambBus });
    if (Math.random() < 0.15) tone(400 + Math.random() * 300, t + 0.02, 0.02, { type: "triangle", vol: 0.012 * Math.min(1, k), bus: ambBus, slide: 0.6 });
  },
  /** something small going into the water: a frog, a fish rising */
  plop(t: number, k: number) {
    tone(700 + Math.random() * 400, t, 0.07, { type: "sine", vol: 0.02 * k, bus: ambBus, slide: 2.2, attack: 0.004, wet: true });
  },
  gull(t: number) {
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) tone(1300 + Math.random() * 200, t + i * 0.32, 0.22, { type: "sawtooth", vol: 0.006, bus: ambBus, slide: 0.7, attack: 0.03, wet: true });
  },
  /** a wolf howling far off, and sometimes another answering */
  wolf(t: number, k: number) {
    const f = 420 + Math.random() * 80, v = 0.018 * Math.min(1.2, k);
    tone(f * 0.8, t, 2.4, { type: "sine", vol: v, bus: ambBus, slide: 1.3, attack: 0.6, wet: true });
    tone(f * 1.04, t + 2.2, 1.3, { type: "sine", vol: v * 0.8, bus: ambBus, slide: 0.75, attack: 0.1, wet: true });
    if (Math.random() < 0.5) tone(f * 1.2, t + 3.6, 2, { type: "sine", vol: v * 0.5, bus: ambBus, slide: 1.15, attack: 0.5, wet: true });
  },
  /** a deer's bark at dusk, or a stag in the autumn rut */
  deer(t: number, k: number) {
    for (let i = 0; i < 2; i++) tone(260 + Math.random() * 60, t + i * 0.6, 0.18, { type: "sawtooth", vol: 0.008 * k, bus: ambBus, slide: 0.7, attack: 0.01, wet: true });
  },
  /** a bee or fly going past */
  hive(t: number, k: number) {
    for (let i = 0; i < 4; i++) tone(225 + Math.random() * 40, t + Math.random() * 0.4, 1.4 + Math.random() * 0.8, { type: "sawtooth", vol: 0.0022 * k, bus: ambBus, slide: 0.97 + Math.random() * 0.06, attack: 0.4 });
  },
  mainsHum(t: number, k: number) {
    tone(100, t, 2.8, { type: "sine", vol: 0.006 * k, bus: ambBus, attack: 0.6 });
    tone(200, t, 2.8, { type: "sine", vol: 0.0025 * k, bus: ambBus, attack: 0.6 });
  },
  buzz(t: number, k: number) {
    tone(210 + Math.random() * 60, t, 0.8 + Math.random() * 0.8, { type: "sawtooth", vol: 0.0035 * k, bus: ambBus, slide: 0.9 + Math.random() * 0.3, attack: 0.25 });
  },
  /** people talking low at their work, too far off to make out */
  voice(t: number, k: number) {
    const base = 150 + Math.random() * 90, n = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) tone(base * (0.9 + Math.random() * 0.3), t + i * 0.16, 0.12, { type: "triangle", vol: 0.006 * Math.min(1, k), bus: ambBus, slide: 0.9 + Math.random() * 0.25, attack: 0.03 });
  },
  bird(t: number) {
    const base = 2200 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) tone(base * (1 + Math.random() * 0.2), t + i * 0.11, 0.08, { type: "sine", vol: 0.03, bus: ambBus, slide: 1.3 + Math.random() * 0.4, attack: 0.01 });
  },
  /** a quick descending trill, like a willow warbler */
  warbler(t: number) {
    const base = 3600 + Math.random() * 1200, n = 6 + Math.floor(Math.random() * 6);
    for (let i = 0; i < n; i++) tone(base * (1 - i * 0.03), t + i * 0.07, 0.06, { type: "sine", vol: 0.022, bus: ambBus, slide: 0.85, attack: 0.008 });
  },
  cuckoo(t: number) {
    for (let k = 0; k < 2; k++) { tone(660, t + k * 1.1, 0.22, { type: "sine", vol: 0.03, bus: ambBus, attack: 0.03, wet: true }); tone(520, t + k * 1.1 + 0.32, 0.32, { type: "sine", vol: 0.03, bus: ambBus, attack: 0.03, wet: true }); }
  },
  /** a woodpecker drumming somewhere in the trees */
  pecker(t: number) {
    const n = 10 + Math.floor(Math.random() * 8);
    for (let i = 0; i < n; i++) tone(900 + Math.random() * 80, t + i * 0.05, 0.012, { type: "square", vol: 0.012 * (1 - i / n * 0.5), bus: ambBus, wet: true });
  },
  /** frogs croaking by the water on spring and summer nights */
  frog(t: number) {
    const f = 180 + Math.random() * 120;
    for (let i = 0; i < 2 + Math.floor(Math.random() * 2); i++) tone(f, t + i * 0.14, 0.09, { type: "square", vol: 0.008, bus: ambBus, slide: 1.25, attack: 0.01 });
  },
  /** a gust through the leaves */
  rustle(t: number, k: number) {
    if (!ctx || !noiseBuf) return;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2500 + Math.random() * 2000; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.025 * k, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + 3.2);
    s.connect(f); f.connect(g); g.connect(ambBus); s.start(t, Math.random() * 0.5); s.stop(t + 3.4);
  },
  cricket(t: number) {
    for (let i = 0; i < 3; i++) tone(4400, t + i * 0.045, 0.03, { type: "sine", vol: 0.012, bus: ambBus });
  },
  /** v0.72: one call from the animals of this place, by time of day */
  regional(t: number, s: AmbienceState, dawn: boolean) {
    const day = s.light > 0.5, night = s.light < 0.15, dusk = !day && !night;
    const v = (x: number) => ({ type: "sine" as OscillatorType, vol: x, bus: ambBus, wet: true });
    switch (s.region) {
      case "amazon":
        if (dawn || dusk) { // howler monkeys: a deep roaring swell carried for kilometres
          for (let i = 0; i < 5; i++) tone(110 + Math.random() * 30, t + i * 0.7, 0.9, { type: "sawtooth", vol: 0.006, bus: ambBus, attack: 0.3, filter: 500, wet: true });
        } else if (day) { // a macaw's harsh squawk
          for (let i = 0; i < 2; i++) tone(1400 + Math.random() * 300, t + i * 0.35, 0.18, { type: "sawtooth", vol: 0.008, bus: ambBus, slide: 0.7, attack: 0.01, filter: 2600, wet: true });
        } else for (let i = 0; i < 12; i++) tone(5200, t + i * 0.03, 0.02, { type: "square", vol: 0.004, bus: ambBus }); // night insects
        break;
      case "outback":
        if (dawn || dusk) { // a kookaburra's laugh, rising and tumbling
          for (let i = 0; i < 12; i++) tone(900 + Math.sin(i * 0.9) * 300 + i * 20, t + i * 0.11, 0.09, { type: "triangle", vol: 0.016, bus: ambBus, slide: 1.2, attack: 0.01, wet: true });
        } else if (night && s.season !== 1) { tone(470, t, 2.2, { ...v(0.016), slide: 1.25, attack: 0.5 }); tone(560, t + 2, 1.4, { ...v(0.012), slide: 0.8 }); } // a dingo's howl
        break;
      case "rift":
        if (night) { for (let i = 0; i < 3; i++) tone(320, t + i * 1.6, 1, { ...v(0.016), slide: 2.2, attack: 0.15 }); } // a hyena's rising whoop
        else if (day) { for (let i = 0; i < 4; i++) tone(700, t + i * 0.25, 0.14, { type: "triangle", vol: 0.012, bus: ambBus, slide: 0.9, wet: true }); } // a hornbill's hollow calls
        break;
      case "plains":
        if (night) { for (let i = 0; i < 7; i++) tone(700 + Math.random() * 500, t + i * 0.14, 0.12, { ...v(0.012), slide: 1.4, attack: 0.02 }); tone(600, t + 1.1, 1.4, { ...v(0.012), slide: 1.3, attack: 0.3 }); } // coyotes yipping
        else if (day && s.season !== 3) { const f = 2400; [1, 0.8, 1.15, 0.9, 0.7].forEach((m, i) => tone(f * m, t + i * 0.16, 0.14, { ...v(0.02), slide: 0.9, attack: 0.01 })); } // a meadowlark
        break;
      case "kyoto":
        if (day && s.season === 0) { tone(900, t, 0.9, { ...v(0.022), slide: 1.05, attack: 0.3 }); tone(1500, t + 1.1, 0.12, v(0.02)); tone(1800, t + 1.3, 0.12, v(0.02)); tone(1400, t + 1.5, 0.3, { ...v(0.02), slide: 0.9 }); } // the bush warbler's hoo-hokekyo
        else if (day && s.season === 1) for (let i = 0; i < 20; i++) tone(3800 + (i % 2) * 300, t + i * 0.08, 0.06, { type: "square", vol: 0.004, bus: ambBus }); // cicadas
        break;
      case "nile":
        if (day) for (let i = 0; i < 3; i++) tone(500, t + i * 0.32, 0.12, { ...v(0.022), attack: 0.02 }); // a hoopoe: oop-oop-oop
        break;
      case "taiga":
        if (day) { for (let i = 0; i < 2; i++) tone(260, t + i * 0.5, 0.25, { type: "sawtooth", vol: 0.008, bus: ambBus, slide: 0.85, filter: 900, wet: true }); } // a raven's croak
        break;
      case "andes":
        if (day) tone(1900, t, 0.8, { ...v(0.016), slide: 1.12, attack: 0.15 }); // a tinamou's long whistle
        break;
      // restart #12: voices for anywhere on Earth
      case "thames":
        if (day && s.season !== 3) { const f = 2000 + Math.random() * 400; [1, 1.25, 0.9, 1.5, 1.1, 0.8].forEach((m, i) => tone(f * m, t + i * 0.13, 0.11, { ...v(0.016), slide: 1.05, attack: 0.02 })); } // a blackbird's fluting phrase
        else if (day) for (let i = 0; i < 5; i++) tone(5200 - i * 300, t + i * 0.09, 0.05, v(0.012)); // a robin's thin winter song
        break;
      case "aegean":
        if (day && s.season === 1) for (let i = 0; i < 26; i++) tone(4600 + (i % 2) * 400, t + i * 0.06, 0.05, { type: "square", vol: 0.004, bus: ambBus }); // cicadas in the heat
        else if (night) tone(1250, t, 0.25, { ...v(0.016), attack: 0.03 }); // a scops owl's single "tyoo"
        break;
      case "tundra":
        if (day && s.season !== 3) { for (let i = 0; i < 6; i++) tone(420 - i * 18, t + i * 0.09, 0.08, { type: "sawtooth", vol: 0.006, bus: ambBus, filter: 1200, wet: true }); } // a ptarmigan's croaking rattle
        else if (night) tone(300, t, 2.4, { ...v(0.012), slide: 1.35, attack: 0.6 }); // a far wolf
        break;
      case "jungle":
        if (day) { for (let i = 0; i < 4; i++) tone(700 * Math.pow(1.12, i), t + i * 0.45, 0.35, { ...v(0.018), slide: 1.25, attack: 0.05 }); } // a koel's rising "ko-el", again and higher
        else for (let i = 0; i < 16; i++) tone(4800 + (i % 3) * 200, t + i * 0.035, 0.02, { type: "square", vol: 0.004, bus: ambBus }); // night insects
        break;
      case "savanna":
        if (day) { tone(520, t, 0.3, { ...v(0.018), attack: 0.06 }); tone(470, t + 0.35, 0.5, { ...v(0.016), attack: 0.08 }); tone(520, t + 1, 0.3, v(0.014)); } // a dove's soft coo
        else if (night) for (let i = 0; i < 14; i++) tone(5000, t + i * 0.04, 0.02, { type: "square", vol: 0.004, bus: ambBus });
        break;
      case "steppe":
        if (day && s.season !== 3) for (let i = 0; i < 18; i++) tone(3000 + Math.random() * 1600, t + i * 0.07, 0.06, { ...v(0.01), slide: 1.1, attack: 0.01 }); // a skylark high up, singing without a pause
        else if (night && s.season !== 3) tone(360, t, 1.8, { ...v(0.012), slide: 1.3, attack: 0.5 }); // a wolf far off
        break;
    }
  },
  owl(t: number) {
    tone(380, t, 0.35, { type: "sine", vol: 0.035, bus: ambBus, slide: 0.85, attack: 0.08, wet: true });
    tone(360, t + 0.55, 0.6, { type: "sine", vol: 0.03, bus: ambBus, slide: 0.85, attack: 0.1, wet: true });
  },
};
export function setAmbience(s: AmbienceState) { ambience.state = s; setMusicRegion(s.region ?? ""); }
