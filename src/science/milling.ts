// v0.141: grain has to be ground before it can be eaten as bread or porridge. On a saddle quern this was the
// longest daily chore of early farming: the arm bones of Central European women from the first farming
// villages are stronger than those of today's elite rowers, most likely from hours a day at the quern
// (Macintosh, Pinhasi and Stock, Science Advances, 2017). The rotary quern, turned by a handle, ground about
// three times as fast, and a water mill took the work off people entirely bar the carrying.

/** kg of grain a person eats in a day if grain were all they ate (about 2,000 kcal at 3,400 kcal/kg) */
export const GRAIN_KG_DAY = 0.6;
/** kg of grain one person grinds into meal in an hour on each kind of quern */
export const QUERN_KG_H = { saddle: 0.8, rotary: 2.4 };
export type Quern = "saddle" | "rotary" | "mill";
export function quernOf(has: (t: string) => boolean): Quern {
  return has("water_wheel") ? "mill" : has("rotary_quern") ? "rotary" : "saddle";
}
/** hours a day each person spends grinding, for a diet that is `grainShare` grain */
export function grindHours(grainShare: number, q: Quern) {
  const kg = GRAIN_KG_DAY * Math.max(0, Math.min(1, grainShare));
  // a mill still needs the sacks carried there and back: about a tenth of hand grinding on a saddle quern
  return q === "mill" ? (kg / QUERN_KG_H.saddle) * 0.1 : kg / QUERN_KG_H[q];
}
/** share of the working day spent grinding */
export function grindShare(grainShare: number, q: Quern, awakeH: number) {
  return Math.min(0.15, grindHours(grainShare, q) / awakeH);
}
