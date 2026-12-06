// Save upgrades. Every save carries a schema number; each step below lifts a save one schema forward,
// so a save from any earlier version loads in this one. Add a step (never edit an old one) whenever the
// shape of saved data changes. No DOM here.

export const SCHEMA = 4;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>;

/** schema N -> N + 1 */
const STEPS: Record<number, (p: Raw) => Raw> = {
  // v0.05 / v0.06 -> v0.07: the year now comes from the calendar, buildings can hold finished goods,
  // and storage has limits.
  1: (p) => {
    const g = p.game ?? {};
    g.builds = { camp: 1, ...(g.builds ?? {}) };
    if (!(g.builds.camp >= 1)) g.builds.camp = 1;
    g.year = 1; // era-scaled years no longer exist; the calendar sets this on the first frame
    for (const w of [p.colony?.earth, p.colony?.moon]) if (w && !Array.isArray(w.piles)) w.piles = [];
    p.game = g;
    return p;
  },
  // v0.07 -> v0.08: the slow clock (one simulated second is a game minute, 365-day years), a start
  // location, people who can die, and samples to study.
  2: (p) => {
    const g = p.game ?? {};
    // keep the same year and time of year: old years were 4 seasons × 6 days × 120 s
    const old = typeof p.cal === "number" ? p.cal : (g.t ?? 0);
    g.t = (old / 2880) * 365 * 1440;
    p.cal = g.t;
    g.loc ??= "aegean";
    g.dead ??= 0;
    g.deaths ??= [];
    g.over ??= null;
    g.samples ??= {};
    g.known ??= {};
    g.study ??= 0;
    for (const w of [p.colony?.earth, p.colony?.moon]) for (const u of w?.units ?? []) { u.hp ??= 100; u.rest ??= 1; u.warm ??= 1; }
    p.game = g;
    return p;
  },
  // v0.08 -> v0.10: ore grades, and metals made from charcoal. A colony that could already smelt
  // keeps smelting: it gets the new steps of the metal tree it would otherwise be missing.
  3: (p) => {
    const g = p.game ?? {};
    g.grade ??= {};
    const t = (g.techs ??= {});
    if (t.smelting != null) for (const id of ["charcoal_burning", "bellows", "iron_smelting", "bronze_working"]) t[id] ??= t.smelting;
    if (t.mining != null) for (const id of ["prospecting"]) t[id] ??= t.mining;
    p.game = g;
    return p;
  },
};

export class NewerSaveError extends Error {}

/** Bring any save up to the current schema. Throws NewerSaveError for saves from a newer game. */
export function migratePayload<T = Raw>(input: unknown): T {
  if (!input || typeof input !== "object") throw new Error("Not a save");
  const p = structuredClone(input) as Raw;
  let v = typeof p.schema === "number" ? p.schema : 1;
  if (v > SCHEMA) throw new NewerSaveError(`This save is from a newer version (schema ${v}). Update the game to load it.`);
  while (v < SCHEMA) { p.schema = v; const step = STEPS[v]; if (!step) throw new Error(`No upgrade from schema ${v}`); Object.assign(p, step(p)); v++; }
  p.schema = SCHEMA;
  return p as T;
}
