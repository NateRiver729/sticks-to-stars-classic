// 2026-12-09 restart, plan item #10: the first era of ideas, "Fire and shelter".
//
// Nothing is bought with points. Each idea comes to people by doing the thing before it: gathering sticks gives
// the idea of a fire, lighting one gives the idea of a roof by it, a lean-to standing gives the idea of a bigger
// hut. An idea, once had, is kept (stored with the technologies, under its own "r_" id so nothing from the old
// game reacts to it). The next era is shown greyed out, so you can see where the road goes.
import type { Game } from "../game/game";

export interface Idea {
  id: string;
  name: string;
  icon: string;
  /** ideas drawn before it (lines in the tree) */
  needs: string[];
  /** what brings it, said plainly */
  how: string;
  /** what it gives */
  does: string;
  /** what it gives, in a few words (for the banner) */
  brief: string;
  goal: number;
  measure: (g: Game) => number;
}

const made = (r: string) => (g: Game) => g.s.made?.[r] ?? 0;
export const featOf = (g: Game, k: string) => g.s.feats?.[k] ?? 0;
const feat = (k: string) => (g: Game) => featOf(g, k);

/** count something people did (for ideas and quests) */
export function addFeat(g: Game, k: string, n = 1) { const f = (g.s.feats ??= {}); f[k] = (f[k] ?? 0) + n; }
/** remember the most of something at once */
export function maxFeat(g: Game, k: string, v: number) { const f = (g.s.feats ??= {}); if (v > (f[k] ?? 0)) f[k] = v; }

export const ERA1_NAME = "Fire and shelter";
export const IDEAS: Idea[] = [
  { id: "r_fire", brief: "The campfire is on the build bar", name: "Hand-drill fire", icon: "🔥", needs: [], how: "Gather 30 sticks", goal: 30, measure: made("sticks"),
    does: "Opens the campfire: a ring of stones, kindling, and a stick spun on a hearth board until the dust smoulders." },
  { id: "r_leanto", brief: "The lean-to is on the build bar", name: "Lean-to", icon: "🛖", needs: ["r_fire"], how: "Light the first fire", goal: 1, measure: feat("fireLit"),
    does: "Opens the lean-to: branches against a ridge pole by the fire. Sleeps 2, about 4 °C warmer and dry." },
  { id: "r_embers", brief: "By day the fire burns a quarter of the wood", name: "Keeping embers", icon: "♨️", needs: ["r_fire"], how: "Keep the fire going through a night", goal: 1, measure: feat("fireNights"),
    does: "By day the fire is banked under its ash: about 0.4 kg of wood an hour instead of 1.5." },
  { id: "r_hut", brief: "The hut is on the build bar, from 3 people", name: "Hut", icon: "🏠", needs: ["r_leanto"], how: "Finish a lean-to", goal: 1, measure: feat("built:leanto"),
    does: "Opens the hut: a dome of bent poles thatched with brush. Sleeps 4, about 8 °C warmer; needs 3 people to raise it." },
  { id: "r_bedding", brief: "Sleepers under a roof are 3 °C warmer", name: "Leaf bedding", icon: "🍂", needs: ["r_leanto"], how: "Gather 100 leaves", goal: 100, measure: made("leaves"),
    does: "A thick bed of leaves under the roof, off the cold ground: sleepers under a roof feel 3 °C warmer." },
  { id: "r_torch", brief: "After dark, people gather up to 120 m from the fire", name: "Carrying fire", icon: "🪔", needs: ["r_embers"], how: "Keep the fire going through 3 nights", goal: 3, measure: feat("fireNights"),
    does: "A burning brand from the fire: after dark people gather up to 120 m from the fire, not only inside its 30 m of light." },
];
export const IDEA: Record<string, Idea> = Object.fromEntries(IDEAS.map((i) => [i.id, i]));

/** the era after, greyed out until its time comes */
export const ERA2_NAME = "Food, water and storage";
export const ERA2: { name: string; icon: string; does: string }[] = [
  { name: "Foraging", icon: "🫐", does: "Berries, nuts and roots by the real plants of the place, by season." },
  { name: "Carrying water", icon: "💧", does: "Trips to the nearest river, lake or spring; what you can carry without a pot." },
  { name: "Baskets", icon: "🧺", does: "Woven from grass and bark: bigger loads, fewer trips." },
  { name: "Drying rack", icon: "🪵", does: "Food dried by sun and smoke keeps for months instead of days." },
  { name: "Storage pit", icon: "🕳️", does: "A lined pit, cool and dry: the first store that keeps through a winter." },
];

/** how far along an idea is, 0..1 */
export function ideaProgress(g: Game, i: Idea) { return g.has(i.id) ? 1 : Math.min(1, i.measure(g) / i.goal); }
/** an idea whose ideas before it are all had */
export const ideaOpen = (g: Game, i: Idea) => i.needs.every((n) => g.has(n));

/** Give every idea that has been earned; returns the new ones. */
export function checkIdeas(g: Game): Idea[] {
  const out: Idea[] = [];
  for (let pass = 0; pass < 3; pass++) for (const i of IDEAS) {
    if (g.has(i.id) || !ideaOpen(g, i) || i.measure(g) < i.goal) continue;
    g.s.techs[i.id] = g.s.t; out.push(i);
  }
  return out;
}

/** the idea to work toward next: the open one closest to coming */
export function nextIdea(g: Game): Idea | undefined {
  const open = IDEAS.filter((i) => !g.has(i.id) && ideaOpen(g, i));
  return open.sort((a, b) => ideaProgress(g, b) - ideaProgress(g, a))[0];
}

/** the idea each building waits on */
export const BUILD_IDEA: Record<string, string> = { campfire: "r_fire", leanto: "r_leanto", hut: "r_hut" };
/** °C leaf bedding adds for someone sleeping under a roof */
export const BEDDING_ROOF_C = 3;
/** after dark, with Carrying fire, people go this far from the fire, tiles (120 m) */
export const TORCH_TILES = 12;
