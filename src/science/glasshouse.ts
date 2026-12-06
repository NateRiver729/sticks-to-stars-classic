// v0.108: glasshouses. Glass lets sunlight in and holds the warmed air still, so a glasshouse runs warmer than the air
// outside: an unheated one about 4 to 6 °C on the daily mean in winter sun at temperate latitudes, more on bright days.
// The Romans forced cucumbers for Tiberius under sheets of mica; the Dutch and English built orangeries in the 1600s;
// Victorian kitchen gardens heated theirs with coal stoves and then hot-water pipes (from the 1830s) to grow fresh
// greens, grapes and pineapples through the winter. Single glass loses heat fast, about 6 W per m² of glass per °C
// (U-value of 4 mm float glass, BS EN 673), and a house has about 1.5 m² of glass for every m² of floor.
// A 200 m² house held 10 °C above the night air needs some 1.5 GJ a day: at 29 MJ/kg and a boiler of 60%, about 90 kg
// of coal. Kitchen-garden glass gave maybe 10 kg of vegetables per m² a year (modern Dutch tomato houses, 50 or more).

/** floor area of one glasshouse, m² */
export const GLASS_M2 = 200;
/** how much warmer than outside an unheated glasshouse runs on the daily mean: some always, more with sunlight */
export function passiveGain(light: number, cloudy: boolean) { return 2 + 6 * Math.max(0, Math.min(1, light)) * (cloudy ? 0.4 : 1); }
/** what the hot-water pipes hold it at, °C */
export const HEATED_C = 14;
/** kg of coal a glasshouse burns a day for each degree it is held above what it would be unheated */
export const COAL_PER_K_DAY = (GLASS_M2 * 1.5 * 6 * 86400) / 29e6 / 0.6;
/** temperature inside, given the outside daily mean */
export function insideC(outsideC: number, light: number, cloudy: boolean, heated: boolean) {
  const passive = outsideC + passiveGain(light, cloudy);
  return heated ? Math.max(passive, HEATED_C) : passive;
}
