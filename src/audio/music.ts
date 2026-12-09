// The music engine. A Piece performs one Track: chords, bass, a melody built from a motif that is
// repeated and varied, arpeggios, sparkles and drums, arranged in 8-bar sections that build and
// fall away. The Conductor picks tracks for the moment and crossfades between them.
import { drum, note, type Drum, type Inst, type Out } from "./synth";
import { EMPTY } from "../core/mode";

/** 2026-12-08 restart: the score is played by a recorded orchestra and arranged like a film score (Z: "less
 *  chiptune, more epic"): strings and horns, choir in the big moments, cellos and basses, taiko and timpani */
export const EPIC = EMPTY;
const EPIC_BAND = { pad: "strings", lead: "brass", bass: "bass", perc: "epic", sparkle: "harp", arp: "staccato" };
const EPIC_SITUATION: Partial<Record<Situation, Partial<typeof EPIC_BAND>>> = {
  night: { lead: "flute", perc: "none", arp: undefined }, dawn: { lead: "flute", pad: "choir", perc: "none", arp: undefined },
  rain: { lead: "cello", perc: "none", arp: undefined }, snow: { lead: "flute", perc: "none", arp: undefined },
  dusk: { lead: "cello", perc: "soft" }, lament: { lead: "cello", perc: "none", arp: undefined },
  danger: { perc: "battle" }, storm: { perc: "battle", lead: "brass" }, menu: { pad: "choir", perc: "soft" },
  space: { pad: "choir", lead: "flute", perc: "none", arp: undefined }, moon: { pad: "choir", lead: "flute", perc: "none", arp: undefined },
};
import { candidates, ERA_BANDS, MODES, REGION_BAND, SITUATION_BAND, TRACK, TRACKS, type Situation, type Track } from "./tracks";

const A2 = 110;
function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }

/** Drum patterns over 16 sixteenth notes. Letters: k kick, s snare, h hat, x shaker, d hand drum, t tom, b brush, r rim, c clap, p timpani, i tick, a anvil, z steam chuff. */
const PERC: Record<string, string[]> = {
  tribal: ["d...d..dd...d.d.", "x.x.x.x.x.x.x.x."],
  frame: ["d.....d.d.......", "....r.......r..."],
  brushes: ["k.......k.......", "b...b...b...b..."],
  orchestral: ["p.......p.......", "....s.......s.ss"],
  kit: ["k.......k.k.....", "....s.......s...", "h.h.h.h.h.h.h.h."],
  machine: ["k...k...k...k...", "....c.......c...", "..h...h...h...hh"],
  minimal: ["k.......k.......", "......i.......i."],
  pulse: ["k...k...k...k...", "h.hhh.hhh.hhh.hh"],
  // v0.84: the works (hammer on anvil over the chuff of an engine) and a harvest dance
  forge: ["k.......k.......", "a.....a.a.......", "z...z...z...z..."],
  harvest: ["d...d...d...d...", "....c.......c.c.", "x.xxx.xxx.xxx.xx"],
  // 2026-12-08 restart: film-score drums
  epic: ["T.......T..T....", "p...............", "............t..."],
  soft: ["T...............", "........p......."],
  battle: ["T...T...T.T.T...", "p.p.....p.p.....", "....t.......t.tt"],
  none: [],
};
const DRUM_OF: Record<string, Drum> = { T: "taiko", k: "kick", s: "snare", h: "hat", x: "shaker", d: "handdrum", t: "tom", b: "brush", r: "rim", c: "clap", p: "timpani", i: "tick", a: "anvil", z: "chuff" };

export class Piece {
  readonly out: GainNode;
  private step = 0;
  private next = 0;
  private r: () => number;
  private scale: number[];
  private motif: number[] = [];
  private motifB: number[] = [];
  stopped = false;
  started = 0;
  private endAt = Infinity;
  private lastDeg?: number;

  constructor(private o: Out, readonly track: Track, dest: AudioNode, private era: number) {
    this.out = o.ctx.createGain();
    this.out.gain.value = 0.0001;
    this.out.connect(dest);
    this.r = rng(track.seed);
    this.scale = MODES[track.mode];
    this.motif = this.makeMotif();
    this.motifB = this.makeMotif();
  }

  private makeMotif() {
    // 8 eighth-note slots of scale degrees (or -99 for a rest), mostly stepwise
    const m: number[] = [];
    let d = Math.floor(this.r() * 5);
    for (let i = 0; i < 8; i++) {
      if (i > 0 && this.r() < 0.28) { m.push(-99); continue; }
      d += Math.round((this.r() - 0.5) * 4);
      d = Math.max(-2, Math.min(9, d));
      m.push(d);
    }
    return m;
  }

  start(at: number, fade: number) {
    this.next = at;
    this.started = at;
    this.out.gain.setValueAtTime(0.0001, at);
    this.out.gain.exponentialRampToValueAtTime(1, at + fade);
  }

  stop(at: number, fade: number) {
    this.stopped = true;
    this.endAt = at + fade;
    this.out.gain.cancelScheduledValues(at);
    this.out.gain.setValueAtTime(Math.max(0.0001, this.out.gain.value), at);
    this.out.gain.exponentialRampToValueAtTime(0.0001, at + fade);
    setTimeout(() => this.out.disconnect(), (fade + 3) * 1000);
  }

  /** Schedule notes up to `until` (audio clock seconds). */
  schedule(until: number) {
    until = Math.min(until, this.endAt);
    const six = 60 / (this.track.tempo * (EPIC ? 0.85 : 1)) / 4; // the orchestral score breathes a little slower
    while (this.next < until) { this.play(this.step, this.next, six); this.step++; this.next += six; }
  }

  done(now: number) { return now > this.endAt + 0.5; }

  get bars() { return Math.floor(this.step / 16); }

  private freq(deg: number, oct = 0) {
    const n = this.scale.length;
    const o = Math.floor(deg / n);
    const semis = this.scale[((deg % n) + n) % n] + 12 * (o + oct) + this.track.root;
    return A2 * Math.pow(2, semis / 12);
  }

  private play(step: number, t: number, six: number) {
    const tr = this.track, o = { ...this.o, dest: this.out };
    const offWorld = tr.situation === "space" || tr.situation === "moon" || tr.situation === "menu";
    const band: { pad: string; lead: string; bass: string; perc: string; sparkle?: string; arp?: string } = EPIC ? { ...EPIC_BAND, ...EPIC_SITUATION[tr.situation] } : { ...(ERA_BANDS[offWorld ? tr.era : this.era] ?? ERA_BANDS[0]), ...(!offWorld && this.era < 3 ? REGION_BAND[musicRegion] : undefined), ...SITUATION_BAND[tr.situation] };
    const bar = Math.floor(step / 16), inBar = step % 16;
    const section = Math.floor(bar / 8);
    // arrangement: 0 intro, then build and release; deterministic per track so it has a shape
    const shape = [0.35, 0.7, 1, 0.75, 0.45, 1, 0.85, 0.5][section % 8];
    const energy = Math.min(1, shape * (0.55 + tr.density));
    const chordDeg = tr.prog[bar % tr.prog.length];
    const sit = tr.situation;
    const calm = sit === "night" || sit === "space" || sit === "moon" || sit === "dawn" || sit === "rain" || sit === "snow" || sit === "lament";
    const n = this.scale.length;
    const third = n === 5 ? 2 : 2, fifth = n === 5 ? 3 : 4;

    // pad chord, one per bar (two bars when calm)
    if (inBar === 0 && (!calm || bar % 2 === 0)) {
      const len = six * 16 * (calm ? 2 : 1);
      for (const d of [0, third, fifth]) note(o, band.pad as Inst, this.freq(chordDeg + d, 1), t, len * 0.95, 0.8 + energy * 0.3);
      // v0.202: richer voicings: a soft seventh from the Industry era on, and an added ninth in the quiet pieces
      if (n === 7 && (this.era >= 3 || calm)) note(o, band.pad as Inst, this.freq(chordDeg + 6, 1), t + 0.02, len * 0.9, 0.45 + energy * 0.15);
      if (calm) note(o, band.pad as Inst, this.freq(chordDeg + n + 1, 1), t + 0.04, len * 0.85, 0.35);
      // the choir comes in for the big sections: root and fifth, and the root an octave up
      if (EPIC && !calm && energy > 0.65) for (const [d, oc] of [[0, 1], [fifth, 1], [0, 2]] as const) note(o, "choir", this.freq(chordDeg + d, oc), t + 0.05, len * 0.95, 0.5 + energy * 0.35);
    }
    // bass
    if (band.bass !== "none") {
      const pattern = sit === "danger" || sit === "storm" ? inBar % 2 === 0 : sit === "building" ? inBar % 4 === 0 || inBar === 10 : calm ? inBar === 0 && bar % 2 === 0 : inBar === 0 || inBar === 8 || (energy > 0.8 && inBar === 14);
      // v0.202: in the busier bars the bass walks into the next chord instead of jumping to it
      const nextDeg = tr.prog[(bar + 1) % tr.prog.length], walk = inBar === 14 && nextDeg !== chordDeg;
      const bd = walk ? nextDeg + (nextDeg > chordDeg ? -1 : 1) : chordDeg + (inBar === 14 ? fifth : 0), bl = six * (calm ? 30 : sit === "danger" || sit === "storm" ? 1.6 : 6);
      if (pattern) note(o, band.bass as Inst, this.freq(bd, -1), t, bl, 0.8);
      if (pattern && EPIC) note(o, "cello", this.freq(bd, 0), t, bl, 0.55); // cellos double the basses an octave up
    } else if (inBar === 0 && bar % 2 === 0) note(o, "drone", this.freq(chordDeg, -1), t, six * 32, 0.7);

    // melody: motif A for most bars, motif B in the second half of each section, transposed to the chord
    const melodyOn = sit !== "space" && (sit !== "moon" || bar % 2 === 1) && energy > 0.4;
    // v0.202: a little swing on the off-beats in the lively pieces, and every note a few milliseconds human
    const swing = calm ? 0 : sit === "harvest" || sit === "day" || sit === "explore" || sit === "dusk" ? 0.2 : 0.08;
    const tm = Math.max(t, t + (inBar % 4 === 2 ? six * swing : 0) + (this.r() - 0.5) * 0.014);
    if (melodyOn && inBar % 2 === 0 && (!EPIC || inBar % 4 === 0)) { // the orchestra's tune moves in broader steps
      const m = (bar % 8) >= 4 ? this.motifB : this.motif;
      const slot = (inBar / 2 + (bar % 2) * 4) % 8;
      let d = m[slot];
      if (d !== -99 && this.r() < (calm ? 0.55 : 0.85)) {
        if (this.r() < 0.12) d += this.r() < 0.5 ? 1 : -1; // small variations each time through
        const nextRest = m[(slot + 1) % 8] === -99;
        note(o, band.lead as Inst, this.freq(d + chordDeg % 2, EPIC ? 1 : 2), tm, six * (nextRest ? 3.5 : 1.8) * (EPIC ? 2.2 : 1), (0.75 + energy * 0.35) * (0.9 + this.r() * 0.2));
        this.lastDeg = d + chordDeg % 2;
      } else if (d === -99 && energy > 0.55 && band.sparkle && this.lastDeg !== undefined && this.r() < 0.6) {
        // v0.202: in the melody's rests a second voice answers it, softly, a third above
        note(o, band.sparkle as Inst, this.freq(this.lastDeg + third, 2), tm, six * 3, 0.38);
      }
    }
    // arpeggio
    if (band.arp && (sit === "research" || sit === "launch" || sit === "building" || energy > 0.7) && !calm) {
      // the strings drive the big sections with a pulsing ostinato on the chord
      if (EPIC) { const seq = [0, 0, fifth, 0, n, 0, fifth, 0]; if (inBar % 2 === 0) note(o, "staccato", this.freq(chordDeg + seq[(inBar >> 1) % 8], 0), t, six * 1.4, 0.55 + energy * 0.45); }
      else {
      const seq = [0, third, fifth, n, fifth, third];
      if (inBar % (sit === "launch" ? 1 : 2) === 0) note(o, band.arp as Inst, this.freq(chordDeg + seq[(step >> (sit === "launch" ? 0 : 1)) % seq.length], 1 + (sit === "launch" && section % 2 ? 1 : 0)), t, six * 1.5, 0.6 + energy * 0.4);
      }
    }
    // sparkles: occasional high notes, more at night, in space and in winter
    if (band.sparkle && (inBar % 4 === 3) && this.r() < (calm ? 0.35 : 0.15) + (tr.season === 3 ? 0.1 : 0)) {
      note(o, band.sparkle as Inst, this.freq(chordDeg + Math.floor(this.r() * 7), 3), t, six * 6, 0.45);
    }
    // drums
    if (!calm || (sit === "night" && energy > 0.9)) {
      const pat = sit === "danger" ? ["k...k...k...k.k.", "....s.......s.ss", "t.....t.t...t..."] : sit === "launch" && section % 2 === 1 ? ["k.k.k.k.k.k.k.k.", "s.ss.ss.s.ssssss"] : PERC[band.perc] ?? [];
      // v0.202: a short fill on the hand drum or toms to close each eight-bar section
      const fill = bar % 8 === 7 && inBar >= 12 && energy > 0.5 && sit !== "danger";
      if (fill) drum(o, EPIC ? (inBar % 2 ? "timpani" : "taiko") : band.perc === "tribal" || band.perc === "frame" || band.perc === "harvest" ? "handdrum" : "tom", t, 0.5 + (inBar - 12) * 0.12);
      pat.forEach((line, li) => {
        if (fill && li > 0) return;
        if (li > 0 && energy < 0.5) return;
        if (li === 0 && energy < 0.3) return;
        const ch = line[inBar];
        if (ch && ch !== ".") drum(o, DRUM_OF[ch], t, (sit === "research" ? 0.55 : 0.85) * (0.6 + energy * 0.4));
      });
    }
  }

  /** A short musical phrase over the top, in this piece's key. */
  stinger(kind: StingerKind, t: number) {
    const o = { ...this.o, dest: this.out };
    const lead = (ERA_BANDS[this.era] ?? ERA_BANDS[0]).lead as Inst;
    const n = this.scale.length;
    const phrases: Record<StingerKind, number[]> = {
      discovery: [0, 2, 4, n], build: [0, 4], worker: [2, 4, n], era: [0, 2, 4, n, n + 2, n + 4], arrive: [n + 4, n + 2, n, 4], level: [0, 4, n, n + 2], alarm: [1, 0, 1, 0],
    };
    const inst: Inst = kind === "arrive" ? "bell" : kind === "alarm" ? "lead" : lead;
    phrases[kind].forEach((d, i) => note(o, inst, this.freq(d, kind === "alarm" ? 1 : 2), t + i * 0.11, kind === "era" && i === 5 ? 1.6 : 0.5, 0.9));
    if (kind === "era") for (const d of [0, 2, 4]) note(o, "strings", this.freq(d, 1), t, 2.5, 1.2);
  }
}

/** v0.73: the starting place, for its instruments */
let musicRegion = "";
export function setMusicRegion(r: string) { musicRegion = r; }
export type StingerKind = "discovery" | "build" | "worker" | "era" | "arrive" | "level" | "alarm";

export interface MusicContext { situation: Situation; era: number; season: number }

/** Chooses what plays: follows the game's situation, crossfades, and lets the player pick tracks. */
export class Conductor {
  current: Piece | null = null;
  private old: Piece[] = [];
  private ctxNow: MusicContext = { situation: "menu", era: 0, season: 0 };
  /** a track the player chose; it plays until skipped or the situation changes a lot */
  pinned: string | null = null;
  private recent: string[] = [];
  variety = 0.5;
  onChange: (t: Track | null) => void = () => {};

  constructor(private o: Out, private dest: AudioNode) {}

  setContext(c: MusicContext) {
    const prev = this.ctxNow;
    this.ctxNow = c;
    if (!this.current) { this.pickAndPlay(); return; }
    if (this.pinned) return;
    if (prev.situation !== c.situation || (this.current.track.season !== -1 && this.current.track.season !== c.season && this.current.bars >= 8)) this.pickAndPlay();
  }

  /** Called often: schedules notes and rotates tracks after they have played long enough. */
  tick() {
    const now = this.o.ctx.currentTime;
    const p = this.current;
    if (p) {
      p.schedule(now + 0.35);
      // longer tracks with low variety, shorter with high variety: 16 to 48 bars
      const maxBars = Math.round(48 - this.variety * 32);
      if (!this.pinned && p.bars >= maxBars) this.pickAndPlay();
    }
    for (const q of this.old) q.schedule(now + 0.35);
    this.old = this.old.filter((q) => !q.done(now));
  }

  pickAndPlay(id?: string) {
    const c = this.ctxNow;
    let t: Track | undefined = id ? TRACK[id] : undefined;
    if (!t) {
      const pool = candidates(c.situation, c.era, c.season).filter((x) => x.id !== this.current?.track.id);
      const fresh = pool.filter((x) => !this.recent.includes(x.id));
      const from = (fresh.length ? fresh : pool).slice(0, Math.max(1, Math.round(2 + this.variety * 8)));
      t = from[Math.floor(Math.random() * from.length)] ?? TRACKS[0];
    }
    this.play(t);
  }

  private play(t: Track) {
    const now = this.o.ctx.currentTime;
    const fade = t.situation === "danger" || t.situation === "launch" ? 1.5 : 4;
    if (this.current) {
      const old = this.current;
      old.stop(now, fade);
      this.old.push(old);
    }
    const p = new Piece(this.o, t, this.dest, this.ctxNow.era);
    p.start(now + 0.1, fade);
    this.current = p;
    this.recent = [t.id, ...this.recent.filter((x) => x !== t.id)].slice(0, 12);
    this.onChange(t);
  }

  skip() { this.pinned = null; this.pickAndPlay(); }
  choose(id: string) { this.pinned = id; this.pickAndPlay(id); }
  unpin() { this.pinned = null; }
  stinger(kind: StingerKind) { this.current?.stinger(kind, this.o.ctx.currentTime + 0.02); }
}
