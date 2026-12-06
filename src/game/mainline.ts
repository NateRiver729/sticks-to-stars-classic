// The main line: the one next thing to work towards, from the first spark to the Mars colony ship.
// It follows the missions the Mars ship needs (worked out from each mission's "after"), and for each
// one the technologies under it, shallowest first, so there is always exactly one clear next step.
import { MISSIONS } from "../data/missions";
import { TECHS } from "../data/techs";
import type { ResourceId } from "../data/types";
import type { Game } from "./game";

const TECH = Object.fromEntries(TECHS.map((t) => [t.id, t]));
const MISSION = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
const depthMemo: Record<string, number> = {};
export const techDepth = (id: string): number => (depthMemo[id] ??= TECH[id].requires?.length ? 1 + Math.max(...TECH[id].requires!.map(techDepth)) : 0);

/** the missions on the way to the win, earliest first */
export const MAIN_MISSIONS: string[] = (() => {
  const out: string[] = [];
  const visit = (id: string) => { if (out.includes(id)) return; for (const a of MISSION[id].after ?? []) visit(a); out.push(id); };
  const win = MISSIONS.find((m) => m.effect === "win");
  if (win) visit(win.id);
  return out;
})();

/** a tech and everything under it */
function under(id: string, into = new Set<string>()) {
  if (into.has(id)) return into;
  into.add(id);
  for (const r of TECH[id]?.requires ?? []) under(r, into);
  return into;
}
/** every tech the main line needs, in the order the main line meets them */
export const MAIN_TECHS: string[] = (() => {
  const seen = new Set<string>(), out: string[] = [];
  for (const m of MAIN_MISSIONS) {
    const need = [...under(MISSION[m].requires)].filter((t) => !seen.has(t));
    need.sort((a, b) => techDepth(a) - techDepth(b) || (TECH[a].cost.knowledge ?? 0) - (TECH[b].cost.knowledge ?? 0));
    for (const t of need) { seen.add(t); out.push(t); }
  }
  return out;
})();

/** the tech tree's main line: one straight chain, from the first spark to the technology the Mars ship needs,
 *  each step the deepest of what the next one needs. One technology per step, so it draws as a single line. */
export const SPINE: string[] = (() => {
  const win = MISSIONS.find((m) => m.effect === "win");
  let cur: string | undefined = win?.requires;
  const out: string[] = [];
  while (cur && TECH[cur]) {
    out.unshift(cur);
    const reqs: string[] = TECH[cur].requires ?? [];
    cur = reqs.length ? [...reqs].sort((a, b) => techDepth(b) - techDepth(a) || MAIN_TECHS.indexOf(a) - MAIN_TECHS.indexOf(b))[0] : undefined;
  }
  return out;
})();

export interface NextGoal { kind: "tech" | "mission"; id: string; title: string; sub: string; pct: number; step: number; of: number }

/** How far towards a cost you are, 0..1, averaged over its parts. */
export function costProgress(g: Game, cost: Partial<Record<ResourceId, number>>) {
  const parts = Object.entries(cost).filter(([, v]) => v! > 0).map(([k, v]) => Math.min(1, Math.max(0, g.s.r[k as ResourceId] ?? 0) / v!));
  return parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 1;
}

/** The one next thing on the main line, or null once the Mars ship has flown. `blocker` says why a mission can't go yet. */
export function nextGoal(g: Game, blocker: (mission: string) => string | null, name: (res: string) => string = (r) => r): NextGoal | null {
  const of = MAIN_TECHS.length + MAIN_MISSIONS.length;
  const step = MAIN_TECHS.filter((t) => g.has(t)).length + MAIN_MISSIONS.filter((m) => g.s.flown[m]).length;
  for (const m of MAIN_MISSIONS) {
    if (g.s.flown[m]) continue;
    const req = MISSION[m].requires;
    if (!g.has(req)) {
      // the shallowest tech under this mission that can be researched now
      const open = MAIN_TECHS.filter((t) => !g.has(t) && under(req).has(t) && (TECH[t].requires ?? []).every((r) => g.has(r)));
      const t = TECH[open[0]];
      if (!t) break;
      const sub = Object.entries(t.cost).map(([k, v]) => `${name(k)} ${Math.floor(Math.min(g.s.r[k as ResourceId] ?? 0, v!)).toLocaleString("en-US")}/${v!.toLocaleString("en-US")}`).join(" · ");
      return { kind: "tech", id: t.id, title: `Learn ${t.name}`, sub, pct: costProgress(g, t.cost), step: step + 1, of };
    }
    const flying = g.s.missions.some((x) => x.id === m);
    const why = flying ? "In flight" : blocker(m);
    return { kind: "mission", id: m, title: `Fly ${MISSION[m].name}`, sub: why ?? "Ready to launch", pct: flying ? 1 : why ? 0.5 : 1, step: step + 1, of };
  }
  return null;
}
