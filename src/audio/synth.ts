// Instruments made from Web Audio oscillators and noise. No audio files: everything is synthesized.
// Each voice schedules itself at time t and cleans up after it ends.
import { playSample, type SInst, type SampleOpts } from "./samples";

export interface Out { ctx: AudioContext; dest: AudioNode; wet?: AudioNode; noise: AudioBuffer }

export type Inst =
  | "pluck" | "flute" | "bell" | "piano" | "strings" | "brass" | "organ" | "epiano" | "lead" | "arp"
  | "pad" | "drone" | "bass" | "sub" | "choir" | "kalimba" | "marimba" | "harp" | "cello" | "glass"
  | "panflute" | "shakuhachi" | "ney" | "koto" | "didgeridoo" | "jawharp" | "fiddle" | "staccato";
export type Drum = "kick" | "snare" | "hat" | "shaker" | "handdrum" | "tom" | "timpani" | "rim" | "tick" | "clap" | "brush" | "anvil" | "chuff" | "taiko";

/** 2026-12-08 restart: synth instruments played by the recorded orchestra instead, when it has loaded */
const ORCH: Partial<Record<Inst, [SInst, SampleOpts]>> = {
  strings: ["strings", { gain: 0.42, attack: 0.35, wet: 0.55 }], pad: ["strings", { gain: 0.36, attack: 0.9, wet: 0.6 }],
  choir: ["choir", { gain: 0.42, attack: 0.7, wet: 0.65 }], drone: ["cello", { gain: 0.3, attack: 1.2, wet: 0.5 }],
  brass: ["horn", { gain: 0.55, attack: 0.09, wet: 0.5 }], lead: ["horn", { gain: 0.55, attack: 0.09, wet: 0.5 }],
  organ: ["brass", { gain: 0.4, attack: 0.2, wet: 0.5 }],
  cello: ["cello", { gain: 0.5, attack: 0.18, wet: 0.45 }], fiddle: ["strings", { gain: 0.4, attack: 0.1, wet: 0.45 }],
  bass: ["contrabass", { gain: 0.55, attack: 0.08, wet: 0.3 }], sub: ["contrabass", { gain: 0.55, attack: 0.1, wet: 0.3 }],
  staccato: ["strings", { gain: 0.3, attack: 0.02, release: 0.18, wet: 0.4 }],
  harp: ["harp", { gain: 0.5, wet: 0.5 }], pluck: ["harp", { gain: 0.45, wet: 0.45 }], kalimba: ["harp", { gain: 0.4, wet: 0.5 }],
  koto: ["harp", { gain: 0.45, wet: 0.45 }], bell: ["harp", { gain: 0.38, wet: 0.6 }], marimba: ["harp", { gain: 0.4, wet: 0.4 }], glass: ["harp", { gain: 0.3, wet: 0.7 }],
  flute: ["flute", { gain: 0.45, attack: 0.08, wet: 0.5 }], panflute: ["flute", { gain: 0.45, attack: 0.06, wet: 0.5 }],
  shakuhachi: ["flute", { gain: 0.45, attack: 0.12, wet: 0.55 }], ney: ["flute", { gain: 0.42, attack: 0.12, wet: 0.55 }],
};
let orchestra = false;
/** play the music on recorded instruments (falls back to the synthesizer note by note until they load) */
export function useOrchestra(on: boolean) { orchestra = on; }

function env(g: GainNode, t: number, a: number, peak: number, dur: number, release = 0.08) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setTargetAtTime(0.0001, t + Math.max(a, dur), release + dur * 0.15);
}

function osc(o: Out, type: OscillatorType, f: number, t: number, stop: number, detune = 0) {
  const n = o.ctx.createOscillator();
  n.type = type; n.frequency.setValueAtTime(f, t); n.detune.value = detune;
  n.start(t); n.stop(stop);
  return n;
}

function finish(o: Out, node: AudioNode, wet: number) {
  node.connect(o.dest);
  if (o.wet && wet > 0) { const s = o.ctx.createGain(); s.gain.value = wet; node.connect(s); s.connect(o.wet); }
}

/** Play one note on an instrument. dur is the held length in seconds. */
export function note(o: Out, inst: Inst, f: number, t: number, dur: number, vel = 1) {
  const orch = orchestra ? ORCH[inst] : undefined;
  if (orch && playSample(o, orch[0], f, t, dur, vel, orch[1])) return;
  const c = o.ctx;
  const g = c.createGain();
  const end = t + dur + 2.5;
  switch (inst) {
    case "pluck": case "kalimba": {
      const lp = c.createBiquadFilter(); lp.type = "lowpass";
      lp.frequency.setValueAtTime(f * (inst === "kalimba" ? 9 : 6), t); lp.frequency.exponentialRampToValueAtTime(f * 1.3, t + 0.5);
      osc(o, "triangle", f, t, end).connect(lp);
      if (inst === "kalimba") { const h = osc(o, "sine", f * 4.1, t, t + 0.3); const hg = c.createGain(); hg.gain.setValueAtTime(0.25, t); hg.gain.exponentialRampToValueAtTime(0.001, t + 0.25); h.connect(hg); hg.connect(g); }
      lp.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22 * vel, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + Math.min(2.2, 0.5 + dur));
      finish(o, g, 0.3); break;
    }
    case "harp": {
      // a plucked string: bright at first, warm as it rings, with a little shimmer of its octave
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(f * 12, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 1.2);
      osc(o, "triangle", f, t, end).connect(lp);
      const h = osc(o, "sine", f * 2, t, end, 3), hg = c.createGain(); hg.gain.setValueAtTime(0.35, t); hg.gain.exponentialRampToValueAtTime(0.01, t + 1); h.connect(hg); hg.connect(lp);
      lp.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2 * vel, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0006, t + Math.min(3.2, 1.2 + dur));
      finish(o, g, 0.5); break;
    }
    case "fiddle": {
      // v0.84: a folk fiddle: a quick bite of bow, a nasal body resonance and a fast, narrow vibrato
      const bp = c.createBiquadFilter(); bp.type = "peaking"; bp.frequency.value = 2800; bp.gain.value = 7; bp.Q.value = 1.4;
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = Math.min(6000, f * 8);
      const n = osc(o, "sawtooth", f, t, end), lfo = osc(o, "sine", 6.2, t, end), lg = c.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + 0.25);
      lfo.connect(lg); lg.connect(n.frequency); n.connect(bp); bp.connect(lp); lp.connect(g);
      env(g, t, 0.03, 0.05 * vel, dur, 0.15); finish(o, g, 0.35); break;
    }
    case "cello": {
      // a bowed low string: slow bow, rosin noise, vibrato that comes in late
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = Math.min(2400, f * 6); lp.Q.value = 1.2;
      const n = osc(o, "sawtooth", f, t, end), n2 = osc(o, "sawtooth", f, t, end, 6);
      const lfo = osc(o, "sine", 5.4, t, end), lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.008, t + 0.6);
      lfo.connect(lg); lg.connect(n.frequency); lg.connect(n2.frequency);
      n.connect(lp); n2.connect(lp); lp.connect(g);
      env(g, t, Math.min(0.5, dur * 0.35), 0.06 * vel, dur, 0.3); finish(o, g, 0.5); break;
    }
    case "glass": {
      // a glass harmonica: pure tones swelling in and out
      osc(o, "sine", f, t, end).connect(g);
      const h = osc(o, "sine", f * 2.01, t, end), hg = c.createGain(); hg.gain.value = 0.18; h.connect(hg); hg.connect(g);
      env(g, t, Math.min(0.9, dur * 0.5), 0.09 * vel, dur, 0.6); finish(o, g, 0.7); break;
    }
    case "marimba": {
      osc(o, "sine", f, t, end).connect(g);
      const h = osc(o, "sine", f * 4, t, t + 0.2); const hg = c.createGain(); hg.gain.setValueAtTime(0.3, t); hg.gain.exponentialRampToValueAtTime(0.001, t + 0.12); h.connect(hg); hg.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.28 * vel, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
      finish(o, g, 0.25); break;
    }
    // v0.73: the instruments of each place
    case "panflute": case "shakuhachi": case "ney": {
      // breath first, then the tone: more air for the ney, a pitch scoop and late vibrato for the shakuhachi
      const air = inst === "ney" ? 0.12 : inst === "panflute" ? 0.08 : 0.1;
      const n = osc(o, "sine", inst === "shakuhachi" ? f * 0.94 : f, t, end);
      if (inst === "shakuhachi") n.frequency.exponentialRampToValueAtTime(f, t + 0.18);
      const lfo = osc(o, "sine", inst === "shakuhachi" ? 4.6 : 5.5, t, end), lg = c.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * (inst === "panflute" ? 0.004 : 0.014), t + Math.min(0.8, dur * 0.6));
      lfo.connect(lg); lg.connect(n.frequency); n.connect(g);
      const b = c.createBufferSource(); b.buffer = o.noise; b.loop = true;
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * (inst === "panflute" ? 1.5 : 2); bp.Q.value = inst === "ney" ? 1.2 : 3;
      const bg = c.createGain(); bg.gain.setValueAtTime(air * 2.5, t); bg.gain.linearRampToValueAtTime(air, t + 0.12); b.connect(bp); bp.connect(bg); bg.connect(g); b.start(t, Math.random()); b.stop(end);
      env(g, t, inst === "panflute" ? 0.04 : 0.1, 0.12 * vel, dur, 0.15); finish(o, g, 0.5); break;
    }
    case "koto": {
      // a plucked silk string, bright, with the player pressing behind the bridge to bend it up now and then
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(f * 14, t); lp.frequency.exponentialRampToValueAtTime(f * 2.5, t + 0.6);
      const s1 = osc(o, "sawtooth", f, t, end); if (Math.random() < 0.3) { s1.frequency.setValueAtTime(f, t + 0.25); s1.frequency.linearRampToValueAtTime(f * 1.06, t + 0.45); }
      s1.connect(lp); lp.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11 * vel, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0006, t + Math.min(2.6, 0.9 + dur));
      finish(o, g, 0.4); break;
    }
    case "didgeridoo": {
      // a low drone whose formant wobbles as the player's mouth shapes it, with circular-breath pulses
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 4; bp.frequency.value = f * 3;
      const lfo = osc(o, "sine", 0.6 + Math.random() * 0.8, t, end), lg = c.createGain(); lg.gain.value = f * 1.6; lfo.connect(lg); lg.connect(bp.frequency);
      const s1 = osc(o, "sawtooth", f, t, end); s1.connect(bp); const sub = osc(o, "sine", f, t, end), sg = c.createGain(); sg.gain.value = 0.5; sub.connect(sg); sg.connect(g);
      bp.connect(g); env(g, t, 0.3, 0.09 * vel, dur, 0.5); finish(o, g, 0.3); break;
    }
    case "jawharp": {
      // a twang whose overtones are swept by the mouth
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 8;
      bp.frequency.setValueAtTime(f * 3, t); bp.frequency.exponentialRampToValueAtTime(f * 8, t + 0.25); bp.frequency.exponentialRampToValueAtTime(f * 4, t + 0.6);
      osc(o, "square", f, t, end).connect(bp); bp.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.08 * vel, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0006, t + Math.min(1.4, 0.5 + dur));
      finish(o, g, 0.3); break;
    }
    case "flute": {
      const n = osc(o, "sine", f, t, end), n2 = osc(o, "triangle", f, t, end);
      const lfo = osc(o, "sine", 5.2, t, end), lg = c.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + 0.35);
      lfo.connect(lg); lg.connect(n.frequency); lg.connect(n2.frequency);
      const mix = c.createGain(); mix.gain.value = 0.4; n2.connect(mix); mix.connect(g); n.connect(g);
      const b = c.createBufferSource(); b.buffer = o.noise; b.loop = true;
      const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f * 2; bp.Q.value = 2;
      const bg = c.createGain(); bg.gain.value = 0.05; b.connect(bp); bp.connect(bg); bg.connect(g); b.start(t, Math.random()); b.stop(end);
      env(g, t, 0.07, 0.13 * vel, dur, 0.12); finish(o, g, 0.45); break;
    }
    case "bell": {
      const car = osc(o, "sine", f, t, end), mod = osc(o, "sine", f * 3.5, t, end), mg = c.createGain();
      mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + 1.6);
      mod.connect(mg); mg.connect(car.frequency); car.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12 * vel, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0006, t + 2.4);
      finish(o, g, 0.55); break;
    }
    case "piano": {
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(Math.min(9000, f * 8), t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 1.5);
      osc(o, "triangle", f, t, end).connect(lp);
      const h = osc(o, "sine", f * 2, t, end), hg = c.createGain(); hg.gain.value = 0.3; h.connect(hg); hg.connect(lp);
      lp.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2 * vel, t + 0.005); g.gain.setTargetAtTime(0.06 * vel, t + 0.01, 0.25); g.gain.setTargetAtTime(0.0001, t + dur, 0.2);
      finish(o, g, 0.35); break;
    }
    case "strings": case "choir": {
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = inst === "choir" ? 1100 : 1700; lp.Q.value = inst === "choir" ? 4 : 0.7;
      for (const d of [-8, 0, 8]) osc(o, inst === "choir" ? "triangle" : "sawtooth", f, t, end, d).connect(lp);
      const lfo = osc(o, "sine", 4.6, t, end), lg = c.createGain(); lg.gain.value = 4; lfo.connect(lg); lg.connect(lp.frequency);
      lp.connect(g); env(g, t, Math.min(0.6, dur * 0.4), 0.05 * vel, dur, 0.35); finish(o, g, 0.6); break;
    }
    case "brass": {
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 1.5;
      lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(Math.min(5000, f * 7), t + 0.08); lp.frequency.setTargetAtTime(f * 3.5, t + 0.1, 0.2);
      osc(o, "sawtooth", f, t, end).connect(lp); osc(o, "sawtooth", f, t, end, 6).connect(lp);
      lp.connect(g); env(g, t, 0.05, 0.07 * vel, dur, 0.1); finish(o, g, 0.35); break;
    }
    case "organ": {
      [1, 2, 3, 4, 6].forEach((h, i) => { const n = osc(o, "sine", f * h, t, end), hg = c.createGain(); hg.gain.value = [1, 0.6, 0.35, 0.25, 0.12][i]; n.connect(hg); hg.connect(g); });
      env(g, t, 0.02, 0.05 * vel, dur, 0.06); finish(o, g, 0.4); break;
    }
    case "epiano": {
      const car = osc(o, "sine", f, t, end), mod = osc(o, "sine", f, t, end), mg = c.createGain();
      mg.gain.setValueAtTime(f * 1.4, t); mg.gain.exponentialRampToValueAtTime(f * 0.02, t + 0.6);
      mod.connect(mg); mg.connect(car.frequency); car.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16 * vel, t + 0.004); g.gain.setTargetAtTime(0.05 * vel, t + 0.01, 0.4); g.gain.setTargetAtTime(0.0001, t + dur, 0.15);
      finish(o, g, 0.35); break;
    }
    case "lead": {
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
      osc(o, "square", f, t, end).connect(lp); osc(o, "sawtooth", f, t, end, 9).connect(lp);
      lp.connect(g); env(g, t, 0.012, 0.035 * vel, dur, 0.06); finish(o, g, 0.35); break;
    }
    case "arp": {
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 5;
      lp.frequency.setValueAtTime(3800, t); lp.frequency.exponentialRampToValueAtTime(380, t + 0.25);
      osc(o, "sawtooth", f, t, end).connect(lp); lp.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06 * vel, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.4);
      finish(o, g, 0.4); break;
    }
    case "pad": {
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1100, t + dur * 0.6);
      for (const d of [-12, 0, 12]) osc(o, "sawtooth", f, t, end, d).connect(lp);
      lp.connect(g); env(g, t, Math.min(1.5, dur * 0.4), 0.035 * vel, dur, 0.6); finish(o, g, 0.7); break;
    }
    case "drone": {
      osc(o, "sine", f, t, end).connect(g); const fifth = osc(o, "sine", f * 1.5, t, end), fg = c.createGain(); fg.gain.value = 0.4; fifth.connect(fg); fg.connect(g);
      env(g, t, Math.min(2, dur * 0.4), 0.07 * vel, dur, 0.8); finish(o, g, 0.5); break;
    }
    case "bass": {
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 0.2);
      osc(o, "triangle", f, t, end).connect(lp); osc(o, "sine", f / 2, t, end).connect(lp);
      lp.connect(g); env(g, t, 0.01, 0.16 * vel, dur, 0.06); finish(o, g, 0.05); break;
    }
    case "sub": {
      osc(o, "sine", f, t, end).connect(g); env(g, t, 0.02, 0.18 * vel, dur, 0.1); finish(o, g, 0); break;
    }
  }
}

export function drum(o: Out, d: Drum, t: number, vel = 1) {
  if (orchestra) {
    // the big drums of film scores: taiko for the beat, real timpani rolls and hits
    if ((d === "taiko" || d === "kick" || d === "handdrum") && playSample(o, "taiko", d === "handdrum" ? 147 : 98, t, 1.5, vel, { gain: 0.75, wet: 0.45 })) return;
    if ((d === "timpani" || d === "tom") && playSample(o, "timpani", d === "tom" ? 98 : 73, t, 2, vel, { gain: 0.7, wet: 0.5 })) return;
  }
  if (d === "taiko") d = "tom";
  const c = o.ctx;
  const g = c.createGain();
  const noise = (dur: number, type: BiquadFilterType, f: number, q = 1, v = 0.3) => {
    const b = c.createBufferSource(); b.buffer = o.noise; b.loop = true;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const ng = c.createGain(); ng.gain.setValueAtTime(v * vel, t); ng.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    b.connect(fl); fl.connect(ng); ng.connect(g); b.start(t, Math.random() * 0.5); b.stop(t + dur + 0.05);
  };
  const thump = (f0: number, f1: number, dur: number, v: number, type: OscillatorType = "sine") => {
    const n = osc(o, type, f0, t, t + dur + 0.05); n.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
    const tg = c.createGain(); tg.gain.setValueAtTime(v * vel, t); tg.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    n.connect(tg); tg.connect(g);
  };
  switch (d) {
    case "kick": thump(150, 42, 0.35, 0.5); break;
    case "snare": noise(0.18, "bandpass", 1900, 0.8, 0.28); thump(200, 150, 0.1, 0.15, "triangle"); break;
    case "brush": noise(0.22, "bandpass", 3500, 0.6, 0.08); break;
    case "hat": noise(0.05, "highpass", 7500, 1, 0.12); break;
    case "shaker": noise(0.09, "highpass", 5200, 1, 0.07); break;
    case "handdrum": thump(240, 120, 0.25, 0.32); noise(0.04, "bandpass", 900, 1, 0.12); break;
    case "tom": thump(150, 80, 0.4, 0.35); break;
    case "timpani": thump(98, 86, 1.2, 0.35); noise(0.08, "lowpass", 400, 1, 0.12); break;
    case "rim": thump(820, 780, 0.04, 0.12, "triangle"); break;
    case "tick": thump(3200, 3000, 0.03, 0.04, "square"); break;
    case "anvil": thump(1180, 1170, 0.5, 0.09); thump(2950, 2940, 0.22, 0.04); noise(0.02, "highpass", 4000, 1, 0.1); break;
    case "chuff": noise(0.16, "bandpass", 1100, 0.7, 0.16); noise(0.08, "lowpass", 300, 1, 0.12); break;
    case "clap": for (let i = 0; i < 3; i++) { const b = c.createBufferSource(); b.buffer = o.noise; const fl = c.createBiquadFilter(); fl.type = "bandpass"; fl.frequency.value = 1200; const ng = c.createGain(); ng.gain.setValueAtTime(0.18 * vel, t + i * 0.012); ng.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.012 + 0.12); b.connect(fl); fl.connect(ng); ng.connect(g); b.start(t + i * 0.012, Math.random() * 0.5); b.stop(t + 0.3); } break;
  }
  g.connect(o.dest);
  if (o.wet) { const s = c.createGain(); s.gain.value = d === "timpani" || d === "tom" ? 0.3 : 0.1; g.connect(s); s.connect(o.wet); }
}
