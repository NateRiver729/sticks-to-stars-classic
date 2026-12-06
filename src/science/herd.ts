// v0.153: the herd as a living stock. A pasture carries about ten head; the herd grows by its young and is culled
// back to what the grass will carry. Pre-modern cattle calved about once in 1.5 years (Gregory, 1996), sheep and
// goats about once a year with many twins. In the growing season they graze; through the winter they need about
// 2% of their body weight a day in fodder: hay, or the straw from the threshing floor. Short of fodder they lose
// condition, give no milk, and the weakest die. A culled beast gives meat and a hide.

export interface Breed { births: number; liveKg: number; meatKg: number; hideKg: number }
export const BREEDS: Record<string, Breed> = {
  cattle: { births: 0.65, liveKg: 350, meatKg: 140, hideKg: 25 },
  zebu: { births: 0.6, liveKg: 300, meatKg: 120, hideKg: 20 },
  sheep: { births: 1.2, liveKg: 45, meatKg: 20, hideKg: 4 },
  horse: { births: 0.5, liveKg: 350, meatKg: 140, hideKg: 22 },
  llama: { births: 0.55, liveKg: 120, meatKg: 50, hideKg: 8 },
};
export const breedOf = (animal: string) => BREEDS[animal] ?? BREEDS.cattle;
/** head a pasture carries */
export const PASTURE_HEAD = 10;
/** head each new pasture is stocked with: penned wild stock or bartered animals */
export const FOUNDING_HEAD = 8;
/** kg of fodder a head needs a day off the grass: 2% of its live weight */
export const fodderKgDay = (b: Breed) => b.liveKg * 0.02;
/** below this growth the grass gives out and the herd lives on fodder */
export const WINTER_GROWTH = 0.3;
/** a day's change: births (only when well fed), deaths from hunger, and culls above what the pasture carries */
export function herdDay(head: number, cap: number, b: Breed, fed: number) {
  const born = fed >= 0.99 ? head * b.births / 365 : 0;
  const starved = fed < 0.99 ? head * (1 - fed) * 0.01 : 0; // a hungry herd loses about 1% a day at no fodder
  const after = Math.max(0, head + born - starved);
  const culled = Math.max(0, after - cap);
  return { head: after - culled, born, starved, culled };
}
