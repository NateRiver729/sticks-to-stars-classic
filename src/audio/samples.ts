// 2026-12-08 restart: a recorded orchestra for the music (Z: "less chiptune, more epic"). Real instrument
// recordings from the Musyng Kite soundfont (via gleitz/midi-js-soundfonts, CC BY-SA 3.0), one note every
// three semitones, pitched to the notes between. Sustained instruments loop the steady middle of the note.
import type { Out } from "./synth";

export type SInst = "strings" | "choir" | "horn" | "brass" | "cello" | "contrabass" | "harp" | "flute" | "timpani" | "taiko";
const SUSTAIN = new Set<SInst>(["strings", "choir", "horn", "brass", "cello", "contrabass", "flute"]);
const SETS = new Map<SInst, { m: number[]; b: Map<number, AudioBuffer> }>();
let loading: Promise<void> | null = null;
/** the recordings are quieter than the old synth voices: bring them up to sit at the same level */
const LEVEL = 1.6;

/** fetch and decode every sample once (about 3 MB); notes fall back to the synthesizer until they're in */
export function loadOrchestra(ctx: BaseAudioContext, base = "music/") {
  loading ??= (async () => {
    const man = (await (await fetch(base + "manifest.json")).json()) as Record<SInst, number[]>;
    await Promise.all(Object.entries(man).map(async ([k, notes]) => {
      const set = { m: notes, b: new Map<number, AudioBuffer>() };
      await Promise.all(notes.map(async (m) => {
        try { set.b.set(m, await ctx.decodeAudioData(await (await fetch(`${base}${k}/${m}.mp3`)).arrayBuffer())); } catch { /* that note stays synthesized */ }
      }));
      if (set.b.size) SETS.set(k as SInst, set);
    }));
  })().catch(() => {});
  return loading;
}
export const hasSample = (i: SInst) => SETS.has(i);

export interface SampleOpts { gain?: number; attack?: number; release?: number; wet?: number }
/** Play one recorded note at frequency f from time t for dur seconds. False if that instrument isn't loaded. */
export function playSample(o: Out, inst: SInst, f: number, t: number, dur: number, vel = 1, opts: SampleOpts = {}) {
  const set = SETS.get(inst);
  if (!set) return false;
  const midi = 69 + 12 * Math.log2(f / 440);
  let best = set.m[0];
  for (const m of set.m) if (set.b.has(m) && Math.abs(m - midi) < Math.abs(best - midi)) best = m;
  const buf = set.b.get(best);
  if (!buf) return false;
  const c = o.ctx, src = c.createBufferSource(), g = c.createGain();
  src.buffer = buf;
  src.playbackRate.value = Math.pow(2, (midi - best) / 12);
  const rate = src.playbackRate.value, natural = (buf.duration - 0.4) / rate;
  const sustain = SUSTAIN.has(inst) && dur > natural * 0.7;
  if (sustain) { src.loop = true; src.loopStart = 0.75; src.loopEnd = Math.min(buf.duration - 0.5, 2.25); }
  const a = opts.attack ?? 0.01, rel = opts.release ?? (SUSTAIN.has(inst) ? 0.6 : 1.5), peak = (opts.gain ?? 0.5) * vel * LEVEL;
  const end = SUSTAIN.has(inst) ? t + Math.max(a, dur) : t + Math.min(natural, Math.max(dur, 0.4) + rel);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, end);
  g.gain.exponentialRampToValueAtTime(0.0001, end + rel);
  src.connect(g); g.connect(o.dest);
  if (o.wet && (opts.wet ?? 0.5) > 0) { const s = c.createGain(); s.gain.value = opts.wet ?? 0.5; g.connect(s); s.connect(o.wet); }
  src.start(t); src.stop(end + rel + 0.05);
  return true;
}
