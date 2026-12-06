// v0.115: the body in space. Cosmic rays and the Sun's particles give a dose no one on the ground ever gets: about
// 0.5 mSv a day aboard a station in low orbit (ISS dosimetry, Cucinotta 2008), 1.37 mSv a day on the Moon's surface
// with no magnetic field overhead (Chang'e 4's lunar lander neutron and dosimetry experiment, Zhang et al., Science
// Advances 2020), against 2–3 mSv a year at home. NASA caps a career at 600 mSv (NASA-STD-3001, 2022). In weightlessness
// bone and muscle waste: the hip loses 1–1.5% of its mineral a month (LeBlanc et al., 2000), which takes years to
// win back; two hours a day on the treadmill and the resistive exercise device (ARED, 2008) all but stops it.
// Back on the ground a six-month crew needs about six weeks of rehabilitation before full duty.

/** mSv a day aboard a station in low orbit, and on the Moon's surface */
export const DOSE_STATION = 0.5, DOSE_MOON = 1.37;
/** mSv from a solar particle event: in the station's shelter, and on the Moon in the open and in a buried shelter */
export const SPE_STATION = 10, SPE_MOON = 80, SPE_MOON_SHELTERED = 8;
/** the career limit, mSv */
export const CAREER_MSV = 600;
/** % of hip bone mineral lost a month in weightlessness, without and with exercise countermeasures */
export const BONE_MONTH = 1.2, BONE_MONTH_EXERCISE = 0.25;
/** days of rehabilitation on return for each % of bone lost */
export const REHAB_DAYS_PER_PCT = 5;
/** the dose a day on a surface, with shielding (radiation shielding halves a station's, regolith over the Moon habitats cuts it to 40%) */
export function dailyDose(where: "station" | "moon", has: (t: string) => boolean, cover = 1) {
  return where === "station" ? DOSE_STATION * (has("radiation_shielding") ? 0.6 : 1) : DOSE_MOON * (has("radiation_shielding") ? 1 - 0.6 * cover : 1);
}
/** v0.263: regolith heaped over each lunar habitat or lander for full cover (about 2.5 m over a small module), and how much a day the
 *  base can spare from the stockpile to pile on */
export const BERM_REGOLITH = 200, BERM_PER_DAY = 20;
export const boneRate = (has: (t: string) => boolean) => (has("exercise_countermeasures") ? BONE_MONTH_EXERCISE : BONE_MONTH);
