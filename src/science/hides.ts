// v0.126: hides rot. A green (fresh) hide starts to putrefy within hours to a day or two in warm weather, which is why
// tanneries salt or dry hides within hours of flaying (FAO, Hides and skins for the tanning industry, 2010). Dried
// hard ("flint-dried") or smoked, a skin keeps for a year or more. Rot roughly doubles for every 10 °C warmer
// (Q10 = 2) and almost stops below freezing.

/** days for half of a heap of green hides to spoil at 20 °C */
export const GREEN_HALF_DAYS = 2;
/** the same once they are scraped, dried and smoked */
export const CURED_HALF_DAYS = 365;
/** fraction lost per game minute at c °C */
export function hideRot(c: number, cured: boolean) {
  const half = (cured ? CURED_HALF_DAYS : GREEN_HALF_DAYS) * 1440;
  let k = (Math.LN2 / half) * Math.pow(2, (Math.min(c, 40) - 20) / 10);
  if (c < 0) k *= 0.05;
  return k;
}
