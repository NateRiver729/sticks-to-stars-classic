// v0.133: herds on the move. Where the great herds migrate, they pass within reach of camp at the same season each
// year, and for a few days the hunting is the best of the year.
// - Taiga: wild reindeer (caribou) trek to the calving grounds in spring and back in autumn; the Porcupine herd's
//   round trip is over 2,000 km a year (Fancy et al., Canadian Journal of Zoology 1989).
// - Great Plains: bison drifted between summer and winter ranges in herds of thousands; travellers in the 1800s
//   described columns that took days to pass (Hornaday, The Extermination of the American Bison, 1889).
// - East Africa: about 1.3 million wildebeest with 200,000 zebra circle the Serengeti–Mara following the rains,
//   north in June and July, south again in November (Thirgood et al., Animal Conservation 2004).

export interface Migration { name: string; plural: string; windows: { start: number; days: number; dir: string }[] }
export const MIGRATION: Record<string, Migration> = {
  taiga: { name: "reindeer", plural: "reindeer", windows: [{ start: 110, days: 6, dir: "north to the calving grounds" }, { start: 270, days: 6, dir: "south to the winter forest" }] },
  plains: { name: "bison", plural: "bison", windows: [{ start: 130, days: 5, dir: "north onto the summer grass" }, { start: 290, days: 5, dir: "south to the winter range" }] },
  rift: { name: "wildebeest", plural: "wildebeest and zebra", windows: [{ start: 165, days: 7, dir: "north after the rains" }, { start: 315, days: 7, dir: "south as the short rains come" }] },
};
export const migrationOf = (loc?: string) => MIGRATION[loc ?? ""];
/** game trails the passing herd makes within reach, and how far out they pass, tiles */
export const HERD_TRAILS = 8, HERD_R = [18, 24] as const;
/** is a herd passing on this day of the year? the window it falls in, if so */
export function herdWindow(loc: string | undefined, doy: number) {
  const m = migrationOf(loc);
  return m?.windows.find((w) => doy >= w.start && doy < w.start + w.days);
}

/** v0.134: salmon runs. Each autumn the salmon come up from the sea to spawn and the rivers fill with fish for a few
 *  weeks: Atlantic salmon in the Thames until the river was fouled in the 1800s, chum salmon in Japan's rivers, and
 *  Atlantic and Pacific salmon in the rivers of the northern forest (Quinn, The Behavior and Ecology of Pacific
 *  Salmon and Trout, 2nd ed., 2018). Fishing at the run takes several times the usual catch. */
export interface Run { fish: string; start: number; days: number }
export const RUNS: Record<string, Run> = {
  thames: { fish: "Atlantic salmon", start: 285, days: 21 },
  kyoto: { fish: "chum salmon", start: 275, days: 28 },
  taiga: { fish: "salmon", start: 225, days: 28 },
};
/** how much more the fishing gives while the run is in */
export const RUN_CATCH = 2.5;
export function runOn(loc: string | undefined, doy: number) {
  const r = RUNS[loc ?? ""];
  return r && doy >= r.start && doy < r.start + r.days ? r : undefined;
}
