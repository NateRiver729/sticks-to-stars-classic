// Electronics and computers: switching elements and the machines built from them.
// A computer's speed comes from how fast its switches change state; its power from how many it has and
// what each one draws; its reliability from how often one of them fails. Representative machines:
// - Relays: Harvard Mark I (1944), about 3,500 relays and 765,000 parts; 3 additions a second
//   (Aiken & Hopper, Electrical Engineering 65, 1946). Zuse's Z3 (1941): 2,600 relays, about 4 kW.
// - Vacuum tubes: ENIAC (1946), 17,468 tubes, 150 kW, 5,000 additions a second; after its heaters
//   were run gently, a tube failed about every two days (Weik, BRL Report 971, 1955; Randall, 1982).
// - Transistors: IBM 7090 (1959), about 50,000 germanium transistors, an addition in 4.36 µs
//   (IBM 7090 Reference Manual, 1961). Its power here is an estimate.
// - Integrated circuits: a 1970s minicomputer of a few hundred chips, about a million additions a
//   second on a couple of kilowatts (estimate, PDP-11 class).
// Programs: the Mark I read its instructions from punched paper tape, a few a second, so a fast
// machine on tape waits on the reader. ENIAC was programmed by rewiring plugboards, which ran at full
// speed but took days for each new problem. Mercury delay lines (EDSAC, 1949, 1,024 words in 32 tanks)
// and magnetic cores (Whirlwind, 1953) held the program in memory, at the machine's own speed.
// A receiving tube weighed about 30 g, most of it glass.

export interface SwitchKind {
  id: string;
  name: string;
  /** a representative machine */
  machine: string;
  /** switching elements in it */
  count: number;
  /** additions a second */
  adds: number;
  /** electrical power, kW */
  kW: number;
  /** element failures a day for the whole machine */
  failsPerDay: number;
  /** minutes to find and replace a failed element */
  fixMin: number;
}

export const SWITCHES: Record<string, SwitchKind> = {
  relay: { id: "relay", name: "Relays", machine: "Harvard Mark I (1944)", count: 3500, adds: 3, kW: 5, failsPerDay: 0.1, fixMin: 20 },
  tube: { id: "tube", name: "Vacuum tubes", machine: "ENIAC (1946)", count: 17468, adds: 5000, kW: 150, failsPerDay: 0.5, fixMin: 15 },
  transistor: { id: "transistor", name: "Transistors", machine: "IBM 7090 (1959)", count: 50000, adds: 229000, kW: 30, failsPerDay: 0.05, fixMin: 30 },
  ic: { id: "ic", name: "Integrated circuits", machine: "1970s minicomputer", count: 400, adds: 1e6, kW: 2, failsPerDay: 0.01, fixMin: 30 },
};

/** how the program is held: the share of the machine's time on useful work, and how many
 *  instructions a second it can feed (tape readers were slow) */
export interface MemoryKind { id: string; name: string; share: number; feed: number }
export const MEMORY: Record<string, MemoryKind> = {
  tape: { id: "tape", name: "Punched paper tape", share: 0.9, feed: 20 },
  plugboard: { id: "plugboard", name: "Plugboards", share: 0.4, feed: Infinity },
  delayline: { id: "delayline", name: "Mercury delay lines", share: 0.85, feed: Infinity },
  core: { id: "core", name: "Magnetic cores", share: 1, feed: Infinity },
};

/** kg in one vacuum tube */
export const TUBE_KG = 0.03;
/** glass and copper (with nickel and a little tungsten counted as copper) that go into one kg of tubes */
export const TUBE_MAKEUP = { glass: 0.75, copper: 0.25 };

/** additions a second the machine really does: no faster than its program can be fed */
export function effectiveAdds(adds: number, feed = Infinity) { return Math.min(adds, feed); }

/** knowledge a minute each operator gets from a machine this fast, with this memory.
 *  Ten times the speed adds a fixed step: the problems worth asking grow more slowly than the machine. */
export function computeKnowledge(adds: number, share: number, feed = Infinity) { return 0.8 * Math.log10(1 + effectiveAdds(adds, feed)) * share; }

/** share of the time a machine is down for repairs */
export function downtime(failsPerDay: number, fixMin: number) { return Math.min(1, (failsPerDay * fixMin) / 1440); }

/** seconds for one addition */
export function addTime(adds: number) { return 1 / adds; }
