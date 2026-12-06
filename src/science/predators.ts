// v0.121: the hunters that hunt people. Before guns, big carnivores were a real if rare danger to anyone working
// out from camp, worst at dusk and in the dark: lions, leopards and hyenas in Africa (the Tsavo lions killed some
// 30 railway workers in 1898; leopards still take people in India), wolves through Europe and Asia (France recorded
// over 3,000 people killed by wolves from 1580 to 1830, most of them by rabid animals), brown bears, tigers in
// Siberia, jaguars and caimans in Amazonia, crocodiles in the Nile and northern Australia. Lions lived in Greece
// until about AD 100 (Herodotus saw them attack Xerxes's baggage camels). Dogs, the first domestic animal, bark them
// off and stand guard; a spear keeps a wolf at its length; a torch or a fire carried at night keeps most of them back.

export interface Predator { name: string; plural: string; eyes: string; danger: number; note: string }
export const PREDATOR: Record<string, Predator> = {
  thames: { name: "wolf", plural: "wolves", eyes: "#d9e86a", danger: 0.6, note: "wolves, and brown bears until the early Middle Ages" },
  aegean: { name: "wolf", plural: "wolves and lions", eyes: "#e8d86a", danger: 0.6, note: "wolves, and lions in the hills until about AD 100" },
  nile: { name: "crocodile", plural: "crocodiles and lions", eyes: "#f0c040", danger: 1, note: "Nile crocodiles at the water's edge, lions on the desert margins" },
  rift: { name: "lion", plural: "lions, leopards and hyenas", eyes: "#f2d24a", danger: 1.5, note: "lions, leopards and spotted hyenas: the most dangerous country there is" },
  amazon: { name: "jaguar", plural: "jaguars and caimans", eyes: "#e8e070", danger: 1, note: "jaguars in the forest, black caimans in the rivers" },
  plains: { name: "wolf", plural: "wolves and grizzlies", eyes: "#d9e86a", danger: 0.8, note: "grey wolves following the bison, and plains grizzlies" },
  kyoto: { name: "bear", plural: "bears and wolves", eyes: "#c8d070", danger: 0.5, note: "Asian black bears and the Japanese wolf (extinct 1905)" },
  andes: { name: "puma", plural: "pumas", eyes: "#e0e080", danger: 0.4, note: "pumas, rarely a danger to people" },
  outback: { name: "crocodile", plural: "crocodiles and dingoes", eyes: "#f0c040", danger: 0.5, note: "saltwater crocodiles in the northern rivers, dingoes inland" },
  taiga: { name: "wolf", plural: "wolves, bears and tigers", eyes: "#d9e86a", danger: 1, note: "wolves, brown bears and the Siberian tiger" },
};
export const predatorOf = (loc?: string) => PREDATOR[loc ?? ""] ?? PREDATOR.thames;
/** attacks per hour worked out beyond the camp in daylight, where danger is 1 */
export const ATTACK_HOUR = 0.0006;
/** how much worse the dark is, and how far a torch takes that back */
export const DARK_RISK = 3, TORCH_CUT = 0.7;
/** tiles from camp beyond which someone working is out in the wild */
export const WILD_TILES = 6;
/** share of the danger left with each defence */
export const DOGS = 0.5, SPEARS = 0.7;
/** v0.278: share of an open flock a predator of danger 1 takes a day (about 7% a year to wolves, danger 0.6), and the share
 *  still lost behind wattle hurdles folded at night */
export const HERD_TAKE = 0.0003, HURDLED = 0.2;
export function herdLoss(head: number, danger: number, has: (t: string) => boolean, hurdled: boolean) {
  return head * HERD_TAKE * danger * (has("dogs") ? DOGS : 1) * (hurdled ? HURDLED : 1);
}
/** hourly weight of the danger at a darkness from 0 (noon) to 1 (night) */
export function exposure(dark: number, torches: boolean) { return 1 + DARK_RISK * dark * (torches ? 1 - TORCH_CUT : 1); }
/** chance someone with this many weighted hours out in the wild is attacked today */
export function attackChance(hours: number, danger: number, has: (t: string) => boolean) {
  const k = (has("dogs") ? DOGS : 1) * (has("spears") ? SPEARS : 1);
  return 1 - Math.exp(-ATTACK_HOUR * danger * k * hours);
}
