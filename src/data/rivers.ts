// v0.103: the river's year. Every river has its own season of high water, set by where its water comes from, not by
// the rain on the camp: the Nile rises in August from the monsoon over Ethiopia while Luxor has no rain at all; the
// Lena breaks up in June with the snowmelt of half of Siberia; the Amazon peaks in May and June from the Andes and the
// southern rains; the Thames runs high all winter. Monthly flows as a share of the river's yearly mean, rounded from
// the long-term records of the Global Runoff Data Centre (Koblenz): the Nile at Aswan before the dams (1871–1902),
// the Amazon at Óbidos, the Thames at Kingston, the Missouri at Kansas City, the Lena at Kyusyur, the Yodo below
// Kyoto, the Vilcanota–Urubamba, the Kifissos at Athens, the Athi at Nairobi, and the Todd at Alice Springs, which
// is dry sand most of the year and runs for a few days after big summer storms.

export const REGIME: Record<string, number[]> = {
  nile: [0.56, 0.39, 0.34, 0.27, 0.22, 0.24, 0.8, 2.77, 3.03, 1.82, 0.94, 0.64],
  amazon: [0.84, 1.03, 1.2, 1.34, 1.42, 1.4, 1.23, 0.98, 0.7, 0.56, 0.59, 0.7],
  thames: [1.8, 1.7, 1.4, 1.0, 0.7, 0.55, 0.45, 0.45, 0.5, 0.75, 1.2, 1.6],
  plains: [0.55, 0.65, 1.0, 1.2, 1.35, 1.7, 1.45, 0.95, 0.85, 0.8, 0.75, 0.6],
  taiga: [0.1, 0.08, 0.07, 0.07, 1.5, 4.2, 2.2, 1.6, 1.3, 0.6, 0.17, 0.11],
  kyoto: [0.6, 0.7, 0.9, 1.0, 1.0, 1.5, 1.7, 1.0, 1.6, 1.0, 0.6, 0.5],
  andes: [2.0, 2.4, 2.1, 1.3, 0.7, 0.5, 0.4, 0.4, 0.45, 0.55, 0.7, 1.3],
  aegean: [2.0, 1.9, 1.5, 1.0, 0.6, 0.3, 0.15, 0.1, 0.2, 0.6, 1.5, 2.1],
  rift: [0.6, 0.5, 0.8, 1.9, 2.0, 1.0, 0.7, 0.6, 0.5, 0.6, 1.5, 1.0],
  outback: [2.5, 3.0, 2.0, 0.5, 0.3, 0.3, 0.1, 0.05, 0.05, 0.4, 1.0, 1.8],
};
const FLAT = Array(12).fill(1);
/** the river's flow now against its yearly mean, eased between months */
export function regimeAt(loc: string | undefined, month: number, monthFrac = 0.5) {
  const r = REGIME[loc ?? ""] ?? FLAT;
  const a = r[month], b = r[(month + (monthFrac >= 0.5 ? 1 : 11)) % 12], k = Math.abs(monthFrac - 0.5);
  return a + (b - a) * k;
}
/** days the yearly flood lies on the floodplain: the Nile's basins stood under water six to eight weeks, the Amazon's
 *  várzea for months; a mountain torrent overtops its banks for a day or two */
export const SPILL_DAYS: Record<string, number> = { nile: 50, amazon: 75, taiga: 20, plains: 8, thames: 6, kyoto: 3, andes: 5, aegean: 2, rift: 3, outback: 2 };
/** the highest month of the river's year */
export const peakOf = (loc?: string) => Math.max(...(REGIME[loc ?? ""] ?? FLAT));
/** the river spills over its floodplain within this share of its yearly peak */
export const SPILL = 0.9;
/** a mill race drowns: tail water backs up over the wheel at this many times the mean flow */
export const DROWN = 2.4;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
